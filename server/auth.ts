import type { RequestHandler } from 'express'

/**
 * Protege las rutas de administración con la cabecera X-Admin-Token.
 * La clave vive en .env (ADMIN_TOKEN) y nunca se expone al navegador.
 */
export const requiereAdmin: RequestHandler = (req, res, next) => {
  const token = req.header('x-admin-token')

  if (!token || token !== process.env.ADMIN_TOKEN) {
    res.status(401).json({ error: 'No autorizado', codigo: 'NO_AUTORIZADO' })
    return
  }

  next()
}
