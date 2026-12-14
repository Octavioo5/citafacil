import { useEffect, useState } from 'react'
import Catalogo, { type Servicio } from './components/Catalogo'

export default function App() {
  const [servicios, setServicios] = useState<Servicio[]>([])
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState(false)

  useEffect(() => {
    let vigente = true

    fetch('/api/servicios')
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`)
        return res.json() as Promise<Servicio[]>
      })
      .then((data) => {
        if (!vigente) return
        setServicios(data)
        setError(false)
      })
      .catch(() => {
        if (vigente) setError(true)
      })
      .finally(() => {
        if (vigente) setCargando(false)
      })

    return () => {
      vigente = false
    }
  }, [])

  return (
    <div className="min-h-screen bg-arena text-tinta">
      <header className="border-b border-arena-2 px-6 py-5">
        <p className="font-display text-lg font-semibold tracking-wide">
          Salón Aurora
        </p>
      </header>

      <main className="mx-auto max-w-3xl px-6 py-16">
        <p className="text-sm font-medium uppercase tracking-[0.2em] text-terracota">
          CitaFácil
        </p>
        <h1 className="mt-3 font-display text-4xl font-semibold sm:text-5xl">
          Tu belleza, a tu hora.
        </h1>
        <p className="mt-4 max-w-prose text-base text-tinta/70">
          Reserva en menos de un minuto. Elige servicio, día y hora disponibles.
        </p>

        <div className="mt-12" aria-live="polite">
          {cargando && (
            <p className="text-sm text-tinta/70">Cargando servicios…</p>
          )}

          {!cargando && error && (
            <p className="text-sm text-terracota">
              No pudimos cargar los servicios.
            </p>
          )}

          {!cargando && !error && <Catalogo servicios={servicios} />}
        </div>
      </main>
    </div>
  )
}
