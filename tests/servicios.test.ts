import assert from 'node:assert/strict'
import test from 'node:test'
import request from 'supertest'

process.env.NODE_ENV = 'test'

const { app } = await import('../server/index.ts')
const { db } = await import('../server/db.ts')

interface ServicioApi {
  id: number
  slug: string
  nombre: string
  duracion_min: number
  precio: number
}

const SLUG_INACTIVO = 'prueba-servicio-inactivo'

test.before(() => {
  db.prepare('DELETE FROM servicios WHERE slug = ?').run(SLUG_INACTIVO)
  db.prepare(
    `INSERT INTO servicios (slug, nombre, duracion_min, precio, activo, orden)
     VALUES (?, ?, ?, ?, 0, 0)`,
  ).run(SLUG_INACTIVO, 'Servicio inactivo de prueba', 30, 100)
})

test.after(() => {
  db.prepare('DELETE FROM servicios WHERE slug = ?').run(SLUG_INACTIVO)
})

test('GET /api/servicios responde 200 con una lista', async () => {
  const res = await request(app).get('/api/servicios')

  assert.equal(res.status, 200)
  assert.ok(Array.isArray(res.body))
})

test('el seed es idempotente: dos ejecuciones dejan los 5 servicios y el horario', async () => {
  const { sembrarDatosIniciales } = await import('../server/datos-iniciales.ts')

  sembrarDatosIniciales()
  sembrarDatosIniciales()

  const filas = db
    .prepare(
      `SELECT slug, COUNT(*) AS veces FROM servicios
       WHERE slug IN ('corte', 'peinado', 'unas', 'facial', 'tinte')
       GROUP BY slug`,
    )
    .all() as unknown as Array<{ slug: string; veces: number }>

  assert.equal(filas.length, 5)
  for (const fila of filas) {
    assert.equal(fila.veces, 1, `el servicio ${fila.slug} no se duplica`)
  }

  const cierre = db
    .prepare("SELECT valor FROM ajustes WHERE clave = 'horario_cierre'")
    .get() as { valor: string }

  assert.equal(cierre.valor, '19:00')
})

test('devuelve solo los servicios activos, con la forma esperada', async () => {
  const res = await request(app).get('/api/servicios')
  const servicios = res.body as ServicioApi[]

  const activos = db
    .prepare(
      'SELECT id, slug FROM servicios WHERE activo = 1 ORDER BY orden ASC',
    )
    .all() as unknown as Array<{ id: number; slug: string }>

  assert.equal(servicios.length, activos.length)
  assert.ok(servicios.length >= 5, 'el seed deja al menos 5 servicios')
  assert.deepEqual(
    servicios.map((s) => s.slug),
    activos.map((s) => s.slug),
    'vienen ordenados por `orden`',
  )
  assert.ok(
    !servicios.some((s) => s.slug === SLUG_INACTIVO),
    'no incluye servicios con activo = 0',
  )

  for (const servicio of servicios) {
    assert.deepEqual(Object.keys(servicio).sort(), [
      'duracion_min',
      'id',
      'nombre',
      'precio',
      'slug',
    ])
    assert.equal(typeof servicio.id, 'number')
    assert.equal(typeof servicio.nombre, 'string')
    assert.ok(servicio.duracion_min > 0)
    assert.ok(servicio.precio >= 0)
  }
})
