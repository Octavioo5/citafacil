import type { EstadoCita } from './api'

export const ESTADOS: Record<EstadoCita, { etiqueta: string; clase: string }> = {
  pendiente: {
    etiqueta: 'Pendiente',
    clase: 'border-verde/30 bg-verde/10 text-verde',
  },
  confirmada: {
    etiqueta: 'Confirmada',
    clase: 'border-verde/30 bg-verde/10 text-verde',
  },
  atendida: {
    etiqueta: 'Atendida',
    clase: 'border-verde/40 bg-verde/20 text-verde',
  },
  cancelada: {
    etiqueta: 'Cancelada',
    clase: 'border-arena-2 bg-arena-2 text-tinta/60',
  },
  no_asistio: {
    etiqueta: 'No asistió',
    clase: 'border-terracota/30 bg-terracota/10 text-terracota',
  },
}
