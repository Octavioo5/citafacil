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

/** Una fecha futura que no caiga en domingo (ese día el salón está cerrado). */
function fechaHabil(offset: number): string {
  let n = offset
  while (true) {
    const fecha = fechaOffset(n)
    const [y, m, d] = fecha.split('-').map(Number)
    if (new Date(Date.UTC(y, m - 1, d)).getUTCDay() !== 0) return fecha
    n++
  }
}

const FECHA = fechaHabil(12)

function limpiar(fecha = FECHA): void {
  db.prepare('DELETE FROM citas WHERE fecha = ?').run(fecha)
  db.prepare('DELETE FROM bloqueos WHERE fecha = ?').run(fecha)
}

function insertarCita(codigo: string, hora: string, nombre = 'Clienta'): void {
  db.prepare(
    `INSERT INTO citas (codigo, servicio_id, fecha, hora, duracion_min,
       cliente_nombre, cliente_telefono, notas, estado, creada_en)
     VALUES (?, ?, ?, ?, 30, ?, '6671234567', NULL, 'pendiente', '2026-12-01 09:00:00')`,
  ).run(codigo, corte.id, FECHA, hora, nombre)
}

async function horasLibres(): Promise<string[]> {
  const res = await request(app).get(
    `/api/disponibilidad?fecha=${FECHA}&servicio_id=${corte.id}`,
  )
  assert.equal(res.status, 200)
  return res.body.horas
}

function bloqueo(extra: Record<string, unknown> = {}) {
  return {
    fecha: FECHA,
    hora_inicio: '14:00',
    hora_fin: '15:00',
    motivo: 'Comida',
    ...extra,
  }
}

test('1) Sin X-Admin-Token → 401', async () => {
  const res = await request(app).post('/api/admin/bloqueos').send(bloqueo())

  assert.equal(res.status, 401)
  assert.equal(res.body.codigo, 'NO_AUTORIZADO')
})

test('2) Fecha imposible → 400 FECHA_INVALIDA', async () => {
  const res = await request(app)
    .post('/api/admin/bloqueos')
    .set(CLAVE)
    .send(bloqueo({ fecha: '2026-13-45' }))

  assert.equal(res.status, 400)
  assert.equal(res.body.codigo, 'FECHA_INVALIDA')
})

test('3) Fecha pasada → 400 FECHA_PASADA', async () => {
  const res = await request(app)
    .post('/api/admin/bloqueos')
    .set(CLAVE)
    .send(bloqueo({ fecha: fechaOffset(-1) }))

  assert.equal(res.status, 400)
  assert.equal(res.body.codigo, 'FECHA_PASADA')
})

test('4) Hora fuera de la rejilla de 30 min → 400 HORA_INVALIDA', async () => {
  const res = await request(app)
    .post('/api/admin/bloqueos')
    .set(CLAVE)
    .send(bloqueo({ hora_inicio: '14:15' }))

  assert.equal(res.status, 400)
  assert.equal(res.body.codigo, 'HORA_INVALIDA')
})

test('5) Rango invertido → 400 RANGO_INVALIDO', async () => {
  const res = await request(app)
    .post('/api/admin/bloqueos')
    .set(CLAVE)
    .send(bloqueo({ hora_inicio: '15:00', hora_fin: '14:00' }))

  assert.equal(res.status, 400)
  assert.equal(res.body.codigo, 'RANGO_INVALIDO')
})

test('6) Fuera del horario del salón → 400 FUERA_DE_HORARIO', async () => {
  const res = await request(app)
    .post('/api/admin/bloqueos')
    .set(CLAVE)
    .send(bloqueo({ hora_inicio: '08:00', hora_fin: '09:00' }))

  assert.equal(res.status, 400)
  assert.equal(res.body.codigo, 'FUERA_DE_HORARIO')
})

test('7) Bloqueo válido: la hora desaparece de la disponibilidad', async () => {
  limpiar()

  const res = await request(app).post('/api/admin/bloqueos').set(CLAVE).send(bloqueo())

  assert.equal(res.status, 201)
  assert.equal(res.body.fecha, FECHA)
  assert.equal(res.body.hora_inicio, '14:00')
  assert.equal(res.body.hora_fin, '15:00')
  assert.equal(res.body.motivo, 'Comida')
  assert.ok(Number.isInteger(res.body.id))

  const horas = await horasLibres()
  assert.ok(!horas.includes('14:00'))
  assert.ok(!horas.includes('14:30'))
  assert.ok(horas.includes('13:30'), 'la cita contigua antes del bloqueo sigue libre')
  assert.ok(horas.includes('15:00'), 'la hora en que termina el bloqueo queda libre')
})

