import { Router } from 'express'
import { z } from 'zod'
import { db } from './db.ts'
import {
  calcularHoras,
  cumpleAnticipacion,
  esFechaValida,
  getFechaLocalMazatlan,
  minutosAhoraLocal,
} from './disponibilidad.ts'

export const citasRouter = Router()

const ALFABETO = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
const APERTURA_MIN = 9 * 60
const CIERRE_MIN = 19 * 60

interface ServicioRow {
  id: number
  nombre: string
  duracion_min: number
  precio: number
}

interface CitaRow {
  hora: string
  duracion_min: number
}

interface BloqueoRow {
  hora_inicio: string
  hora_fin: string
}

const citaSchema = z.object({
  servicio_id: z.number().int().positive(),
  fecha: z.string().refine(esFechaValida, 'La fecha no es válida'),
  hora: z.string().regex(/^\d{2}:\d{2}$/, 'La hora debe tener el formato HH:MM'),
  cliente_nombre: z
    .string()
    .trim()
    .min(2, 'El nombre debe tener al menos 2 caracteres')
    .max(60, 'El nombre no puede pasar de 60 caracteres'),
  cliente_telefono: z
    .string()
    .transform((valor) => valor.replace(/[\s-]/g, ''))
    .pipe(z.string().regex(/^\d{10}$/, 'El teléfono debe tener 10 dígitos')),
  notas: z.string().max(200, 'Las notas no pueden pasar de 200 caracteres').optional(),
  acepta_aviso: z.literal(true, {
    message: 'Debes aceptar el aviso de privacidad',
  }),
})

function horaAMinutos(hora: string): number {
  const [h, m] = hora.split(':').map(Number)
  return h * 60 + m
}

function generarCodigo(): string {
  let codigo = ''
  for (let i = 0; i < 6; i++) {
    codigo += ALFABETO.charAt(Math.floor(Math.random() * ALFABETO.length))
  }
  return codigo
}

function crearCodigoUnico(): string {
  for (let intento = 0; intento < 5; intento++) {
    const codigo = generarCodigo()
    const existe = db.prepare('SELECT 1 FROM citas WHERE codigo = ?').get(codigo)
    if (!existe) return codigo
  }
  throw new Error('No se pudo generar un código único')
}

function ahoraLocal(): string {
  const partes = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Mazatlan',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(new Date())

  const valor = (tipo: string): string =>
    partes.find((parte) => parte.type === tipo)?.value ?? '00'

  return `${valor('year')}-${valor('month')}-${valor('day')} ${valor('hour')}:${valor('minute')}:${valor('second')}`
}

function horasAlternas(servicio: ServicioRow, fecha: string, hora: string): string[] {
  const { horas } = calcularHoras(servicio, fecha)
  const posteriores = horas.filter((h) => h > hora)
  return (posteriores.length > 0 ? posteriores : horas).slice(0, 3)
}

interface CitaDetalleRow {
  codigo: string
  fecha: string
  hora: string
  duracion_min: number
  estado: string
  cliente_nombre: string
  servicio_id: number
  servicio_nombre: string
  servicio_precio: number
}

const CODIGO_VALIDO = /^[A-HJ-NP-Z2-9]{6}$/

const MENSAJES_NO_CANCELABLE: Record<string, string> = {
  cancelada: 'Esta cita ya está cancelada',
  atendida: 'Esta cita ya se atendió',
  no_asistio: 'Esta cita se marcó como no asistida',
}

function normalizarCodigo(valor: string): string {
  return valor.trim().toUpperCase()
}

function buscarCita(codigo: string): CitaDetalleRow | undefined {
  return db
    .prepare(
      `SELECT c.codigo, c.fecha, c.hora, c.duracion_min, c.estado, c.cliente_nombre,
              s.id AS servicio_id, s.nombre AS servicio_nombre, s.precio AS servicio_precio
       FROM citas c
       JOIN servicios s ON c.servicio_id = s.id
       WHERE c.codigo = ?`,
    )
    .get(codigo) as unknown as CitaDetalleRow | undefined
}

