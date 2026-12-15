import { Router } from 'express'
import { z } from 'zod'
import { db } from './db.ts'

export const disponibilidadRouter = Router()

interface ServicioRow {
  id: number
  duracion_min: number
  activo: number
}

interface BloqueoRow {
  hora_inicio: string
  hora_fin: string
  motivo: string | null
}

interface CitaRow {
  hora: string
  duracion_min: number
}

export function esFechaValida(fechaStr: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(fechaStr)) return false
  const [y, m, d] = fechaStr.split('-').map(Number)
  const date = new Date(y, m - 1, d)
  return (
    date.getFullYear() === y &&
    date.getMonth() === m - 1 &&
    date.getDate() === d
  )
}

const querySchema = z.object({
  fecha: z.string().refine(esFechaValida),
  servicio_id: z.coerce.number().int().positive(),
})

export function getFechaLocalMazatlan(): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Mazatlan',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date())
}

function getHoraMinutosLocalMazatlan(): { horas: number; minutos: number } {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'America/Mazatlan',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(new Date())

  let horas = 0
  let minutos = 0
  for (const p of parts) {
    if (p.type === 'hour') horas = Number(p.value)
    if (p.type === 'minute') minutos = Number(p.value)
  }
  return { horas, minutos }
}

function horaAMinutos(hora: string): number {
  const [h, m] = hora.split(':').map(Number)
  return h * 60 + m
}

export function minutosAhoraLocal(): number {
  const { horas, minutos } = getHoraMinutosLocalMazatlan()
  return horas * 60 + minutos
}

/**
 * Regla de anticipación: si la cita es hoy, debe empezar al menos 2 horas
 * después de ahora. Recibe el «ahora» por parámetro para poder probarla con
 * valores fijos, sin depender del reloj ni de la hora en que corre `npm test`.
 */
export function cumpleAnticipacion(
  fecha: string,
  inicio: number,
  hoy: string,
  minutosAhora: number,
): boolean {
  return fecha !== hoy || inicio >= minutosAhora + 120
}

function minutosAHora(min: number): string {
  const h = Math.floor(min / 60)
  const m = min % 60
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`
}

export function calcularHoras(
  servicio: { id: number; duracion_min: number },
  fecha: string,
): { cerrado: boolean; motivo: string | null; horas: string[] } {
  if (!esFechaValida(fecha)) {
    return { cerrado: true, motivo: 'Fecha inválida', horas: [] }
  }

  const hoyStr = getFechaLocalMazatlan()
  const [fy, fm, fd] = fecha.split('-').map(Number)
  const [hy, hm, hd] = hoyStr.split('-').map(Number)

  const fechaUtc = Date.UTC(fy, fm - 1, fd)
  const hoyUtc = Date.UTC(hy, hm - 1, hd)
  const diffDays = Math.round((fechaUtc - hoyUtc) / (1000 * 60 * 60 * 24))

  // Rule 3: Fecha pasada o a más de 30 días de hoy
  if (diffDays < 0 || diffDays > 30) {
    return { cerrado: true, motivo: 'Fuera del plazo de reserva', horas: [] }
  }

  // Rule 1: Domingo cerrado
  const diaSemana = new Date(Date.UTC(fy, fm - 1, fd)).getUTCDay()
  if (diaSemana === 0) {
    return { cerrado: true, motivo: 'Domingo cerrado', horas: [] }
  }

  // Fetch bloqueos for that date
  const bloqueos = db
    .prepare('SELECT hora_inicio, hora_fin, motivo FROM bloqueos WHERE fecha = ?')
    .all(fecha) as unknown as BloqueoRow[]

  // Rule 2: Día bloqueado
  const bloqueoDiaCompleto = bloqueos.find(
    (b) => horaAMinutos(b.hora_inicio) <= 540 && horaAMinutos(b.hora_fin) >= 1140,
  )
  if (bloqueoDiaCompleto) {
    return {
      cerrado: true,
      motivo: bloqueoDiaCompleto.motivo?.trim() || 'Día bloqueado',
      horas: [],
    }
  }

  // Fetch active citas for that date
  const citas = db
    .prepare(
      `SELECT hora, duracion_min
       FROM citas
       WHERE fecha = ? AND estado IN ('pendiente', 'confirmada', 'atendida')`,
    )
    .all(fecha) as unknown as CitaRow[]

  const horas: string[] = []
  const esHoy = diffDays === 0
  const { horas: curH, minutos: curM } = getHoraMinutosLocalMazatlan()
  const minPermitidoHoy = curH * 60 + curM + 120

  for (let inicioMin = 540; inicioMin <= 1110; inicioMin += 30) {
    const finMin = inicioMin + servicio.duracion_min
    if (finMin > 1140) continue

    if (esHoy && inicioMin < minPermitidoHoy) continue

    const traslapaCita = citas.some((c) => {
      const cInicio = horaAMinutos(c.hora)
      const cFin = cInicio + c.duracion_min
      return inicioMin < cFin && finMin > cInicio
    })
    if (traslapaCita) continue

    const traslapaBloqueo = bloqueos.some((b) => {
      const bInicio = horaAMinutos(b.hora_inicio)
      const bFin = horaAMinutos(b.hora_fin)
      return inicioMin < bFin && finMin > bInicio
    })
    if (traslapaBloqueo) continue

    horas.push(minutosAHora(inicioMin))
  }

  return { cerrado: false, motivo: null, horas }
}

disponibilidadRouter.get('/disponibilidad', (req, res) => {
  const parseResult = querySchema.safeParse(req.query)
  if (!parseResult.success) {
    return res.status(400).json({
      error: 'Fecha o servicio inválido',
      codigo: 'DATOS_INVALIDOS',
    })
  }

  const { fecha, servicio_id } = parseResult.data

  const servicio = db
    .prepare('SELECT id, duracion_min, activo FROM servicios WHERE id = ?')
    .get(servicio_id) as ServicioRow | undefined

  if (!servicio || servicio.activo !== 1) {
    return res.status(404).json({
      error: 'Servicio no encontrado',
      codigo: 'SERVICIO_NO_ENCONTRADO',
    })
  }

  const resultado = calcularHoras(servicio, fecha)

  return res.json({
    fecha,
    servicio_id: servicio.id,
    duracion_min: servicio.duracion_min,
    ...resultado,
  })
})
