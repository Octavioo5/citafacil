import { Router } from 'express'
import { db } from './db.ts'
import { requiereAdmin } from './auth.ts'
import { getFechaLocalMazatlan, esFechaValida } from './disponibilidad.ts'

export const adminRouter = Router()

interface CitaDbRow {
  id: number
  codigo: string
  hora: string
  duracion_min: number
  cliente_nombre: string
  cliente_telefono: string
  notas: string | null
  estado: string
  servicio_id: number
  servicio_nombre: string
  servicio_precio: number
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
    .prepare(
      `SELECT c.id, c.codigo, c.hora, c.duracion_min, c.cliente_nombre,
              c.cliente_telefono, c.notas, c.estado,
              s.id AS servicio_id, s.nombre AS servicio_nombre, s.precio AS servicio_precio
       FROM citas c
       JOIN servicios s ON s.id = c.servicio_id
       WHERE c.fecha = ?
       ORDER BY c.hora ASC`,
    )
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
    citas: citas.map((cita) => ({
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
    })),
  })
})
