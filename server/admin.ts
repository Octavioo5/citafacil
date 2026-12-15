import { Router } from 'express'
import { z } from 'zod'
import { db } from './db.ts'
import { requiereAdmin } from './auth.ts'
import { getFechaLocalMazatlan, esFechaValida, calcularHoras } from './disponibilidad.ts'

export const adminRouter = Router()

interface CitaDbRow {
  id: number
  codigo: string
  hora: string
  duracion_min: number
  fecha: string
  cliente_nombre: string
  cliente_telefono: string
  notas: string | null
  estado: string
  servicio_id: number
  servicio_nombre: string
  servicio_precio: number
}

interface CitaActivaRow {
  hora: string
  duracion_min: number
}

interface BloqueoRow {
  hora_inicio: string
  hora_fin: string
}

const ESTADOS = ['pendiente', 'confirmada', 'atendida', 'cancelada', 'no_asistio'] as const
const ESTADOS_ACTIVOS: readonly string[] = ['pendiente', 'confirmada', 'atendida']

const estadoSchema = z.object({
  estado: z.enum(ESTADOS),
})

const SELECT_CITA = `SELECT c.id, c.codigo, c.hora, c.duracion_min, c.fecha, c.cliente_nombre,
       c.cliente_telefono, c.notas, c.estado,
       s.id AS servicio_id, s.nombre AS servicio_nombre, s.precio AS servicio_precio
  FROM citas c
  JOIN servicios s ON s.id = c.servicio_id`

function horaAMinutos(hora: string): number {
  const [h, m] = hora.split(':').map(Number)
  return h * 60 + m
}

function respuestaCita(cita: CitaDbRow) {
  return {
    id: cita.id,
    codigo: cita.codigo,
    hora: cita.hora,
    duracion_min: cita.duracion_min,
    cliente_nombre: cita.cliente_nombre,
    cliente_telefono: cita.cliente_telefono,
    notas: cita.notas,
    estado: cita.estado,
    servicio: {
      id: cita.servicio_id,
      nombre: cita.servicio_nombre,
      precio: cita.servicio_precio,
    },
  }
}

function buscarCitaPorId(id: number): CitaDbRow | undefined {
  return db.prepare(`${SELECT_CITA} WHERE c.id = ?`).get(id) as unknown as
    | CitaDbRow
    | undefined
}

/**
 * ¿Otra cita activa o un bloqueo ocupan ya el intervalo de esta cita?
 * Se usa al reactivar una cita que había liberado su horario (no asistió).
 */
function horarioOcupado(cita: CitaDbRow): boolean {
  const inicio = horaAMinutos(cita.hora)
  const fin = inicio + cita.duracion_min

  const otras = db
    .prepare(
      `SELECT hora, duracion_min FROM citas
        WHERE fecha = ? AND id <> ? AND estado IN ('pendiente', 'confirmada', 'atendida')`,
    )
    .all(cita.fecha, cita.id) as unknown as CitaActivaRow[]

  const bloqueos = db
    .prepare('SELECT hora_inicio, hora_fin FROM bloqueos WHERE fecha = ?')
    .all(cita.fecha) as unknown as BloqueoRow[]

  return (
    otras.some(
      (otra) =>
        inicio < horaAMinutos(otra.hora) + otra.duracion_min && fin > horaAMinutos(otra.hora),
    ) ||
    bloqueos.some(
      (bloqueo) =>
        inicio < horaAMinutos(bloqueo.hora_fin) && fin > horaAMinutos(bloqueo.hora_inicio),
    )
  )
}

function horasAlternas(cita: CitaDbRow): string[] {
  const { horas } = calcularHoras(
    { id: cita.servicio_id, duracion_min: cita.duracion_min },
    cita.fecha,
  )
  const posteriores = horas.filter((hora) => hora > cita.hora)
  return (posteriores.length > 0 ? posteriores : horas).slice(0, 3)
}

/**
 * Agenda de un día para el panel de la dueña (CF-09).
 * El ingreso estimado suma pendientes, confirmadas y atendidas: el reporte de CF-12
 * añadirá otro número con solo las atendidas (ADR-007).
 */
