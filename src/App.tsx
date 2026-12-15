import { useEffect, useRef, useState } from 'react'
import Catalogo from './components/Catalogo'
import ConsultaCita from './components/ConsultaCita'
import Panel from './components/Panel'
import Reserva from './components/Reserva'
import { getServicios, type Servicio } from './lib/api'

export default function App() {
  const [servicios, setServicios] = useState<Servicio[]>([])
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState(false)
  const [servicioElegido, setServicioElegido] = useState<Servicio | null>(null)
  const [esPanel, setEsPanel] = useState(() => window.location.hash === '#panel')

  const refReserva = useRef<HTMLElement>(null)

  useEffect(() => {
    function alCambiarHash() {
      setEsPanel(window.location.hash === '#panel')
    }

    window.addEventListener('hashchange', alCambiarHash)
    return () => window.removeEventListener('hashchange', alCambiarHash)
  }, [])

  useEffect(() => {
    if (esPanel) return

    let vigente = true

    getServicios()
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
  }, [esPanel])

  function elegirServicio(servicio: Servicio) {
    setServicioElegido(servicio)
    const reducir = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    refReserva.current?.scrollIntoView({
      behavior: reducir ? 'auto' : 'smooth',
      block: 'start',
    })
  }

  return (
    <div className="min-h-screen bg-arena text-tinta">
      <header className="border-b border-arena-2 px-6 py-5">
        <p className="font-display text-lg font-semibold tracking-wide">
          Salón Aurora
        </p>
      </header>

      <main className="mx-auto max-w-3xl px-6 py-12">
        {esPanel ? (
          <>
            <p className="text-sm font-medium uppercase tracking-[0.2em] text-terracota">
              Panel
            </p>
            <h1 className="mt-3 font-display text-3xl font-semibold sm:text-4xl">
              Agenda del día
            </h1>
            <div className="mt-8">
              <Panel />
            </div>
          </>
        ) : (
          <>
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

          {!cargando && !error && (
            <Catalogo
              servicios={servicios}
              seleccionadoId={servicioElegido?.id ?? null}
              onElegir={elegirServicio}
            />
          )}
        </div>

        <section
          id="reserva"
          ref={refReserva}
          className="mt-16 scroll-mt-6"
          aria-labelledby="titulo-reserva"
        >
          <h2
            id="titulo-reserva"
            className="font-display text-2xl font-semibold text-tinta"
          >
            Reserva tu cita
          </h2>
          <div className="mt-6">
            <Reserva servicio={servicioElegido} />
          </div>
        </section>

        <section
          id="consulta"
          className="mt-16 scroll-mt-6"
          aria-labelledby="titulo-consulta"
        >
          <h2
            id="titulo-consulta"
            className="font-display text-2xl font-semibold text-tinta"
          >
            Consultar o cancelar mi cita
          </h2>
          <p className="mt-2 max-w-md text-sm text-tinta/70">
            Escribe el código de 6 caracteres que te dimos al reservar.
          </p>
          <div className="mt-6">
            <ConsultaCita />
          </div>
        </section>
          </>
        )}
      </main>
    </div>
  )
}