function respuestaCita(cita: CitaDetalleRow) {
  return {
    codigo: cita.codigo,
    fecha: cita.fecha,
    hora: cita.hora,
    duracion_min: cita.duracion_min,
    estado: cita.estado,
    cliente_nombre: cita.cliente_nombre,
    servicio: {
      id: cita.servicio_id,
      nombre: cita.servicio_nombre,
      precio: cita.servicio_precio,
    },
  }
}

citasRouter.get('/citas/:codigo', (req, res) => {
  const codigo = normalizarCodigo(req.params.codigo)

  if (!CODIGO_VALIDO.test(codigo)) {
    return res.status(400).json({
      error: 'Ese código no es válido',
      codigo: 'CODIGO_INVALIDO',
    })
  }

  const cita = buscarCita(codigo)
  if (!cita) {
    return res.status(404).json({
      error: 'No encontramos esa cita',
      codigo: 'CITA_NO_ENCONTRADA',
    })
  }

  return res.json(respuestaCita(cita))
})

citasRouter.post('/citas/:codigo/cancelar', (req, res) => {
  const codigo = normalizarCodigo(req.params.codigo)

  if (!CODIGO_VALIDO.test(codigo)) {
    return res.status(400).json({
      error: 'Ese código no es válido',
      codigo: 'CODIGO_INVALIDO',
    })
  }

  db.exec('BEGIN IMMEDIATE')
  try {
    const cita = buscarCita(codigo)

    if (!cita) {
      db.exec('ROLLBACK')
      return res.status(404).json({
        error: 'No encontramos esa cita',
        codigo: 'CITA_NO_ENCONTRADA',
      })
    }

    if (cita.estado !== 'pendiente' && cita.estado !== 'confirmada') {
      db.exec('ROLLBACK')
      return res.status(409).json({
        error: MENSAJES_NO_CANCELABLE[cita.estado] ?? 'Esta cita no se puede cancelar',
        codigo: 'NO_SE_PUEDE_CANCELAR',
        estado: cita.estado,
      })
    }

    db.prepare("UPDATE citas SET estado = 'cancelada' WHERE codigo = ?").run(codigo)

    const actualizada = buscarCita(codigo)
    db.exec('COMMIT')

    if (!actualizada) throw new Error('La cita desapareció al cancelarla')

    return res.json(respuestaCita(actualizada))
  } catch {
    try {
      db.exec('ROLLBACK')
    } catch {
      // la transacción ya se cerró
    }
    return res.status(500).json({
      error: 'No se pudo cancelar la cita',
      codigo: 'ERROR_INTERNO',
    })
  }
})

