import express from 'express'
import { existsSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import './db.ts'
import { asegurarDatosIniciales } from './datos-iniciales.ts'
import { serviciosRouter } from './servicios.ts'
import { disponibilidadRouter } from './disponibilidad.ts'
import { citasRouter } from './citas.ts'
import { adminRouter } from './admin.ts'

try {
  process.loadEnvFile()
} catch {
  // .env es opcional en desarrollo
}

// Si el disco llega vacío (plan gratuito al redesplegar), carga los datos base.
asegurarDatosIniciales()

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

    // Errores del lector del cuerpo (JSON malformado, cuerpo enorme). Son culpa
    // de quien llama, no del servidor: 400, no 500. Los del servidor siguen siendo 500.
    const cuerpo = err as { status?: unknown; type?: unknown }
    const estado = Number(cuerpo.status)

    if (estado >= 400 && estado < 500) {
      res.status(estado).json({
        error:
          cuerpo.type === 'entity.parse.failed'
            ? 'El cuerpo de la petición no es JSON válido'
            : 'La petición no es válida',
        codigo: 'DATOS_INVALIDOS',
      })
      return
    }

    res.status(500).json({ error: 'Error interno', codigo: 'ERROR_INTERNO' })
  },
)

const port = Number(process.env.PORT ?? 3001)

if (process.env.NODE_ENV !== 'test') {
  app.listen(port, () => {
    console.log(`CitaFácil escuchando en http://localhost:${port}`)
  })
}
