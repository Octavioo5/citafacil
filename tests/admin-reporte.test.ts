import assert from 'node:assert/strict'
import test, { after } from 'node:test'
import request from 'supertest'

process.env.NODE_ENV = 'test'
process.env.ADMIN_TOKEN = 'clave-de-prueba'

const { app } = await import('../server/index.ts')
const { db } = await import('../server/db.ts')
const { getFechaLocalMazatlan } = await import('../server/disponibilidad.ts')

const CLAVE = { 'X-Admin-Token': 'clave-de-prueba' }

const servicios = db
  .prepare('SELECT id, precio FROM servicios WHERE activo = 1 ORDER BY id LIMIT 2')
  .all() as unknown as { id: number; precio: number }[]

const [servicioA, servicioB] = servicios

function fechaOffset(diasOffset: number): string {
  const hoy = getFechaLocalMazatlan()
  const [y, m, d] = hoy.split('-').map(Number)
  const fecha = new Date(Date.UTC(y, m - 1, d + diasOffset))
  return fecha.toISOString().split('T')[0]
}

/** Una fecha futura que no caiga en domingo. */
function fechaHabil(offset: number): string {
  let n = offset
  while (true) {
    const fecha = fechaOffset(n)
    const [y, m, d] = fecha.split('-').map(Number)
    if (new Date(Date.UTC(y, m - 1, d)).getUTCDay() !== 0) return fecha
    n++
  }
}

const FECHA = fechaHabil(13)

function limpiar(fecha = FECHA): void {
  db.prepare('DELETE FROM citas WHERE fecha = ?').run(fecha)
  db.prepare('DELETE FROM bloqueos WHERE fecha = ?').run(fecha)
}

function insertar(
  codigo: string,
  hora: string,
  estado: string,
  servicio: { id: number } = servicioA,
): void {
  db.prepare(
    `INSERT INTO citas (codigo, servicio_id, fecha, hora, duracion_min,
       cliente_nombre, cliente_telefono, notas, estado, creada_en)
     VALUES (?, ?, ?, ?, 30, 'Clienta', '6671234567', NULL, ?, '2026-12-01 09:00:00')`,
  ).run(codigo, servicio.id, FECHA, hora, estado)
}

test('1) Sin X-Admin-Token → 401', async () => {
  const res = await request(app).get(`/api/admin/reporte?fecha=${FECHA}`)

  assert.equal(res.status, 401)
  assert.equal(res.body.codigo, 'NO_AUTORIZADO')
})

test('2) Fecha imposible → 400 FECHA_INVALIDA', async () => {
  const res = await request(app)
    .get('/api/admin/reporte?fecha=2026-13-45')
    .set(CLAVE)

  assert.equal(res.status, 400)
  assert.equal(res.body.codigo, 'FECHA_INVALIDA')
})

test('3) Día sin citas → todo en cero', async () => {
  limpiar()

  const res = await request(app).get(`/api/admin/reporte?fecha=${FECHA}`).set(CLAVE)

  assert.equal(res.status, 200)
  assert.equal(res.body.fecha, FECHA)
  assert.equal(res.body.total, 0)
  assert.equal(res.body.atendidas, 0)
  assert.equal(res.body.ingreso_cobrado, 0)
  assert.deepEqual(res.body.por_servicio, [])
})

test('4) B-02: totales por estado e ingreso cobrado solo con las atendidas', async () => {
  limpiar()
  insertar('R1', '09:00', 'pendiente')
  insertar('R2', '09:30', 'confirmada')
  insertar('R3', '10:00', 'atendida')
  insertar('R4', '10:30', 'cancelada')
  insertar('R5', '11:00', 'no_asistio')
  insertar('R6', '11:30', 'atendida', servicioB)

  const res = await request(app).get(`/api/admin/reporte?fecha=${FECHA}`).set(CLAVE)

  assert.equal(res.status, 200)
  assert.equal(res.body.total, 6)
  assert.equal(res.body.pendientes, 1)
  assert.equal(res.body.confirmadas, 1)
  assert.equal(res.body.atendidas, 2)
  assert.equal(res.body.canceladas, 1)
  assert.equal(res.body.no_asistio, 1)
  assert.equal(res.body.ingreso_cobrado, servicioA.precio + servicioB.precio)

  assert.equal(res.body.por_servicio.length, 2)

  const filaA = res.body.por_servicio[0]
  assert.equal(filaA.servicio_id, servicioA.id)
  assert.equal(filaA.citas, 5)
  assert.equal(filaA.atendidas, 1)
  assert.equal(filaA.ingreso_cobrado, servicioA.precio)

  const filaB = res.body.por_servicio[1]
  assert.equal(filaB.servicio_id, servicioB.id)
  assert.equal(filaB.citas, 1)
  assert.equal(filaB.ingreso_cobrado, servicioB.precio)
})

test('5) El reporte coincide con la agenda del mismo día', async () => {
  limpiar()
  insertar('R7', '12:00', 'pendiente')
  insertar('R8', '12:30', 'atendida')
  insertar('R9', '13:00', 'cancelada')

  const agenda = await request(app).get(`/api/admin/citas?fecha=${FECHA}`).set(CLAVE)
  const reporte = await request(app).get(`/api/admin/reporte?fecha=${FECHA}`).set(CLAVE)

  assert.equal(agenda.status, 200)
  assert.equal(reporte.status, 200)

  for (const campo of ['total', 'atendidas', 'canceladas', 'no_asistio']) {
    assert.equal(
      reporte.body[campo],
      agenda.body.resumen[campo],
      `el total de «${campo}» debe coincidir`,
    )
  }

  // ADR-007: el reporte cobra solo atendidas; la agenda estima también pendientes.
  assert.equal(reporte.body.ingreso_cobrado, servicioA.precio)
  assert.equal(
    agenda.body.resumen.ingreso_estimado - reporte.body.ingreso_cobrado,
    servicioA.precio,
    'la diferencia es exactamente la cita pendiente',
  )
})

test('6) Sin fecha devuelve el día de hoy', async () => {
  const res = await request(app).get('/api/admin/reporte').set(CLAVE)

  assert.equal(res.status, 200)
  assert.equal(res.body.fecha, getFechaLocalMazatlan())
})

after(() => {
  limpiar()
})