citasRouter.post('/citas', (req, res) => {
  const parse = citaSchema.safeParse(req.body)
  if (!parse.success) {
    return res.status(400).json({
      error: parse.error.issues[0]?.message ?? 'Datos de cita inválidos',
      codigo: 'DATOS_INVALIDOS',
    })
  }

  const datos = parse.data
  const inicio = horaAMinutos(datos.hora)

  if (inicio % 30 !== 0 || inicio < APERTURA_MIN || inicio > CIERRE_MIN - 30) {
    return res.status(400).json({
      error: 'Ese horario no está disponible',
      codigo: 'HORARIO_INVALIDO',
    })
  }

  const servicio = db
    .prepare(
      'SELECT id, nombre, duracion_min, precio FROM servicios WHERE id = ? AND activo = 1',
    )
    .get(datos.servicio_id) as ServicioRow | undefined

  if (!servicio) {
    return res.status(404).json({
      error: 'Servicio no encontrado',
      codigo: 'SERVICIO_NO_ENCONTRADO',
    })
  }

  const fin = inicio + servicio.duracion_min
  if (fin > CIERRE_MIN) {
    return res.status(400).json({
      error: 'El servicio no cabe antes del cierre (19:00)',
      codigo: 'FUERA_DE_HORARIO',
    })
  }

  const disponibilidad = calcularHoras(servicio, datos.fecha)
  if (disponibilidad.cerrado) {
    if (disponibilidad.motivo === 'Domingo cerrado') {
      return res.status(400).json({
        error: 'El salón está cerrado los domingos',
        codigo: 'DIA_CERRADO',
      })
    }

    if (disponibilidad.motivo === 'Fuera del plazo de reserva') {
      return res.status(400).json({
        error: 'Esa fecha está fuera del plazo de reserva',
        codigo: 'FECHA_INVALIDA',
      })
    }

    return res.status(400).json({
      error: disponibilidad.motivo
        ? `Ese día no está disponible: ${disponibilidad.motivo}`
        : 'Ese horario no está disponible',
      codigo: 'HORARIO_INVALIDO',
    })
  }

  // Si es hoy, la hora debe respetar las 2 horas de anticipación.
  if (
    !cumpleAnticipacion(
      datos.fecha,
      inicio,
      getFechaLocalMazatlan(),
      minutosAhoraLocal(),
    )
  ) {
    return res.status(400).json({
      error: 'Faltan menos de 2 horas para esa cita',
      codigo: 'MUY_PRONTO',
    })
  }

  if (!disponibilidad.horas.includes(datos.hora)) {
    return res.status(409).json({
      error: 'Ese horario ya no está disponible',
      codigo: 'HORARIO_OCUPADO',
      horas_alternas: horasAlternas(servicio, datos.fecha, datos.hora),
    })
  }

  db.exec('BEGIN IMMEDIATE')
  try {
    const citas = db
      .prepare(
        `SELECT hora, duracion_min FROM citas
         WHERE fecha = ? AND estado IN ('pendiente', 'confirmada', 'atendida')`,
      )
      .all(datos.fecha) as unknown as CitaRow[]

    const bloqueos = db
      .prepare('SELECT hora_inicio, hora_fin FROM bloqueos WHERE fecha = ?')
      .all(datos.fecha) as unknown as BloqueoRow[]

    const ocupado =
      citas.some(
        (cita) =>
          inicio < horaAMinutos(cita.hora) + cita.duracion_min &&
          fin > horaAMinutos(cita.hora),
      ) ||
      bloqueos.some(
        (bloqueo) =>
          inicio < horaAMinutos(bloqueo.hora_fin) &&
          fin > horaAMinutos(bloqueo.hora_inicio),
      )

    if (ocupado) {
      db.exec('ROLLBACK')
      return res.status(409).json({
        error: 'Ese horario ya no está disponible',
        codigo: 'HORARIO_OCUPADO',
        horas_alternas: horasAlternas(servicio, datos.fecha, datos.hora),
      })
    }

    const codigo = crearCodigoUnico()

    db.prepare(
      `INSERT INTO citas
         (codigo, servicio_id, fecha, hora, duracion_min, cliente_nombre,
          cliente_telefono, notas, estado, creada_en)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'pendiente', ?)`,
    ).run(
      codigo,
      servicio.id,
      datos.fecha,
      datos.hora,
      servicio.duracion_min,
      datos.cliente_nombre,
      datos.cliente_telefono,
      datos.notas ?? null,
      ahoraLocal(),
    )

    db.exec('COMMIT')

    return res.status(201).json({
      codigo,
      fecha: datos.fecha,
      hora: datos.hora,
      duracion_min: servicio.duracion_min,
      estado: 'pendiente',
      servicio: {
        id: servicio.id,
        nombre: servicio.nombre,
        precio: servicio.precio,
      },
    })
  } catch {
    try {
      db.exec('ROLLBACK')
    } catch {
      // la transacción ya se cerró
    }
    return res.status(500).json({
      error: 'No se pudo registrar la cita',
      codigo: 'ERROR_INTERNO',
    })
  }
})
