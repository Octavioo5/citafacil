import type { Servicio } from '../lib/api'

export type { Servicio }

interface CatalogoProps {
  servicios: Servicio[]
  seleccionadoId?: number | null
  onElegir?: (servicio: Servicio) => void
}

export default function Catalogo({ servicios, seleccionadoId, onElegir }: CatalogoProps) {
  return (
    <section className="w-full max-w-md" aria-labelledby="titulo-catalogo">
      <h2
        id="titulo-catalogo"
        className="font-display text-2xl font-semibold text-tinta mb-4"
      >
        Servicios
      </h2>
      <ul className="flex flex-col gap-4">
        {servicios.map((servicio) => {
          const elegido = servicio.id === seleccionadoId
          return (
            <li
              key={servicio.id}
              aria-current={elegido ? 'true' : undefined}
              className={
                elegido
                  ? 'flex items-center justify-between gap-4 rounded-xl border border-terracota bg-white p-4 shadow-xs'
                  : 'flex items-center justify-between gap-4 rounded-xl border border-arena-2 bg-white/70 p-4 shadow-xs'
              }
            >
              <div>
                <h3 className="font-display font-medium text-lg text-tinta">
                  {servicio.nombre}
                </h3>
                <p className="text-sm text-tinta/70">
                  {servicio.duracion_min} min
                </p>
                <div className="mt-1 flex items-baseline gap-2">
                  <span className="text-lg font-semibold text-terracota">
                    ${servicio.precio}
                  </span>
                </div>
              </div>

              {onElegir && (
                <button
                  type="button"
                  onClick={() => onElegir(servicio)}
                  className={
                    elegido
                      ? 'shrink-0 rounded-lg bg-terracota px-3 py-2 text-sm font-medium text-white'
                      : 'shrink-0 rounded-lg border border-terracota px-3 py-2 text-sm font-medium text-terracota transition hover:bg-terracota hover:text-white'
                  }
                >
                  {elegido ? 'Elegido' : 'Elegir'}
                </button>
              )}
            </li>
          )
        })}
      </ul>
    </section>
  )
}
