export interface Servicio {
  id: number
  slug: string
  nombre: string
  duracion_min: number
  precio: number
}

interface CatalogoProps {
  servicios: Servicio[]
}

export default function Catalogo({ servicios }: CatalogoProps) {
  return (
    <section className="w-full max-w-md mx-auto" aria-labelledby="titulo-catalogo">
      <h2
        id="titulo-catalogo"
        className="font-display text-2xl font-semibold text-tinta mb-4"
      >
        Servicios
      </h2>
      <ul className="flex flex-col gap-4">
        {servicios.map((servicio) => (
          <li
            key={servicio.id}
            className="flex items-center justify-between p-4 rounded-xl border border-arena-2 bg-white/70 shadow-xs"
          >
            <div>
              <h3 className="font-display font-medium text-lg text-tinta">
                {servicio.nombre}
              </h3>
              <p className="text-sm text-tinta/70">
                {servicio.duracion_min} min
              </p>
            </div>
            <div className="text-right">
              <span className="text-lg font-semibold text-terracota">
                ${servicio.precio}
              </span>
            </div>
          </li>
        ))}
      </ul>
    </section>
  )
}
