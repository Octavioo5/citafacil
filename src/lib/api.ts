export interface Servicio {
  id: number
  slug: string
  nombre: string
  duracion_min: number
  precio: number
}

export interface Disponibilidad {
  fecha: string
  servicio_id: number
  duracion_min: number
  cerrado: boolean
  motivo: string | null
  horas: string[]
}

export interface CitaCreada {
  codigo: string
  fecha: string
  hora: string
  duracion_min: number
  estado: string
  servicio: { id: number; nombre: string; precio: number }
}

export interface CitaNueva {
  servicio_id: number
  fecha: string
  hora: string
  cliente_nombre: string
  cliente_telefono: string
  notas?: string
  acepta_aviso: boolean
}

export type EstadoCita =
  | 'pendiente'
  | 'confirmada'
  | 'atendida'
  | 'cancelada'
  | 'no_asistio'

export interface CitaDetalle {
  codigo: string
  fecha: string
  hora: string
  duracion_min: number
  estado: EstadoCita
  cliente_nombre: string
  servicio: { id: number; nombre: string; precio: number }
}

interface ErrorCuerpo {
  error?: string
  codigo?: string
  horas_alternas?: string[]
}

export class ApiError extends Error {
  status: number
  codigo: string
  horasAlternas: string[]

  constructor(status: number, mensaje: string, codigo: string, horasAlternas: string[] = []) {
    super(mensaje)
    this.status = status
    this.codigo = codigo
    this.horasAlternas = horasAlternas
  }
}

async function leerJson<T>(res: Response): Promise<T> {
  if (res.ok) {
    return (await res.json()) as T
  }

  let cuerpo: ErrorCuerpo = {}
  try {
    cuerpo = (await res.json()) as ErrorCuerpo
  } catch {
    // respuesta sin JSON (por ejemplo, un error de red del hosting)
  }

  throw new ApiError(
    res.status,
    cuerpo.error ?? 'No pudimos completar la solicitud.',
    cuerpo.codigo ?? 'ERROR_DESCONOCIDO',
    cuerpo.horas_alternas ?? [],
  )
}

export async function getServicios(): Promise<Servicio[]> {
  const res = await fetch('/api/servicios')
  return leerJson<Servicio[]>(res)
}

export async function getDisponibilidad(
  servicioId: number,
  fecha: string,
): Promise<Disponibilidad> {
  const res = await fetch(
    `/api/disponibilidad?fecha=${encodeURIComponent(fecha)}&servicio_id=${servicioId}`,
  )
  return leerJson<Disponibilidad>(res)
}

export async function crearCita(datos: CitaNueva): Promise<CitaCreada> {
  const res = await fetch('/api/citas', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(datos),
  })
  return leerJson<CitaCreada>(res)
}

export async function getCita(codigo: string): Promise<CitaDetalle> {
  const res = await fetch(`/api/citas/${encodeURIComponent(codigo)}`)
  return leerJson<CitaDetalle>(res)
}

export async function cancelarCita(codigo: string): Promise<CitaDetalle> {
  const res = await fetch(`/api/citas/${encodeURIComponent(codigo)}/cancelar`, {
    method: 'POST',
  })
  return leerJson<CitaDetalle>(res)
}

export interface CitaAgenda {
  id: number
  codigo: string
  hora: string
  duracion_min: number
  cliente_nombre: string
  cliente_telefono: string
  notas: string | null
  estado: EstadoCita
  servicio: { id: number; nombre: string; precio: number }
}

export interface ResumenDia {
  total: number
  pendientes: number
  confirmadas: number
  atendidas: number
  canceladas: number
  no_asistio: number
  ingreso_estimado: number
}

export interface Bloqueo {
  id: number
  hora_inicio: string
  hora_fin: string
  motivo: string | null
}

export interface AgendaDia {
  fecha: string
  resumen: ResumenDia
  citas: CitaAgenda[]
  bloqueos: Bloqueo[]
}

export async function getAgenda(fecha: string, token: string): Promise<AgendaDia> {
  const res = await fetch(`/api/admin/citas?fecha=${encodeURIComponent(fecha)}`, {
    headers: { 'X-Admin-Token': token },
  })
  return leerJson<AgendaDia>(res)
}

export async function cambiarEstado(
  id: number,
  estado: EstadoCita,
  token: string,
): Promise<CitaAgenda> {
  const res = await fetch(`/api/admin/citas/${id}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', 'X-Admin-Token': token },
    body: JSON.stringify({ estado }),
  })
  return leerJson<CitaAgenda>(res)
}

export interface BloqueoNuevo {
  fecha: string
  hora_inicio: string
  hora_fin: string
  motivo?: string
}

export async function crearBloqueo(datos: BloqueoNuevo, token: string): Promise<Bloqueo> {
  const res = await fetch('/api/admin/bloqueos', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-Admin-Token': token },
    body: JSON.stringify(datos),
  })
  return leerJson<Bloqueo>(res)
}

export async function borrarBloqueo(id: number, token: string): Promise<void> {
  const res = await fetch(`/api/admin/bloqueos/${id}`, {
    method: 'DELETE',
    headers: { 'X-Admin-Token': token },
  })
  await leerJson<{ borrado: boolean }>(res)
}

export interface ReporteServicio {
  servicio_id: number
  nombre: string
  citas: number
  atendidas: number
  ingreso_cobrado: number
}

export interface ReporteDia {
  fecha: string
  total: number
  pendientes: number
  confirmadas: number
  atendidas: number
  canceladas: number
  no_asistio: number
  ingreso_cobrado: number
  por_servicio: ReporteServicio[]
}

export async function getReporte(fecha: string, token: string): Promise<ReporteDia> {
  const res = await fetch(`/api/admin/reporte?fecha=${encodeURIComponent(fecha)}`, {
    headers: { 'X-Admin-Token': token },
  })
  return leerJson<ReporteDia>(res)
}
