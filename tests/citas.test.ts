import assert from 'node:assert/strict'
import test, { after } from 'node:test'
import request from 'supertest'

process.env.NODE_ENV = 'test'

const { app } = await import('../server/index.ts')
const { db } = await import('../server/db.ts')
const { getFechaLocalMazatlan, minutosAhoraLocal } = await import(
  '../server/disponibilidad.ts'
)

const s30 = db
  .prepare('SELECT id FROM servicios WHERE duracion_min = 30 AND activo = 1 LIMIT 1')
  .get() as { id: number }
const s60 = db
  .prepare('SELECT id FROM servicios WHERE duracion_min = 60 AND activo = 1 LIMIT 1')
  .get() as { id: number }
const s90 = db
  .prepare('SELECT id FROM servicios WHERE duracion_min = 90 AND activo = 1 LIMIT 1')
  .get() as { id: number }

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

// Fechas hábiles distintas dentro del plazo de reserva (offsets +10 en adelante)
function fechasHabiles(cantidad: number): string[] {
  const fechas: string[] = []
  for (let offset = 10; offset <= 28 && fechas.length < cantidad; offset++) {
    const f = fechaOffset(offset)
    if (diaSemana(f) !== 0) fechas.push(f)
  }
  return fechas
}

function proximoDomingo(): string {
  for (let offset = 3; offset <= 28; offset++) {
    const f = fechaOffset(offset)
    if (diaSemana(f) === 0) return f
  }
  throw new Error('No se encontró un domingo en el plazo de reserva')
}

const FECHAS = fechasHabiles(9)
const DOMINGO = proximoDomingo()

const citaValida = {
  cliente_nombre: 'Ana López',
  cliente_telefono: '6671234567',
  acepta_aviso: true,
}

function limpiar(fecha: string): void {
  db.prepare('DELETE FROM citas WHERE fecha = ?').run(fecha)
  db.prepare('DELETE FROM bloqueos WHERE fecha = ?').run(fecha)
}

function reservar(cuerpo: Record<string, unknown>) {
  return request(app).post('/api/citas').send({ ...citaValida, ...cuerpo })
}

// 1. Reserva válida
test('1) Reserva válida → 201, código único de 6 caracteres y hora ocupada', async () => {
  const fecha = FECHAS[0]
  limpiar(fecha)

  const res = await reservar({
    servicio_id: s30.id,
    fecha,
    hora: '10:00',
    notas: 'Primera visita',
  })

  assert.equal(res.status, 201)
  assert.match(res.body.codigo, /^[A-HJ-NP-Z2-9]{6}$/)
  assert.equal(res.body.estado, 'pendiente')
  assert.equal(res.body.fecha, fecha)
  assert.equal(res.body.hora, '10:00')
  assert.equal(res.body.duracion_min, 30)
  assert.equal(res.body.servicio.id, s30.id)

  const guardada = db
    .prepare('SELECT * FROM citas WHERE codigo = ?')
    .get(res.body.codigo) as Record<string, unknown> | undefined
  assert.ok(guardada)
  assert.match(String(guardada.creada_en), /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/)

  const disp = await request(app).get(
    `/api/disponibilidad?fecha=${fecha}&servicio_id=${s30.id}`,
  )
  assert.equal(disp.status, 200)
  assert.ok(!disp.body.horas.includes('10:00'))
})

// 2. Traslape por intervalo (no por hora exacta)
test('2) Traslape por intervalo → 409 HORARIO_OCUPADO con horas alternas', async () => {
  const fecha = FECHAS[1]
  limpiar(fecha)

  const primera = await reservar({ servicio_id: s30.id, fecha, hora: '10:00' })
  assert.equal(primera.status, 201)

  // 09:30 + 60 min = 10:30 → se encima con 10:00–10:30
  const res = await reservar({ servicio_id: s60.id, fecha, hora: '09:30' })

  assert.equal(res.status, 409)
  assert.equal(res.body.codigo, 'HORARIO_OCUPADO')
  assert.ok(Array.isArray(res.body.horas_alternas))
  assert.ok(res.body.horas_alternas.length > 0)
  assert.ok(res.body.horas_alternas.length <= 3)
  assert.ok(res.body.horas_alternas.every((h: string) => h > '09:30'))

  // 09:30 + 30 min termina justo en 10:00: contiguo, no traslape
  const contigua = await reservar({ servicio_id: s30.id, fecha, hora: '09:30' })
  assert.equal(contigua.status, 201)
})

