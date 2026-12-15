import express from 'express'
import { existsSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import './db.ts'
import { serviciosRouter } from './servicios.ts'
import { disponibilidadRouter } from './disponibilidad.ts'
import { citasRouter } from './citas.ts'
import { adminRouter } from './admin.ts'

try {
  process.loadEnvFile()
} catch {
  // .env es opcional en desarrollo
}

export const app = express()
app.use(express.json({ limit: '100kb' }))

app.get('/api/salud', (_req, res) => {
  res.json({ ok: true, servicio: 'CitaFácil', version: '0.1.0' })
})

app.use('/api', serviciosRouter)
app.use('/api', disponibilidadRouter)
app.use('/api', citasRouter)
app.use('/api', adminRouter)

const here = dirname(fileURLToPath(import.meta.url))
const distDir = join(here, '..', 'dist')

if (existsSync(distDir)) {
  app.use(express.static(distDir))
  app.use((req, res, next) => {
    if (req.method !== 'GET' || req.path.startsWith('/api')) {
      next()
      return
    }
    res.sendFile(join(distDir, 'index.html'))
  })
}

app.use((_req, res) => {
  res.status(404).json({ error: 'No encontrado', codigo: 'NO_ENCONTRADO' })
})

app.use(
  (
    err: unknown,
    _req: express.Request,
    res: express.Response,
    _next: express.NextFunction,
  ) => {
    console.error(err)
    res.status(500).json({ error: 'Error interno', codigo: 'ERROR_INTERNO' })
  },
)

const port = Number(process.env.PORT ?? 3001)

if (process.env.NODE_ENV !== 'test') {
  app.listen(port, () => {
    console.log(`CitaFácil escuchando en http://localhost:${port}`)
  })
}