adminRouter.get('/admin/citas', requiereAdmin, (req, res) => {
  const fecha = typeof req.query.fecha === 'string' && req.query.fecha
    ? req.query.fecha
    : getFechaLocalMazatlan()

  if (!esFechaValida(fecha)) {
    return res.status(400).json({ error: 'La fecha no es válida', codigo: 'FECHA_INVALIDA' })
  }

  const citas = db
    .prepare(`${SELECT_CITA} WHERE c.fecha = ? ORDER BY c.hora ASC`)
    .all(fecha) as unknown as CitaDbRow[]

  const resumen = {
    total: citas.length,
    pendientes: 0,
    confirmadas: 0,
    atendidas: 0,
    canceladas: 0,
    no_asistio: 0,
    ingreso_estimado: 0,
  }

  for (const cita of citas) {
    switch (cita.estado) {
      case 'pendiente':
        resumen.pendientes++
        resumen.ingreso_estimado += cita.servicio_precio
        break
      case 'confirmada':
        resumen.confirmadas++
        resumen.ingreso_estimado += cita.servicio_precio
        break
      case 'atendida':
        resumen.atendidas++
        resumen.ingreso_estimado += cita.servicio_precio
        break
      case 'cancelada':
        resumen.canceladas++
        break
      case 'no_asistio':
        resumen.no_asistio++
        break
    }
  }

  return res.json({
    fecha,
    resumen,
    citas: citas.map(respuestaCita),
  })
})

/**
 * Cambiar el estado de una cita desde el panel (CF-10).
 * Una cita cancelada es definitiva: reabrirla dejaría el historial y el horario
 * en un estado ambiguo. Al reactivar una cita que había liberado su hora se vuelve
 * a comprobar el traslape, porque otra clienta pudo ocuparla mientras tanto.
 */
adminRouter.patch('/admin/citas/:id', requiereAdmin, (req, res) => {
  const id = Number(req.params.id)

  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ error: 'La cita no es válida', codigo: 'ID_INVALIDO' })
  }

  const parse = estadoSchema.safeParse(req.body)
  if (!parse.success) {
    return res.status(400).json({ error: 'Ese estado no existe', codigo: 'ESTADO_INVALIDO' })
  }

  const nuevo = parse.data.estado

  db.exec('BEGIN IMMEDIATE')
  try {
    const cita = buscarCitaPorId(id)

    if (!cita) {
      db.exec('ROLLBACK')
      return res.status(404).json({
        error: 'No encontramos esa cita',
        codigo: 'CITA_NO_ENCONTRADA',
      })
    }

    if (cita.estado === nuevo) {
      db.exec('ROLLBACK')
      return res.json(respuestaCita(cita))
    }

    if (cita.estado === 'cancelada') {
      db.exec('ROLLBACK')
      return res.status(409).json({
        error: 'Una cita cancelada no se puede reabrir',
        codigo: 'TRANSICION_INVALIDA',
        estado: cita.estado,
      })
    }

    const vuelveAEstarActiva = ESTADOS_ACTIVOS.includes(nuevo) && !ESTADOS_ACTIVOS.includes(cita.estado)

    if (vuelveAEstarActiva && horarioOcupado(cita)) {
      db.exec('ROLLBACK')
      return res.status(409).json({
        error: 'Esa hora ya está ocupada por otra cita',
        codigo: 'HORARIO_OCUPADO',
        horas_alternas: horasAlternas(cita),
      })
    }

    db.prepare('UPDATE citas SET estado = ? WHERE id = ?').run(nuevo, id)
    const actualizada = buscarCitaPorId(id)
    db.exec('COMMIT')

    if (!actualizada) throw new Error('La cita desapareció al cambiar su estado')

    return res.json(respuestaCita(actualizada))
  } catch {
    try {
      db.exec('ROLLBACK')
    } catch {
      // la transacción ya se cerró
    }
    return res.status(500).json({
      error: 'No se pudo cambiar el estado de la cita',
      codigo: 'ERROR_INTERNO',
    })
  }
})