// 3. Misma hora exacta
test('3) Misma hora exacta → 409 HORARIO_OCUPADO', async () => {
  const fecha = FECHAS[2]
  limpiar(fecha)

  assert.equal((await reservar({ servicio_id: s30.id, fecha, hora: '10:00' })).status, 201)

  const res = await reservar({ servicio_id: s30.id, fecha, hora: '10:00' })
  assert.equal(res.status, 409)
  assert.equal(res.body.codigo, 'HORARIO_OCUPADO')
})

// 4. Validaciones de datos
test('4) Nombre corto, teléfono incompleto y aviso no aceptado → 400 DATOS_INVALIDOS', async () => {
  const fecha = FECHAS[3]
  limpiar(fecha)

  const nombreCorto = await reservar({
    servicio_id: s30.id,
    fecha,
    hora: '10:00',
    cliente_nombre: 'A',
  })
  assert.equal(nombreCorto.status, 400)
  assert.equal(nombreCorto.body.codigo, 'DATOS_INVALIDOS')

  const telefonoCorto = await reservar({
    servicio_id: s30.id,
    fecha,
    hora: '10:00',
    cliente_telefono: '667123456',
  })
  assert.equal(telefonoCorto.status, 400)
  assert.equal(telefonoCorto.body.codigo, 'DATOS_INVALIDOS')

  const sinAviso = await reservar({
    servicio_id: s30.id,
    fecha,
    hora: '10:00',
    acepta_aviso: false,
  })
  assert.equal(sinAviso.status, 400)
  assert.equal(sinAviso.body.codigo, 'DATOS_INVALIDOS')

  // El teléfono con guiones y espacios se normaliza
  const conSeparadores = await reservar({
    servicio_id: s30.id,
    fecha,
    hora: '10:00',
    cliente_telefono: '667-123 45 67',
  })
  assert.equal(conSeparadores.status, 201)
  const guardada = db
    .prepare('SELECT cliente_telefono FROM citas WHERE codigo = ?')
    .get(conSeparadores.body.codigo) as { cliente_telefono: string }
  assert.equal(guardada.cliente_telefono, '6671234567')
})

// 5. Hora fuera de la rejilla
test('5) Hora fuera de la rejilla (10:15) → 400 HORARIO_INVALIDO', async () => {
  const fecha = FECHAS[4]
  limpiar(fecha)

  const res = await reservar({ servicio_id: s30.id, fecha, hora: '10:15' })
  assert.equal(res.status, 400)
  assert.equal(res.body.codigo, 'HORARIO_INVALIDO')
})

// 6. Domingo
test('6) Domingo → 400 DIA_CERRADO', async () => {
  limpiar(DOMINGO)

  const res = await reservar({ servicio_id: s30.id, fecha: DOMINGO, hora: '10:00' })
  assert.equal(res.status, 400)
  assert.equal(res.body.codigo, 'DIA_CERRADO')
})

// 7. Cita cancelada no bloquea
test('7) Una cita cancelada en esa hora no bloquea → 201', async () => {
  const fecha = FECHAS[5]
  limpiar(fecha)

  db.prepare(
    `INSERT INTO citas (codigo, servicio_id, fecha, hora, duracion_min,
       cliente_nombre, cliente_telefono, estado, creada_en)
     VALUES ('CANCLA', ?, ?, '10:00', 30, 'Otra clienta', '6670000000',
       'cancelada', '2026-01-01 09:00:00')`,
  ).run(s30.id, fecha)

  const res = await reservar({ servicio_id: s30.id, fecha, hora: '10:00' })
  assert.equal(res.status, 201)
})

// 8. No cabe antes del cierre
test('8) Servicio de 90 min a las 18:00 → 400 FUERA_DE_HORARIO', async () => {
  const fecha = FECHAS[6]
  limpiar(fecha)

  const res = await reservar({ servicio_id: s90.id, fecha, hora: '18:00' })
  assert.equal(res.status, 400)
  assert.equal(res.body.codigo, 'FUERA_DE_HORARIO')
})

