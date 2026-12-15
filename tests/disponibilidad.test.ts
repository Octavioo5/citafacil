import assert from 'node:assert/strict'
import test from 'node:test'
import request from 'supertest'

process.env.NODE_ENV = 'test'

const { app } = await import('../server/index.ts')
const { db } = await import('../server/db.ts')
const { cumpleAnticipacion } = await import('../server/disponibilidad.ts')

function getFechaOffset(diasOffset: number): string {
  const ahora = new Date()
  const fechaMazatlan = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Mazatlan',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(ahora)
  const [y, m, d] = fechaMazatlan.split('-').map(Number)
  const dateUtc = new Date(Date.UTC(y, m - 1, d + diasOffset))
  const resY = dateUtc.getUTCFullYear()
  const resM = String(dateUtc.getUTCMonth() + 1).padStart(2, '0')
  const resD = String(dateUtc.getUTCDate()).padStart(2, '0')
  return `${resY}-${resM}-${resD}`
}

function getProximoDomingo(): string {
  for (let i = 1; i <= 30; i++) {
    const f = getFechaOffset(i)
    const [y, m, d] = f.split('-').map(Number)
    if (new Date(Date.UTC(y, m - 1, d)).getUTCDay() === 0) {
      return f
    }
  }
  throw new Error('No se encontró domingo en los próximos 30 días')
}

function getDiasHabiles(cantidad: number): string[] {
  const fechas: string[] = []
  let offset = 1
  while (fechas.length < cantidad && offset <= 30) {
    const f = getFechaOffset(offset)
    const [y, m, d] = f.split('-').map(Number)
    if (new Date(Date.UTC(y, m - 1, d)).getUTCDay() !== 0) {
      fechas.push(f)
    }
    offset++
  }
  return fechas
}

function limpiarFecha(fecha: string) {
  db.prepare('DELETE FROM citas WHERE fecha = ?').run(fecha)
  db.prepare('DELETE FROM bloqueos WHERE fecha = ?').run(fecha)
}

const servicio30Row = db
  .prepare('SELECT id FROM servicios WHERE duracion_min = 30 AND activo = 1 LIMIT 1')
  .get() as { id: number } | undefined

const servicio90Row = db
  .prepare('SELECT id FROM servicios WHERE duracion_min = 90 AND activo = 1 LIMIT 1')
  .get() as { id: number } | undefined

const s30Id = servicio30Row ? servicio30Row.id : 1
const s90Id = servicio90Row ? servicio90Row.id : 5

const habiles = getDiasHabiles(7)
const fechaDom = getProximoDomingo()
const fechaB = habiles[0]
const fechaC = habiles[1]
const fechaD = habiles[2]
const fechaE = habiles[3]
const fechaF = habiles[4]
const fechaG = habiles[5]

test('a) Un domingo dentro de los próximos 30 días → cerrado true y horas vacías', async () => {
  limpiarFecha(fechaDom)
  try {
    const res = await request(app).get(`/api/disponibilidad?fecha=${fechaDom}&servicio_id=${s30Id}`)
    assert.equal(res.status, 200)
    assert.equal(res.body.cerrado, true)
    assert.equal(res.body.motivo, 'Domingo cerrado')
    assert.deepEqual(res.body.horas, [])
  } finally {
    limpiarFecha(fechaDom)
  }
})

test('b) Un día hábil libre, servicio de 30 min → incluye 09:00 y 18:30', async () => {
  limpiarFecha(fechaB)
  try {
    const res = await request(app).get(`/api/disponibilidad?fecha=${fechaB}&servicio_id=${s30Id}`)
    assert.equal(res.status, 200)
    assert.equal(res.body.cerrado, false)
    assert.equal(res.body.motivo, null)
    assert.ok(res.body.horas.includes('09:00'))
    assert.ok(res.body.horas.includes('18:30'))
  } finally {
    limpiarFecha(fechaB)
  }
})

