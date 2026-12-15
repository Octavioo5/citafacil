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

interface BloqueoDbRow {
  id: number
  fecha: string
  hora_inicio: string
  hora_fin: string
  motivo: string | null
}

interface CitaChoqueRow {
  hora: string
  duracion_min: number
  cliente_nombre: string
}

interface ServicioResumen {
  servicio_id: number
  nombre: string
  citas: number
  atendidas: number
  ingreso_cobrado: number
}

const ESTADOS = ['pendiente', 'confirmada', 'atendida', 'cancelada', 'no_asistio'] as const
const ESTADOS_ACTIVOS: readonly string[] = ['pendiente', 'confirmada', 'atendida']

/** La rejilla del salón va en bloques de 30 min entre 09:00 y 19:00. */
const HORA_RE = /^([01]\d|2[0-3]):(00|30)$/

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
 * Totales de un día. Se usa en la agenda y en el reporte para que las dos
 * pantallas no puedan decir números distintos (criterio de CF-12).
 */
function contarCitas(citas: CitaDbRow[]) {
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

  return resumen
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

  const bloqueos = db
    .prepare(
      'SELECT id, fecha, hora_inicio, hora_fin, motivo FROM bloqueos WHERE fecha = ? ORDER BY hora_inicio ASC',
    )
    .all(fecha) as unknown as BloqueoDbRow[]

  const resumen = contarCitas(citas)

  return res.json({
    fecha,
    resumen,
    citas: citas.map(respuestaCita),
    bloqueos: bloqueos.map((bloqueo) => ({
      id: bloqueo.id,
      hora_inicio: bloqueo.hora_inicio,
      hora_fin: bloqueo.hora_fin,
      motivo: bloqueo.motivo,
    })),
  })
})

/**
 * Reporte del día (CF-12). Usa los mismos totales que la agenda para que ambas
 * pantallas coincidan, pero el dinero que muestra es el **cobrado**: solo las
 * citas atendidas (ADR-007). La agenda muestra el estimado, que incluye las
 * pendientes y confirmadas.
 */