test('8) Día completo bloqueado: la disponibilidad se cierra con el motivo', async () => {
  limpiar()

  const res = await request(app)
    .post('/api/admin/bloqueos')
    .set(CLAVE)
    .send(bloqueo({ hora_inicio: '09:00', hora_fin: '19:00', motivo: 'Capacitación' }))

  assert.equal(res.status, 201)

  const disp = await request(app).get(
    `/api/disponibilidad?fecha=${FECHA}&servicio_id=${corte.id}`,
  )
  assert.equal(disp.status, 200)
  assert.equal(disp.body.cerrado, true)
  assert.equal(disp.body.motivo, 'Capacitación')
  assert.deepEqual(disp.body.horas, [])
})

test('9) Bloqueo encimado con otro bloqueo → 409 BLOQUEO_TRASLAPADO', async () => {
  limpiar()

  const primero = await request(app).post('/api/admin/bloqueos').set(CLAVE).send(bloqueo())
  assert.equal(primero.status, 201)

  const encima = await request(app)
    .post('/api/admin/bloqueos')
    .set(CLAVE)
    .send(bloqueo({ hora_inicio: '14:30', hora_fin: '15:30' }))

  assert.equal(encima.status, 409)
  assert.equal(encima.body.codigo, 'BLOQUEO_TRASLAPADO')
})

test('10) Bloqueo que pisa una cita activa → 409 HORARIO_CON_CITAS', async () => {
  limpiar()
  insertarCita('B10', '16:00', 'Ana Ruiz')

  const res = await request(app)
    .post('/api/admin/bloqueos')
    .set(CLAVE)
    .send(bloqueo({ hora_inicio: '15:30', hora_fin: '17:00' }))

  assert.equal(res.status, 409)
  assert.equal(res.body.codigo, 'HORARIO_CON_CITAS')
  assert.deepEqual(res.body.citas, [{ hora: '16:00', cliente_nombre: 'Ana Ruiz' }])
  assert.equal(
    (db.prepare('SELECT COUNT(*) AS n FROM bloqueos WHERE fecha = ?').get(FECHA) as { n: number })
      .n,
    0,
    'no se guarda nada a medias',
  )
})

test('11) La agenda del panel trae los bloqueos con su motivo', async () => {
  limpiar()

  const creado = await request(app)
    .post('/api/admin/bloqueos')
    .set(CLAVE)
    .send(bloqueo({ motivo: 'Cambio de esmalte' }))

  assert.equal(creado.status, 201)

  const agenda = await request(app).get(`/api/admin/citas?fecha=${FECHA}`).set(CLAVE)

  assert.equal(agenda.status, 200)
  assert.equal(agenda.body.bloqueos.length, 1)
  assert.deepEqual(agenda.body.bloqueos[0], {
    id: creado.body.id,
    hora_inicio: '14:00',
    hora_fin: '15:00',
    motivo: 'Cambio de esmalte',
  })
})

test('12) Borrar el bloqueo devuelve la hora; borrar dos veces da 404', async () => {
  limpiar()

  const creado = await request(app).post('/api/admin/bloqueos').set(CLAVE).send(bloqueo())
  assert.equal(creado.status, 201)
  assert.ok(!(await horasLibres()).includes('14:00'))

  const borrado = await request(app)
    .delete(`/api/admin/bloqueos/${creado.body.id}`)
    .set(CLAVE)

  assert.equal(borrado.status, 200)
  assert.equal(borrado.body.borrado, true)
  assert.ok((await horasLibres()).includes('14:00'))

  const otraVez = await request(app)
    .delete(`/api/admin/bloqueos/${creado.body.id}`)
    .set(CLAVE)

  assert.equal(otraVez.status, 404)
  assert.equal(otraVez.body.codigo, 'BLOQUEO_NO_ENCONTRADO')
})

test('13) Borrar sin clave → 401', async () => {
  const res = await request(app).delete('/api/admin/bloqueos/1')

  assert.equal(res.status, 401)
  assert.equal(res.body.codigo, 'NO_AUTORIZADO')
})

after(() => {
  limpiar()
})