test('c) Un día hábil libre, servicio de 90 min → incluye 09:00 y 17:30, y NO incluye 18:00', async () => {
  limpiarFecha(fechaC)
  try {
    const res = await request(app).get(`/api/disponibilidad?fecha=${fechaC}&servicio_id=${s90Id}`)
    assert.equal(res.status, 200)
    assert.equal(res.body.cerrado, false)
    assert.ok(res.body.horas.includes('09:00'))
    assert.ok(res.body.horas.includes('17:30'))
    assert.ok(!res.body.horas.includes('18:00'))
  } finally {
    limpiarFecha(fechaC)
  }
})

test('d) Cita activa 10:00–10:30 (servicio 30 min) → NO incluye 10:00; sí incluye 09:30 y 10:30', async () => {
  limpiarFecha(fechaD)
  try {
    db.prepare(
      `INSERT INTO citas (codigo, servicio_id, fecha, hora, duracion_min, cliente_nombre, cliente_telefono, estado, creada_en)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, datetime('now'))`,
    ).run('TEST-D', s30Id, fechaD, '10:00', 30, 'Cliente Test', '5551234567', 'pendiente')

    const res = await request(app).get(`/api/disponibilidad?fecha=${fechaD}&servicio_id=${s30Id}`)
    assert.equal(res.status, 200)
    assert.equal(res.body.cerrado, false)
    assert.ok(!res.body.horas.includes('10:00'))
    assert.ok(res.body.horas.includes('09:30'))
    assert.ok(res.body.horas.includes('10:30'))
  } finally {
    limpiarFecha(fechaD)
  }
})

test('e) Esa misma cita en estado cancelada → sí incluye 10:00', async () => {
  limpiarFecha(fechaE)
  try {
    db.prepare(
      `INSERT INTO citas (codigo, servicio_id, fecha, hora, duracion_min, cliente_nombre, cliente_telefono, estado, creada_en)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, datetime('now'))`,
    ).run('TEST-E', s30Id, fechaE, '10:00', 30, 'Cliente Test', '5551234567', 'cancelada')

    const res = await request(app).get(`/api/disponibilidad?fecha=${fechaE}&servicio_id=${s30Id}`)
    assert.equal(res.status, 200)
    assert.equal(res.body.cerrado, false)
    assert.ok(res.body.horas.includes('10:00'))
  } finally {
    limpiarFecha(fechaE)
  }
})

test('f) Bloqueo 12:00–13:00 (servicio 30 min) → NO incluye 12:00 ni 12:30; sí incluye 13:00', async () => {
  limpiarFecha(fechaF)
  try {
    db.prepare(
      `INSERT INTO bloqueos (fecha, hora_inicio, hora_fin, motivo)
       VALUES (?, ?, ?, ?)`,
    ).run(fechaF, '12:00', '13:00', 'Almuerzo')

    const res = await request(app).get(`/api/disponibilidad?fecha=${fechaF}&servicio_id=${s30Id}`)
    assert.equal(res.status, 200)
    assert.equal(res.body.cerrado, false)
    assert.ok(!res.body.horas.includes('12:00'))
    assert.ok(!res.body.horas.includes('12:30'))
    assert.ok(res.body.horas.includes('13:00'))
  } finally {
    limpiarFecha(fechaF)
  }
})

test('g) Bloqueo de día completo 09:00–19:00 → cerrado true', async () => {
  limpiarFecha(fechaG)
  try {
    db.prepare(
      `INSERT INTO bloqueos (fecha, hora_inicio, hora_fin, motivo)
       VALUES (?, ?, ?, ?)`,
    ).run(fechaG, '09:00', '19:00', 'Mantenimiento')

    const res = await request(app).get(`/api/disponibilidad?fecha=${fechaG}&servicio_id=${s30Id}`)
    assert.equal(res.status, 200)
    assert.equal(res.body.cerrado, true)
    assert.equal(res.body.motivo, 'Mantenimiento')
    assert.deepEqual(res.body.horas, [])
  } finally {
    limpiarFecha(fechaG)
  }
})

