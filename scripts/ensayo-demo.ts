// Ensayo técnico de la demo (CF-17). Mide cada paso del guion contra la API real.
// Uso: con `npm start` levantado, definir ADMIN_TOKEN y correr
//   npx tsx scripts/ensayo-demo.ts
// Al terminar borra lo que creó, así que se puede repetir antes de cada ensayo.

const base = 'http://localhost:3001'
const token = process.env.ADMIN_TOKEN

interface Paso {
  nombre: string
  ms: number
  detalle: string
}

const pasos: Paso[] = []

async function medir(
  nombre: string,
  fn: () => Promise<{ detalle: string }>,
): Promise<void> {
  const t0 = performance.now()
  const { detalle } = await fn()
  pasos.push({ nombre, ms: Math.round(performance.now() - t0), detalle })
}

function fechaHabil(dias: number): string {
  const hoy = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Mazatlan',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date())
  const [y, m, d] = hoy.split('-').map(Number)
  let offset = dias
  for (;;) {
    const fecha = new Date(Date.UTC(y, m - 1, d + offset))
    if (fecha.getUTCDay() !== 0) {
      return fecha.toISOString().slice(0, 10)
    }
    offset++
  }
}

const fecha = fechaHabil(3)
let servicioId = 0
let horaElegida = ''
let citaCreada: { id: number; codigo: string } | null = null

await medir('1. Catálogo de servicios', async () => {
  const res = await fetch(`${base}/api/servicios`)
  const datos = (await res.json()) as Array<{ id: number; nombre: string }>
  servicioId = datos[0]!.id
  return { detalle: `${res.status} · ${datos.length} servicios` }
})

await medir('2. Horas disponibles', async () => {
  const res = await fetch(`${base}/api/disponibilidad?fecha=${fecha}&servicio_id=${servicioId}`)
  const datos = (await res.json()) as { horas: string[] }
  horaElegida = datos.horas[0]!
  return { detalle: `${res.status} · ${datos.horas.length} horas · primera ${horaElegida}` }
})

await medir('3. Reservar (cita real del guion)', async () => {
  const res = await fetch(`${base}/api/citas`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      servicio_id: servicioId,
      fecha,
      hora: horaElegida,
      cliente_nombre: 'Ensayo Demo',
      cliente_telefono: '6671234567',
      acepta_aviso: true,
    }),
  })
  const datos = (await res.json()) as { id: number; codigo: string }
  citaCreada = datos
  return { detalle: `${res.status} · ${horaElegida} · código ${datos.codigo}` }
})

await medir('4. Misma hora otra vez (traslape)', async () => {
  const res = await fetch(`${base}/api/citas`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      servicio_id: servicioId,
      fecha,
      hora: horaElegida,
      cliente_nombre: 'Ensayo Dos',
      cliente_telefono: '6671234568',
      acepta_aviso: true,
    }),
  })
  const datos = (await res.json()) as { codigo: string; horas_alternas?: string[] }
  return {
    detalle: `${res.status} ${datos.codigo} · ${datos.horas_alternas?.length ?? 0} alternas`,
  }
})

await medir('5. Consultar por código', async () => {
  const res = await fetch(`${base}/api/citas/${citaCreada!.codigo}`)
  const datos = (await res.json()) as { estado: string }
  return { detalle: `${res.status} · ${datos.estado}` }
})

await medir('6. Panel: agenda del día', async () => {
  const res = await fetch(`${base}/api/admin/citas?fecha=${fecha}`, {
    headers: { 'X-Admin-Token': token! },
  })
  const datos = (await res.json()) as {
    citas: Array<{ id: number; codigo: string }>
    resumen: { total: number; ingreso_estimado: number }
  }
  // El id lo da la agenda: POST /api/citas devuelve el código, no el id.
  citaCreada!.id = datos.citas.find((c) => c.codigo === citaCreada!.codigo)!.id
  return { detalle: `${res.status} · ${datos.citas.length} citas · $${datos.resumen.ingreso_estimado}` }
})

await medir('7. Panel sin clave', async () => {
  const res = await fetch(`${base}/api/admin/citas?fecha=${fecha}`)
  return { detalle: `${res.status} (debe ser 401)` }
})

await medir('8. Marcar atendida', async () => {
  const res = await fetch(`${base}/api/admin/citas/${citaCreada!.id}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', 'X-Admin-Token': token! },
    body: JSON.stringify({ estado: 'atendida' }),
  })
  const datos = (await res.json()) as { estado: string }
  return { detalle: `${res.status} · ${datos.estado}` }
})

await medir('9. Bloquear 14:00–15:00', async () => {
  const res = await fetch(`${base}/api/admin/bloqueos`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-Admin-Token': token! },
    body: JSON.stringify({ fecha, hora_inicio: '14:00', hora_fin: '15:00', motivo: 'Comida' }),
  })
  const datos = (await res.json()) as { id: number }
  ;(globalThis as { bloqueoDemo?: number }).bloqueoDemo = datos.id
  return { detalle: `${res.status} · bloqueo ${datos.id}` }
})

await medir('10. La hora bloqueada ya no se ofrece', async () => {
  const res = await fetch(`${base}/api/disponibilidad?fecha=${fecha}&servicio_id=${servicioId}`)
  const datos = (await res.json()) as { horas: string[] }
  return {
    detalle: `${res.status} · 14:30 ${datos.horas.includes('14:30') ? 'SIGUE' : 'fuera'}`,
  }
})

await medir('11. Reporte del día', async () => {
  const res = await fetch(`${base}/api/admin/reporte?fecha=${fecha}`, {
    headers: { 'X-Admin-Token': token! },
  })
  const datos = (await res.json()) as {
    total: number
    atendidas: number
    ingreso_cobrado: number
  }
  return {
    detalle: `${res.status} · ${datos.total} citas · ${datos.atendidas} atendidas · $${datos.ingreso_cobrado}`,
  }
})

// Limpieza del ensayo: se borra todo lo que creó este script, para no dejar
// rastro en la base que luego se use para demostrar.
const { db } = await import('../server/db.ts')
db.prepare("DELETE FROM citas WHERE cliente_nombre LIKE 'Ensayo %'").run()
db.prepare("DELETE FROM bloqueos WHERE motivo = 'Comida'").run()

console.log('\nPaso                                  ms   detalle')
console.log('------------------------------------  ----  ------------------------------')
for (const paso of pasos) {
  console.log(`${paso.nombre.padEnd(36)}  ${String(paso.ms).padStart(4)}  ${paso.detalle}`)
}
const total = pasos.reduce((suma, paso) => suma + paso.ms, 0)
console.log(`\nTotal de la parte técnica: ${total} ms`)
