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
  return fecha.toISOString().split('T')[0]
}

const FECHA = fechaOffset(11)

function limpiar(fecha = FECHA): void {
  db.prepare('DELETE FROM citas WHERE fecha = ?').run(fecha)
  db.prepare('DELETE FROM bloqueos WHERE fecha = ?').run(fecha)
}

function insertar(codigo: string, hora: string, estado: string): number {
  const info = db.prepare(
    `INSERT INTO citas (codigo, servicio_id, fecha, hora, duracion_min,
       cliente_nombre, cliente_telefono, notas, estado, creada_en)
     VALUES (?, ?, ?, ?, 30, 'Clienta', '6671234567', NULL, ?, '2026-12-01 09:00:00')`,
  ).run(codigo, corte.id, FECHA, hora, estado)

  return Number(info.lastInsertRowid)
}

function estadoEnBase(id: number): string {
  const fila = db.prepare('SELECT estado FROM citas WHERE id = ?').get(id) as
    | { estado: string }
    | undefined
  assert.ok(fila, 'la cita debería seguir existiendo')
  return fila.estado
}

test('1) Sin X-Admin-Token → 401', async () => {
  const id = insertar('E1', '09:00', 'pendiente')
  const res = await request(app).patch(`/api/admin/citas/${id}`).send({ estado: 'atendida' })

  assert.equal(res.status, 401)
  assert.equal(res.body.codigo, 'NO_AUTORIZADO')
})

test('2) Estado inexistente → 400 ESTADO_INVALIDO', async () => {
  const id = insertar('E2', '09:00', 'pendiente')
  const res = await request(app)
    .patch(`/api/admin/citas/${id}`)
    .set(CLAVE)
    .send({ estado: 'desayunando' })

  assert.equal(res.status, 400)
  assert.equal(res.body.codigo, 'ESTADO_INVALIDO')
})

test('3) Cita inexistente → 404 CITA_NO_ENCONTRADA', async () => {
  const res = await request(app)
    .patch('/api/admin/citas/999999')
    .set(CLAVE)
    .send({ estado: 'atendida' })

  assert.equal(res.status, 404)
  assert.equal(res.body.codigo, 'CITA_NO_ENCONTRADA')
})

test('4) pendiente → atendida: se guarda y el resumen la cuenta', async () => {
  limpiar()
  const id = insertar('E4', '10:00', 'pendiente')

  const res = await request(app)
    .patch(`/api/admin/citas/${id}`)
    .set(CLAVE)
    .send({ estado: 'atendida' })

  assert.equal(res.status, 200)
  assert.equal(res.body.estado, 'atendida')
  assert.equal(res.body.id, id)
  assert.deepEqual(res.body.servicio, { id: corte.id, nombre: 'Corte', precio: corte.precio })
  assert.equal(estadoEnBase(id), 'atendida')

  const agenda = await request(app).get(`/api/admin/citas?fecha=${FECHA}`).set(CLAVE)
  assert.equal(agenda.body.resumen.atendidas, 1)
  assert.equal(agenda.body.resumen.ingreso_estimado, corte.precio)
})

test('5) cancelada → atendida → 409 TRANSICION_INVALIDA y no cambia', async () => {
  limpiar()
  const id = insertar('E5', '11:00', 'cancelada')

  const res = await request(app)
    .patch(`/api/admin/citas/${id}`)
    .set(CLAVE)
    .send({ estado: 'atendida' })

  assert.equal(res.status, 409)
  assert.equal(res.body.codigo, 'TRANSICION_INVALIDA')
  assert.equal(res.body.estado, 'cancelada')
  assert.equal(estadoEnBase(id), 'cancelada')
})

test('6) Cancelar desde el panel libera el horario', async () => {
  limpiar()
  const id = insertar('E6', '12:00', 'pendiente')

  const antes = await request(app).get(
    `/api/disponibilidad?fecha=${FECHA}&servicio_id=${corte.id}`,
  )
  assert.ok(!antes.body.horas.includes('12:00'))

  const res = await request(app)
    .patch(`/api/admin/citas/${id}`)
    .set(CLAVE)
    .send({ estado: 'cancelada' })

  assert.equal(res.status, 200)
  assert.equal(res.body.estado, 'cancelada')

  const despues = await request(app).get(
    `/api/disponibilidad?fecha=${FECHA}&servicio_id=${corte.id}`,
  )
  assert.ok(despues.body.horas.includes('12:00'))
})

test('7) no_asistio → atendida: 409 si la hora ya la ocupó otra, 200 si está libre', async () => {
  limpiar()
  const id = insertar('E7', '13:00', 'no_asistio')
  insertar('E7B', '13:00', 'pendiente')

  const choque = await request(app)
    .patch(`/api/admin/citas/${id}`)
    .set(CLAVE)
    .send({ estado: 'atendida' })

  assert.equal(choque.status, 409)
  assert.equal(choque.body.codigo, 'HORARIO_OCUPADO')
  assert.ok(Array.isArray(choque.body.horas_alternas))
  assert.equal(estadoEnBase(id), 'no_asistio')

  // la otra cita se cancela y ahora sí cabe
  db.prepare("UPDATE citas SET estado = 'cancelada' WHERE codigo = 'E7B'").run()

  const libre = await request(app)
    .patch(`/api/admin/citas/${id}`)
    .set(CLAVE)
    .send({ estado: 'atendida' })

  assert.equal(libre.status, 200)
  assert.equal(libre.body.estado, 'atendida')
})

test('8) Repetir el mismo estado → 200 sin romper nada', async () => {
  limpiar()
  const id = insertar('E8', '14:00', 'atendida')

  const res = await request(app)
    .patch(`/api/admin/citas/${id}`)
    .set(CLAVE)
    .send({ estado: 'atendida' })

  assert.equal(res.status, 200)
  assert.equal(res.body.estado, 'atendida')
  assert.equal(estadoEnBase(id), 'atendida')
})

test('9) id no numérico → 400 ID_INVALIDO', async () => {
  const res = await request(app)
    .patch('/api/admin/citas/abc')
    .set(CLAVE)
    .send({ estado: 'atendida' })

  assert.equal(res.status, 400)
  assert.equal(res.body.codigo, 'ID_INVALIDO')
})

after(() => {
  limpiar()
})
