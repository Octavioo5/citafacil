import { db } from './db.ts'

const servicios = [
  { slug: 'corte', nombre: 'Corte', duracion: 30, precio: 250, orden: 1 },
  { slug: 'peinado', nombre: 'Peinado', duracion: 45, precio: 300, orden: 2 },
  { slug: 'unas', nombre: 'Uñas', duracion: 60, precio: 350, orden: 3 },
  { slug: 'facial', nombre: 'Facial', duracion: 60, precio: 450, orden: 4 },
  { slug: 'tinte', nombre: 'Tinte', duracion: 90, precio: 900, orden: 5 },
]

const insertarServicio = db.prepare(`
  INSERT INTO servicios (slug, nombre, duracion_min, precio, orden)
  VALUES (?, ?, ?, ?, ?)
  ON CONFLICT(slug) DO NOTHING
`)

for (const s of servicios) {
  insertarServicio.run(s.slug, s.nombre, s.duracion, s.precio, s.orden)
}

const ajustes: Record<string, string> = {
  horario_apertura: '09:00',
  horario_cierre: '19:00',
  dias_cerrados: '0', // 0 = domingo
  anticipacion_min: '120',
  rejilla_min: '30',
}

const insertarAjuste = db.prepare(`
  INSERT INTO ajustes (clave, valor) VALUES (?, ?)
  ON CONFLICT(clave) DO NOTHING
`)

for (const [clave, valor] of Object.entries(ajustes)) {
  insertarAjuste.run(clave, valor)
}

console.log('Datos iniciales listos: 5 servicios y ajustes del salón.')
