import { Router } from 'express'
import { db } from './db.ts'

export const serviciosRouter = Router()

interface ServicioRow {
  id: number
  slug: string
  nombre: string
  duracion_min: number
  precio: number
}

serviciosRouter.get('/servicios', (_req, res) => {
  const servicios = db
    .prepare(
      'SELECT id, slug, nombre, duracion_min, precio FROM servicios WHERE activo = 1 ORDER BY orden ASC',
    )
    .all() as unknown as ServicioRow[]

  res.json(servicios)
})