// 9. Servicio inexistente
test('9) Servicio inexistente → 404 SERVICIO_NO_ENCONTRADO', async () => {
  const res = await reservar({ servicio_id: 999999, fecha: FECHAS[7], hora: '10:00' })
  assert.equal(res.status, 404)
  assert.equal(res.body.codigo, 'SERVICIO_NO_ENCONTRADO')
})

// 10. Fecha fuera del plazo
test('10) Fecha pasada → 400 FECHA_INVALIDA', async () => {
  const res = await reservar({ servicio_id: s30.id, fecha: fechaOffset(-1), hora: '10:00' })
  assert.equal(res.status, 400)
  assert.equal(res.body.codigo, 'FECHA_INVALIDA')
})

// 11. Regresión B-01: un servicio largo no deja entrar al corto en medio
test('11) B-01: cita de 90 min a las 10:00 → 30 min a las 11:00 da 409', async () => {
  const fecha = FECHAS[8]
  limpiar(fecha)

  const larga = await reservar({ servicio_id: s90.id, fecha, hora: '10:00' })
  assert.equal(larga.status, 201)

  const corta = await reservar({ servicio_id: s30.id, fecha, hora: '11:00' })
  assert.equal(corta.status, 409)
  assert.equal(corta.body.codigo, 'HORARIO_OCUPADO')
  assert.ok(Array.isArray(corta.body.horas_alternas))
})

// 12. Anticipación mínima (CP-11), solo si el reloj permite la prueba
test('12) Hoy con menos de 2 horas → 400 MUY_PRONTO', async (t) => {
  const hoy = getFechaLocalMazatlan()
  const ahora = minutosAhoraLocal()
  const propuesta = Math.ceil((ahora + 30) / 30) * 30

  if (
    diaSemana(hoy) === 0 ||
    propuesta < 540 ||
    propuesta + 30 > 1140 ||
    propuesta >= ahora + 120
  ) {
    t.skip('Fuera del horario que permite probar la anticipación de 2 h')
    return
  }

  const hora = `${String(Math.floor(propuesta / 60)).padStart(2, '0')}:${String(
    propuesta % 60,
  ).padStart(2, '0')}`

  const res = await reservar({ servicio_id: s30.id, fecha: hoy, hora })
  assert.equal(res.status, 400)
  assert.equal(res.body.codigo, 'MUY_PRONTO')
})

// 13. Cuerpo ilegible: es error de quien llama, no del servidor
test('13) JSON malformado → 400 DATOS_INVALIDOS (no 500)', async () => {
  const res = await request(app)
    .post('/api/citas')
    .set('Content-Type', 'application/json')
    .send('{"servicio_id":')

  assert.equal(res.status, 400)
  assert.equal(res.body.codigo, 'DATOS_INVALIDOS')
})

// 14. CP-05: una cita corta dentro de una larga
test('14) CP-05: 90 min a las 10:00 → 30 min a las 10:30 da 409 por cita contenida', async () => {
  const fecha = FECHAS[0]
  limpiar(fecha)

  const larga = await reservar({ servicio_id: s90.id, fecha, hora: '10:00' })
  assert.equal(larga.status, 201)

  const dentro = await reservar({ servicio_id: s30.id, fecha, hora: '10:30' })
  assert.equal(dentro.status, 409)
  assert.equal(dentro.body.codigo, 'HORARIO_OCUPADO')
})

// 15. CP-12: una hora bloqueada no se puede reservar
test('15) CP-12: bloqueo 14:00-15:00 → reservar 14:30 da 409', async () => {
  const fecha = FECHAS[2]
  limpiar(fecha)

  db.prepare(
    `INSERT INTO bloqueos (fecha, hora_inicio, hora_fin, motivo)
     VALUES (?, '14:00', '15:00', 'Comida')`,
  ).run(fecha)

  const res = await reservar({ servicio_id: s30.id, fecha, hora: '14:30' })
  assert.equal(res.status, 409)
  assert.equal(res.body.codigo, 'HORARIO_OCUPADO')
  assert.ok(res.body.horas_alternas.includes('15:00'))
})

after(() => {
  for (const fecha of [...FECHAS, DOMINGO]) limpiar(fecha)
})
