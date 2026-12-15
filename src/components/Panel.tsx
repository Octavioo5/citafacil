import { useCallback, useEffect, useState } from 'react'
import { ApiError, getAgenda, type AgendaDia } from '../lib/api'
import { ESTADOS } from '../lib/estados'
import { fechaLarga, hoyMazatlan, sumarDias } from '../lib/fecha'

const CLAVE_SESION = 'citafacil-admin'

function claveGuardada(): string {
  try {
    return sessionStorage.getItem(CLAVE_SESION) ?? ''
  } catch {
    return ''
  }
}

export default function Panel() {
  const [clave, setClave] = useState(claveGuardada)
  const [claveEscrita, setClaveEscrita] = useState('')
  const [fecha, setFecha] = useState(hoyMazatlan)
  const [agenda, setAgenda] = useState<AgendaDia | null>(null)
  const [cargando, setCargando] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const cargar = useCallback(
    async (claveUsar: string, dia: string) => {
      setCargando(true)
      setError(null)

      try {
        setAgenda(await getAgenda(dia, claveUsar))
      } catch (fallo) {
        setAgenda(null)

        if (fallo instanceof ApiError && fallo.status === 401) {
          sessionStorage.removeItem(CLAVE_SESION)
          setClave('')
          setError('Esa clave no es correcta.')
        } else if (fallo instanceof ApiError) {
          setError(fallo.message)
        } else {
          setError('No pudimos cargar la agenda. Revisa tu conexión.')
        }
      } finally {
        setCargando(false)
      }
    },
    [],
  )

  useEffect(() => {
    if (clave) void cargar(clave, fecha)
    // solo al montar: la clave viene de sessionStorage
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  function entrar(evento: React.FormEvent<HTMLFormElement>) {
    evento.preventDefault()
    const limpia = claveEscrita.trim()

    if (!limpia) {
      setError('Escribe la clave del panel.')
      return
    }

    sessionStorage.setItem(CLAVE_SESION, limpia)
    setClave(limpia)
    setClaveEscrita('')
    void cargar(limpia, fecha)
  }

  function salir() {
    sessionStorage.removeItem(CLAVE_SESION)
    setClave('')
    setAgenda(null)
    setError(null)
  }

  function mover(dias: number) {
    const siguiente = sumarDias(fecha, dias)
    setFecha(siguiente)
    void cargar(clave, siguiente)
  }

  function irA(nueva: string) {
    if (!nueva) return
    setFecha(nueva)
    void cargar(clave, nueva)
  }

  if (!clave) {
    return (
      <div className="max-w-sm">
        <p className="text-sm text-tinta/70">
          Este panel es solo para la dueña del salón. Escribe la clave que está en el
          archivo de configuración del sitio.
        </p>

        <form onSubmit={entrar} className="mt-4 flex flex-col gap-3">
          <div>
            <label htmlFor="panel-clave" className="block text-sm font-medium">
              Clave del panel
            </label>
            <input
              id="panel-clave"
              type="password"
              value={claveEscrita}
              autoComplete="current-password"
              onChange={(evento) => setClaveEscrita(evento.target.value)}
              className="mt-1 w-full rounded-xl border border-arena-2 bg-white/70 px-3 py-2"
            />
          </div>

          <button
            type="submit"
            className="rounded-xl bg-terracota px-4 py-2 font-medium text-white transition hover:opacity-90"
          >
            Entrar
          </button>
        </form>

        {error && (
          <p role="alert" className="mt-4 rounded-xl bg-terracota/10 px-4 py-3 text-sm text-terracota">
            {error}
          </p>
        )}
      </div>
    )
  }

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => mover(-1)}
            className="rounded-lg border border-arena-2 px-3 py-2 text-sm font-medium transition hover:bg-arena-2"
          >
            ← Día anterior
          </button>
          <button
            type="button"
            onClick={() => mover(1)}
            className="rounded-lg border border-arena-2 px-3 py-2 text-sm font-medium transition hover:bg-arena-2"
          >
            Día siguiente →
          </button>
        </div>

        <div className="flex items-center gap-3">
          <label htmlFor="panel-fecha" className="text-sm text-tinta/70">
            Ir a
          </label>
          <input
            id="panel-fecha"
            type="date"
            value={fecha}
            onChange={(evento) => irA(evento.target.value)}
            className="rounded-lg border border-arena-2 bg-white/70 px-3 py-2 text-sm"
          />
          <button
            type="button"
            onClick={salir}
            className="text-sm font-medium text-tinta/60 underline-offset-4 hover:underline"
          >
            Salir
          </button>
        </div>
      </div>

      <h2 className="mt-8 font-display text-2xl font-semibold text-tinta">
        {fechaLarga(fecha)}
      </h2>

      <div aria-live="polite" className="mt-2">
        {cargando && <p className="text-sm text-tinta/70">Cargando agenda…</p>}

        {!cargando && error && (
          <p role="alert" className="rounded-xl bg-terracota/10 px-4 py-3 text-sm text-terracota">
            {error}
          </p>
        )}

        {!cargando && !error && agenda && (
          <p className="text-sm text-tinta/70">
            <span className="font-medium text-tinta">{agenda.resumen.total}</span>{' '}
            {agenda.resumen.total === 1 ? 'cita' : 'citas'} ·{' '}
            <span className="font-medium text-tinta">{agenda.resumen.atendidas}</span>{' '}
            {agenda.resumen.atendidas === 1 ? 'atendida' : 'atendidas'} ·{' '}
            <span className="font-medium text-tinta">${agenda.resumen.ingreso_estimado}</span>{' '}
            estimado
          </p>
        )}
      </div>

      {!cargando && !error && agenda && agenda.citas.length === 0 && (
        <p className="mt-6 rounded-2xl border border-arena-2 bg-white/70 px-4 py-6 text-sm text-tinta/70">
          No hay citas ese día.
        </p>
      )}

      {!cargando && !error && agenda && agenda.citas.length > 0 && (
        <div className="mt-6 overflow-x-auto">
          <table className="w-full min-w-[36rem] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-arena-2 text-xs uppercase tracking-wide text-tinta/60">
                <th scope="col" className="py-2 pr-4 font-medium">Hora</th>
                <th scope="col" className="py-2 pr-4 font-medium">Clienta</th>
                <th scope="col" className="py-2 pr-4 font-medium">Servicio</th>
                <th scope="col" className="py-2 pr-4 font-medium">Teléfono</th>
                <th scope="col" className="py-2 font-medium">Estado</th>
              </tr>
            </thead>
            <tbody>
              {agenda.citas.map((cita) => (
                <tr key={cita.id} className="border-b border-arena-2/60 align-top">
                  <td className="py-3 pr-4 font-mono">{cita.hora}</td>
                  <td className="py-3 pr-4 font-medium">{cita.cliente_nombre}</td>
                  <td className="py-3 pr-4">
                    {cita.servicio.nombre}
                    <span className="block text-xs text-tinta/60">{cita.duracion_min} min</span>
                  </td>
                  <td className="py-3 pr-4">
                    <a href={`tel:${cita.cliente_telefono}`} className="underline-offset-4 hover:underline">
                      {cita.cliente_telefono}
                    </a>
                  </td>
                  <td className="py-3">
                    <span
                      className={`inline-block rounded-lg border px-2 py-1 text-xs font-medium ${ESTADOS[cita.estado].clase}`}
                    >
                      {ESTADOS[cita.estado].etiqueta}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
