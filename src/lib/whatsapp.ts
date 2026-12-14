import type { CitaCreada, CitaDetalle } from './api'
import { fechaLarga } from './fecha'

type CitaParaMensaje = Pick<CitaCreada | CitaDetalle, 'codigo' | 'fecha' | 'hora' | 'servicio'>

function numeroSalon(): string | null {
  const numero = (import.meta.env.VITE_WHATSAPP_SALON as string | undefined)?.trim()
  return numero ? numero : null
}

export function mensajeConfirmacion(cita: CitaParaMensaje): string {
  return `Hola Salón Aurora, confirmo mi cita con código ${cita.codigo}: ${cita.servicio.nombre} el ${fechaLarga(cita.fecha)} a las ${cita.hora}.`
}

export function mensajeConsulta(cita: CitaParaMensaje): string {
  return `Hola Salón Aurora, escribo por mi cita con código ${cita.codigo}: ${cita.servicio.nombre} el ${fechaLarga(cita.fecha)} a las ${cita.hora}.`
}

export function enlaceWhatsapp(texto: string): string | null {
  const numero = numeroSalon()
  if (!numero) return null
  return `https://wa.me/${numero}?text=${encodeURIComponent(texto)}`
}
