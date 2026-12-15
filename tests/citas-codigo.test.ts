import assert from 'node:assert/strict'
import test, { after } from 'node:test'
import request from 'supertest'

process.env.NODE_ENV = 'test'

const { app } = await import('../server/index.ts')
const { db } = await import('../server/db.ts')

const s30 = db
  .prepare('SELECT id FROM servicios WHERE duracion_min = 30 AND activo = 1 LIMIT 1')
  .get() as { id: number }

const citaValida = {
  cliente_nombre: 'Ana López',
  cliente_telefono: '6671234567',
  acepta_aviso: true,
}

function fechaOffset(diasOffset: number): string {
  const hoy = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Mazatlan',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date())
  const [y, m, d] = hoy.split('-').map(Number)
  const fecha = new Date(Date.UTC(y, m - 1, d + diasOffset))
  const rY = fecha.getUTCFullYear()
  const rM = String(fecha.getUTCMonth() + 1).padStart(2, '0')
  const rD = String(fecha.getUTCDate()).padStart(2, '0')
  return `${rY}-${rM}-${rD}`
}

function diaSemana(fecha: string): number {
  const [y, m, d] = fecha.split('-').map(Number)
  return new Date(Date.UTC(y, m - 1, d)).getUTCDay()
}

function fechasHabiles(cantidad: number): string[] {
  const fechas: string[] = []
  for (let offset = 10; offset <= 28 && fechas.length < cantidad; offset++) {
    const f = fechaOffset(offset)
    if (diaSemana(f) !== 0) fechas.push(f)
  }
  return fechas
}

const FECHAS = fechasHabiles(7)

function limpiar(fecha: string): void {
  db.prepare('DELETE FROM citas WHERE fecha = ?').run(fecha)
  db.prepare('DELETE FROM bloqueos WHERE fecha = ?').run(fecha)
}

async function reservar(fecha: string, hora = '10:00'): Promise<string> {
  const res = await request(app)
    .post('/api/citas')
    .send({ ...citaValida, servicio_id: s30.id, fecha, hora })
  assert.equal(res.status, 201, `no se pudo reservar: ${JSON.stringify(res.body)}`)
  return res.body.codigo as string
}

test('1) GET /api/citas/:codigo devuelve servicio, fecha, hora y estado', async () => {
  const fecha = FECHAS[0]
  limpiar(fecha)
  const codigo = await reservar(fecha)

  const res = await request(app).get(`/api/citas/${codigo}`)
  assert.equal(res.status, 200)
  assert.equal(res.body.codigo, codigo)
  assert.equal(res.body.fecha, fecha)
  assert.equal(res.body.hora, '10:00')
  assert.equal(res.body.estado, 'pendiente')
  assert.equal(res.body.duracion_min, 30)
  assert.equal(res.body.servicio.id, s30.id)
  assert.equal(res.body.cliente_nombre, 'Ana López')
})

test('2) Código inexistente → 404 sin revelar datos de otras citas', async () => {
  const res = await request(app).get('/api/citas/ZZZZZZ')
  assert.equal(res.status, 404)
  assert.equal(res.body.codigo, 'CITA_NO_ENCONTRADA')
  assert.equal(res.body.cliente_nombre, undefined)
  assert.equal(res.body.fecha, undefined)

  const cancelar = await request(app).post('/api/citas/ZZZZZZ/cancelar')
  assert.equal(cancelar.status, 404)
  assert.equal(cancelar.body.codigo, 'CITA_NO_ENCONTRADA')
})

test('3) Código con formato inválido → 400 CODIGO_INVALIDO', async () => {
  for (const malo of ['abc', '123456']) {
    const res = await request(app).get(`/api/citas/${malo}`)
    assert.equal(res.status, 400, `debería rechazar "${malo}"`)
    assert.equal(res.body.codigo, 'CODIGO_INVALIDO')
  }
})

test('4) El código se normaliza: minúsculas y espacios', async () => {
  const fecha = FECHAS[1]
  limpiar(fecha)
  const codigo = await reservar(fecha, '11:00')

  const res = await request(app).get(
    `/api/citas/${encodeURIComponent(` ${codigo.toLowerCase()} `)}`,
  )
  assert.equal(res.status, 200)
  assert.equal(res.body.codigo, codigo)
})

test('5) Cancelar → estado cancelada y libera el horario', async () => {
  const fecha = FECHAS[2]
  limpiar(fecha)
  const codigo = await reservar(fecha, '12:00')

  const antes = await request(app).get(
    `/api/disponibilidad?fecha=${fecha}&servicio_id=${s30.id}`,
  )
  assert.ok(!antes.body.horas.includes('12:00'))

  const res = await request(app).post(`/api/citas/${codigo}/cancelar`)
  assert.equal(res.status, 200)
  assert.equal(res.body.estado, 'cancelada')

  const despues = await request(app).get(
    `/api/disponibilidad?fecha=${fecha}&servicio_id=${s30.id}`,
  )
  assert.ok(despues.body.horas.includes('12:00'))
})

test('6) Cancelar dos veces → 409 NO_SE_PUEDE_CANCELAR', async () => {
  const fecha = FECHAS[3]
  limpiar(fecha)
  const codigo = await reservar(fecha, '13:00')

  assert.equal((await request(app).post(`/api/citas/${codigo}/cancelar`)).status, 200)

  const res = await request(app).post(`/api/citas/${codigo}/cancelar`)
  assert.equal(res.status, 409)
  assert.equal(res.body.codigo, 'NO_SE_PUEDE_CANCELAR')
  assert.equal(res.body.estado, 'cancelada')
  assert.match(res.body.error, /ya está cancelada/i)
})

test('7) Cancelar una cita atendida → 409 sin cambiar el estado', async () => {
  const fecha = FECHAS[4]
  limpiar(fecha)

  db.prepare(
    `INSERT INTO citas (codigo, servicio_id, fecha, hora, duracion_min,
       cliente_nombre, cliente_telefono, estado, creada_en)
     VALUES ('ATENDX', ?, ?, '16:00', 30, 'Clienta previa', '6670000000',
       'atendida', '2026-01-01 09:00:00')`,
  ).run(s30.id, fecha)

  const res = await request(app).post('/api/citas/ATENDX/cancelar')
  assert.equal(res.status, 409)
  assert.equal(res.body.codigo, 'NO_SE_PUEDE_CANCELAR')
  assert.equal(res.body.estado, 'atendida')

  const fila = db.prepare("SELECT estado FROM citas WHERE codigo = 'ATENDX'").get() as {
    estado: string
  }
  assert.equal(fila.estado, 'atendida')
})

after(() => {
  for (const fecha of FECHAS) limpiar(fecha)
})