test('h) Hoy: todas las horas devueltas son >= ahora + 2 horas', async (t) => {
  const hoyStr = getFechaOffset(0)
  const [y, m, d] = hoyStr.split('-').map(Number)
  const isSunday = new Date(Date.UTC(y, m - 1, d)).getUTCDay() === 0

  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'America/Mazatlan',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(new Date())

  let curH = 0
  let curM = 0
  for (const p of parts) {
    if (p.type === 'hour') curH = Number(p.value)
    if (p.type === 'minute') curM = Number(p.value)
  }

  if (isSunday || curH >= 17) {
    t.skip('Hoy es domingo o ya pasan las 17:00')
    return
  }

  limpiarFecha(hoyStr)
  try {
    const res = await request(app).get(`/api/disponibilidad?fecha=${hoyStr}&servicio_id=${s30Id}`)
    assert.equal(res.status, 200)

    const minPermitido = curH * 60 + curM + 120
    for (const horaStr of res.body.horas) {
      const [h, m] = horaStr.split(':').map(Number)
      const horaMin = h * 60 + m
      assert.ok(horaMin >= minPermitido, `Hora ${horaStr} (${horaMin}m) es menor que minPermitido (${minPermitido}m)`)
    }
  } finally {
    limpiarFecha(hoyStr)
  }
})

test('i) Servicio inexistente → 404. Fecha con formato incorrecto → 400', async () => {
  const res404 = await request(app).get(`/api/disponibilidad?fecha=${fechaB}&servicio_id=99999`)
  assert.equal(res404.status, 404)
  assert.equal(res404.body.codigo, 'SERVICIO_NO_ENCONTRADO')

  const res400 = await request(app).get(`/api/disponibilidad?fecha=2026-13-45&servicio_id=${s30Id}`)
  assert.equal(res400.status, 400)
  assert.equal(res400.body.codigo, 'DATOS_INVALIDOS')
})

test('j) Fecha pasada y fecha a más de 30 días → cerrado true con motivo "Fuera del plazo de reserva"', async () => {
  const fechaPasada = getFechaOffset(-1)
  const fechaFutura = getFechaOffset(31)

  const resPasada = await request(app).get(`/api/disponibilidad?fecha=${fechaPasada}&servicio_id=${s30Id}`)
  assert.equal(resPasada.status, 200)
  assert.equal(resPasada.body.cerrado, true)
  assert.equal(resPasada.body.motivo, 'Fuera del plazo de reserva')
  assert.deepEqual(resPasada.body.horas, [])

  const resFutura = await request(app).get(`/api/disponibilidad?fecha=${fechaFutura}&servicio_id=${s30Id}`)
  assert.equal(resFutura.status, 200)
  assert.equal(resFutura.body.cerrado, true)
  assert.equal(resFutura.body.motivo, 'Fuera del plazo de reserva')
  assert.deepEqual(resFutura.body.horas, [])
})

test('k) Servicio inactivo → 404 SERVICIO_NO_ENCONTRADO', async () => {
  const slugInactivo = 'test-inactivo-slug'
  db.prepare('DELETE FROM servicios WHERE slug = ?').run(slugInactivo)
  const insertInfo = db.prepare(
    `INSERT INTO servicios (slug, nombre, duracion_min, precio, activo, orden)
     VALUES (?, ?, ?, ?, 0, 0)`,
  ).run(slugInactivo, 'Inactivo Test', 30, 100)
  const idInactivo = Number(insertInfo.lastInsertRowid)

  try {
    const res = await request(app).get(`/api/disponibilidad?fecha=${fechaB}&servicio_id=${idInactivo}`)
    assert.equal(res.status, 404)
    assert.equal(res.body.codigo, 'SERVICIO_NO_ENCONTRADO')
  } finally {
    db.prepare('DELETE FROM servicios WHERE id = ?').run(idInactivo)
  }
})

// CP-11: la regla de las 2 horas, con valores fijos (sin depender del reloj)
test('l) CP-11: hoy exige 2 horas; otro día no; justo 2 h sí pasa', () => {
  // 10:00 de hoy cuando son las 09:00 → faltan 60 min → no cumple
  assert.equal(cumpleAnticipacion('2026-12-14', 600, '2026-12-14', 540), false)
  // 11:00 de hoy cuando son las 09:00 → justo 2 h → sí cumple
  assert.equal(cumpleAnticipacion('2026-12-14', 660, '2026-12-14', 540), true)
  // Cualquier hora de otro día no depende de la hora actual
  assert.equal(cumpleAnticipacion('2026-12-15', 540, '2026-12-14', 900), true)
})
