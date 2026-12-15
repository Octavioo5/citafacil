import assert from 'node:assert/strict'
import test, { after } from 'node:test'
import request from 'supertest'

process.env.NODE_ENV = 'test'
process.env.ADMIN_TOKEN = 'clave-de-prueba'

const { app } = await import('../server/index.ts')
const { db } = await import('../server/db.ts')
const { getFechaLocalMazatlan } = await import('../server/disponibilidad.ts')

const CLAVE = { 'X-Admin-Token': 'clave-de-prueba' }

const corte = db
  .prepare('SELECT id, precio FROM servicios WHERE duracion_min = 30 AND activo = 1 LIMIT 1')
  .get() as { id: number; precio: number }

function fechaOffset(diasOffset: number): string {
  const hoy = getFechaLocalMazatlan()
  const [y, m, d] = hoy.split('-').map(Number)
  const fecha = new Date(Date.UTC(y, m - 1, d + diasOffset))
  const rY = fecha.getUTCFullYear()
  const rM = String(fecha.getUTCMonth() + 1).padStart(2, '0')
  const rD = String(fecha.getUTCDate()).padStart(2, '0')
  return `${rY}-${rM}-${rD}`
}

const FECHA = fechaOffset(10)

function limpiar(fecha = FECHA): void {
  db.prepare('DELETE FROM citas WHERE fecha = ?').run(fecha)
}

function insertar(
  codigo: string,
  hora: string,
  estado: string,
  nombre = 'Clienta',
  telefono = '6671234567',
  notas: string | null = null,
): void {
  db.prepare(
    `INSERT INTO citas (codigo, servicio_id, fecha, hora, duracion_min,
       cliente_nombre, cliente_telefono, notas, estado, creada_en)
     VALUES (?, ?, ?, ?, 30, ?, ?, ?, ?, '2026-12-01 09:00:00')`,
  ).run(codigo, corte.id, FECHA, hora, nombre, telefono, notas, estado)
}

test('1) Sin cabecera X-Admin-Token → 401', async () => {
  const res = await request(app).get(`/api/admin/citas?fecha=${FECHA}`)
  assert.equal(res.status, 401)
  assert.equal(res.body.codigo, 'NO_AUTORIZADO')
})

test('2) Cabecera con otra clave → 401', async () => {
  const res = await request(app)
    .get(`/api/admin/citas?fecha=${FECHA}`)
    .set('X-Admin-Token', 'otra-clave')
  assert.equal(res.status, 401)
  assert.equal(res.body.codigo, 'NO_AUTORIZADO')
})

test('3) Citas del día ordenadas por hora con clienta, servicio y teléfono', async () => {
  limpiar()
  insertar('AAA111', '11:00', 'pendiente', 'Lupita Sánchez', '6671112233')
  insertar('BBB222', '09:00', 'confirmada', 'Ana Ruiz', '6674445566')
  insertar('CCC333', '10:00', 'atendida', 'Rosa Mena', '6677778899', 'Alergia al tinte')

  const res = await request(app).get(`/api/admin/citas?fecha=${FECHA}`).set(CLAVE)

  assert.equal(res.status, 200)
  assert.equal(res.body.fecha, FECHA)
  assert.deepEqual(
    res.body.citas.map((c: { hora: string }) => c.hora),
    ['09:00', '10:00', '11:00'],
  )

  const primera = res.body.citas[0]
  assert.equal(primera.cliente_nombre, 'Ana Ruiz')
  assert.equal(primera.cliente_telefono, '6674445566')
  assert.equal(primera.estado, 'confirmada')
  assert.equal(primera.codigo, 'BBB222')
  assert.deepEqual(primera.servicio, { id: corte.id, nombre: 'Corte', precio: corte.precio })
  assert.equal(res.body.citas[1].notas, 'Alergia al tinte')
})

test('4) Resumen: canceladas y no asistidas no suman al ingreso estimado', async () => {
  limpiar()
  insertar('D1', '09:00', 'pendiente')
  insertar('D2', '10:00', 'confirmada')
  insertar('D3', '11:00', 'atendida')
  insertar('D4', '12:00', 'cancelada')
  insertar('D5', '13:00', 'no_asistio')

  const res = await request(app).get(`/api/admin/citas?fecha=${FECHA}`).set(CLAVE)

  assert.deepEqual(res.body.resumen, {
    total: 5,
    pendientes: 1,
    confirmadas: 1,
    atendidas: 1,
    canceladas: 1,
    no_asistio: 1,
    ingreso_estimado: corte.precio * 3,
  })
})

test('5) Fecha inválida → 400 FECHA_INVALIDA', async () => {
  for (const mala of ['2026-13-45', 'mañana', '2026-02-30']) {
    const res = await request(app).get(`/api/admin/citas?fecha=${mala}`).set(CLAVE)
    assert.equal(res.status, 400, `debería rechazar "${mala}"`)
    assert.equal(res.body.codigo, 'FECHA_INVALIDA')
  }
})

test('6) Día sin citas → lista vacía y contadores en cero', async () => {
  limpiar()
  const res = await request(app).get(`/api/admin/citas?fecha=${FECHA}`).set(CLAVE)

  assert.equal(res.status, 200)
  assert.deepEqual(res.body.citas, [])
  assert.deepEqual(res.body.resumen, {
    total: 0,
    pendientes: 0,
    confirmadas: 0,
    atendidas: 0,
    canceladas: 0,
    no_asistio: 0,
    ingreso_estimado: 0,
  })
})

test('7) Sin fecha en la query → devuelve hoy en hora de Culiacán', async () => {
  const res = await request(app).get('/api/admin/citas').set(CLAVE)

  assert.equal(res.status, 200)
  assert.equal(res.body.fecha, getFechaLocalMazatlan())
  assert.ok(Array.isArray(res.body.citas))
})

after(() => {
  limpiar()
})
