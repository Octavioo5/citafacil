import { db } from './db.ts'

const SERVICIOS = [
  { slug: 'corte', nombre: 'Corte', duracion: 30, precio: 250, orden: 1 },
  { slug: 'peinado', nombre: 'Peinado', duracion: 45, precio: 300, orden: 2 },
  { slug: 'unas', nombre: 'Uñas', duracion: 60, precio: 350, orden: 3 },
  { slug: 'facial', nombre: 'Facial', duracion: 60, precio: 450, orden: 4 },
  { slug: 'tinte', nombre: 'Tinte', duracion: 90, precio: 900, orden: 5 },
]

const AJUSTES: Record<string, string> = {
  horario_apertura: '09:00',
  horario_cierre: '19:00',
  dias_cerrados: '0', // 0 = domingo
  anticipacion_min: '120',
  rejilla_min: '30',
}

/** Carga idempotente: no sobrescribe servicios ni ajustes que ya existan. */
export function sembrarDatosIniciales(): void {
  const insertarServicio = db.prepare(`
    INSERT INTO servicios (slug, nombre, duracion_min, precio, orden)
    VALUES (?, ?, ?, ?, ?)
    ON CONFLICT(slug) DO NOTHING
  `)

  for (const servicio of SERVICIOS) {
    insertarServicio.run(
      servicio.slug,
      servicio.nombre,
      servicio.duracion,
      servicio.precio,
      servicio.orden,
    )
  }

  const insertarAjuste = db.prepare(`
    INSERT INTO ajustes (clave, valor) VALUES (?, ?)
    ON CONFLICT(clave) DO NOTHING
  `)

  for (const [clave, valor] of Object.entries(AJUSTES)) {
    insertarAjuste.run(clave, valor)
  }

  console.log('Datos iniciales listos: 5 servicios y ajustes del salón.')
}

/**
 * En el plan gratuito de Render el disco se reinicia al redesplegar. Si la base
 * llega vacía, el servidor carga los datos iniciales para no arrancar sin
 * servicios. Si ya hay datos, no toca nada (las ediciones de la dueña se respetan).
 */
export function asegurarDatosIniciales(): void {
  const fila = db
    .prepare('SELECT COUNT(*) AS total FROM servicios')
    .get() as { total: number }

  if (fila.total === 0) sembrarDatosIniciales()
}