adminRouter.get('/admin/reporte', requiereAdmin, (req, res) => {
  const fecha =
    typeof req.query.fecha === 'string' && req.query.fecha
      ? req.query.fecha
      : getFechaLocalMazatlan()

  if (!esFechaValida(fecha)) {
    return res.status(400).json({ error: 'La fecha no es válida', codigo: 'FECHA_INVALIDA' })
  }

  const citas = db
    .prepare(`${SELECT_CITA} WHERE c.fecha = ? ORDER BY c.hora ASC`)
    .all(fecha) as unknown as CitaDbRow[]

  const totales = contarCitas(citas)
  let ingresoCobrado = 0

  const servicios = new Map<number, ServicioResumen>()

  for (const cita of citas) {
    const fila = servicios.get(cita.servicio_id) ?? {
      servicio_id: cita.servicio_id,
      nombre: cita.servicio_nombre,
      citas: 0,
      atendidas: 0,
      ingreso_cobrado: 0,
    }

    fila.citas++

    if (cita.estado === 'atendida') {
      fila.atendidas++
      fila.ingreso_cobrado += cita.servicio_precio
      ingresoCobrado += cita.servicio_precio
    }

    servicios.set(cita.servicio_id, fila)
  }

  return res.json({
    fecha,
    total: totales.total,
    pendientes: totales.pendientes,
    confirmadas: totales.confirmadas,
    atendidas: totales.atendidas,
    canceladas: totales.canceladas,
    no_asistio: totales.no_asistio,
    ingreso_cobrado: ingresoCobrado,
    por_servicio: [...servicios.values()].sort(
      (a, b) => b.citas - a.citas || a.nombre.localeCompare(b.nombre, 'es'),
    ),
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

/**
 * Crear un bloqueo de horario (CF-11): comida, descanso o día completo.
 * El bloqueo impide que se ofrezca ese rango y que una reserva se encime, pero no
 * cancela citas existentes: si ya hay clientas dentro, se avisa para que la dueña
 * decida (cancelar desde el panel deja ver el cambio en el historial).
 */
adminRouter.post('/admin/bloqueos', requiereAdmin, (req, res) => {
  const cuerpo = (req.body ?? {}) as Record<string, unknown>
  const { fecha, hora_inicio, hora_fin, motivo } = cuerpo

  if (typeof fecha !== 'string' || !esFechaValida(fecha)) {
    return res.status(400).json({ error: 'La fecha no es válida', codigo: 'FECHA_INVALIDA' })
  }

  if (fecha < getFechaLocalMazatlan()) {
    return res.status(400).json({
      error: 'No se puede bloquear un día que ya pasó',
      codigo: 'FECHA_PASADA',
    })
  }

  if (
    typeof hora_inicio !== 'string' ||
    typeof hora_fin !== 'string' ||
    !HORA_RE.test(hora_inicio) ||
    !HORA_RE.test(hora_fin)
  ) {
    return res.status(400).json({
      error: 'Las horas van en bloques de 30 minutos (por ejemplo 14:00)',
      codigo: 'HORA_INVALIDA',
    })
  }

  const inicio = horaAMinutos(hora_inicio)
  const fin = horaAMinutos(hora_fin)

  if (inicio >= fin) {
    return res.status(400).json({
      error: 'La hora de fin debe ser posterior a la de inicio',
      codigo: 'RANGO_INVALIDO',
    })
  }

  if (inicio < 540 || fin > 1140) {
    return res.status(400).json({
      error: 'El bloqueo va entre 09:00 y 19:00',
      codigo: 'FUERA_DE_HORARIO',
    })
  }

  const motivoLimpio =
    typeof motivo === 'string' && motivo.trim() ? motivo.trim().slice(0, 60) : null

  db.exec('BEGIN IMMEDIATE')
  try {
    const existentes = db
      .prepare('SELECT hora_inicio, hora_fin FROM bloqueos WHERE fecha = ?')
      .all(fecha) as unknown as BloqueoRow[]

    const encimado = existentes.some(
      (bloqueo) =>
        inicio < horaAMinutos(bloqueo.hora_fin) && fin > horaAMinutos(bloqueo.hora_inicio),
    )

    if (encimado) {
      db.exec('ROLLBACK')
      return res.status(409).json({
        error: 'Ese rango ya está bloqueado',
        codigo: 'BLOQUEO_TRASLAPADO',
      })
    }

    const citas = db
      .prepare(
        `SELECT hora, duracion_min, cliente_nombre FROM citas
          WHERE fecha = ? AND estado IN ('pendiente', 'confirmada', 'atendida')`,
      )
      .all(fecha) as unknown as CitaChoqueRow[]

    const citaEnMedio = citas.find((cita) => {
      const citaInicio = horaAMinutos(cita.hora)
      return inicio < citaInicio + cita.duracion_min && fin > citaInicio
    })

    if (citaEnMedio) {
      db.exec('ROLLBACK')
      return res.status(409).json({
        error: `Ya hay una cita de ${citaEnMedio.cliente_nombre} a las ${citaEnMedio.hora}: cancélala o muévela antes de bloquear`,
        codigo: 'HORARIO_CON_CITAS',
        citas: citas.map((cita) => ({ hora: cita.hora, cliente_nombre: cita.cliente_nombre })),
      })
    }

    const info = db
      .prepare(
        'INSERT INTO bloqueos (fecha, hora_inicio, hora_fin, motivo) VALUES (?, ?, ?, ?)',
      )
      .run(fecha, hora_inicio, hora_fin, motivoLimpio)

    db.exec('COMMIT')

    return res.status(201).json({
      id: Number(info.lastInsertRowid),
      fecha,
      hora_inicio,
      hora_fin,
      motivo: motivoLimpio,
    })
  } catch {
    try {
      db.exec('ROLLBACK')
    } catch {
      // la transacción ya se cerró
    }
    return res.status(500).json({
      error: 'No se pudo guardar el bloqueo',
      codigo: 'ERROR_INTERNO',
    })
  }
})

/** Quitar un bloqueo devuelve esas horas a la disponibilidad. */
adminRouter.delete('/admin/bloqueos/:id', requiereAdmin, (req, res) => {
  const id = Number(req.params.id)

  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ error: 'El bloqueo no es válido', codigo: 'ID_INVALIDO' })
  }

  const info = db.prepare('DELETE FROM bloqueos WHERE id = ?').run(id)

  if (info.changes === 0) {
    return res.status(404).json({
      error: 'No encontramos ese bloqueo',
      codigo: 'BLOQUEO_NO_ENCONTRADO',
    })
  }

  return res.json({ borrado: true })
})
