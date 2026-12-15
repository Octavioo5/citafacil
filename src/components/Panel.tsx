import { Fragment, useCallback, useEffect, useState } from 'react'
import {
  ApiError,
  borrarBloqueo,
  cambiarEstado,
  crearBloqueo,
  getAgenda,
  getReporte,
  type AgendaDia,
  type Bloqueo,
  type CitaAgenda,
  type EstadoCita,
  type ReporteDia,
} from '../lib/api'
import { ESTADOS } from '../lib/estados'
import { fechaLarga, hoyMazatlan, sumarDias } from '../lib/fecha'

const CLAVE_SESION = 'citafacil-admin'

const OPCIONES_ESTADO: EstadoCita[] = [
  'pendiente',
  'confirmada',
  'atendida',
  'cancelada',
  'no_asistio',
]

interface CancelacionPendiente {
  id: number
  nombre: string
  hora: string
}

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
  const [reporte, setReporte] = useState<ReporteDia | null>(null)
  const [cargando, setCargando] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [guardandoId, setGuardandoId] = useState<number | null>(null)
  const [errorFila, setErrorFila] = useState<{ id: number; mensaje: string } | null>(null)
  const [cancelando, setCancelando] = useState<CancelacionPendiente | null>(null)
  const [aviso, setAviso] = useState<string | null>(null)
  const [bloqueoInicio, setBloqueoInicio] = useState('14:00')
  const [bloqueoFin, setBloqueoFin] = useState('15:00')
  const [bloqueoMotivo, setBloqueoMotivo] = useState('')
  const [bloqueoTodoDia, setBloqueoTodoDia] = useState(false)
  const [guardandoBloqueo, setGuardandoBloqueo] = useState(false)
  const [errorBloqueo, setErrorBloqueo] = useState<string | null>(null)

  const cargar = useCallback(
    async (claveUsar: string, dia: string, silencioso = false) => {
      if (!silencioso) setCargando(true)
      setError(null)

      try {
        const [nuevaAgenda, nuevoReporte] = await Promise.all([
          getAgenda(dia, claveUsar),
          getReporte(dia, claveUsar),
        ])

        setAgenda(nuevaAgenda)
        setReporte(nuevoReporte)
        return true
      } catch (fallo) {
        setAgenda(null)
        setReporte(null)

        if (fallo instanceof ApiError && fallo.status === 401) {
          sessionStorage.removeItem(CLAVE_SESION)
          setClave('')
          setError('Esa clave no es correcta.')
        } else if (fallo instanceof ApiError) {
          setError(fallo.message)
        } else {
          setError('No pudimos cargar la agenda. Revisa tu conexión.')
        }
        return false
      } finally {
        if (!silencioso) setCargando(false)
      }
    },
    [],
  )

  useEffect(() => {
    if (clave) void cargar(clave, fecha)
    // solo al montar: la clave viene de sessionStorage
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  function limpiarMensajes() {
    setCancelando(null)
    setErrorFila(null)
    setAviso(null)
    setErrorBloqueo(null)
  }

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
    limpiarMensajes()
    void cargar(limpia, fecha)
  }

  function salir() {
    sessionStorage.removeItem(CLAVE_SESION)
    setClave('')
    setAgenda(null)
    setReporte(null)
    setError(null)
    limpiarMensajes()
  }

  function mover(dias: number) {
    const siguiente = sumarDias(fecha, dias)
    setFecha(siguiente)
    limpiarMensajes()
    void cargar(clave, siguiente)
  }

  function irA(nueva: string) {
    if (!nueva) return
    setFecha(nueva)
    limpiarMensajes()
    void cargar(clave, nueva)
  }

  async function aplicar(cita: CitaAgenda, estado: EstadoCita) {
    setGuardandoId(cita.id)
    setErrorFila(null)
    setAviso(null)

    try {
      await cambiarEstado(cita.id, estado, clave)
      const recargada = await cargar(clave, fecha, true)

      if (recargada) setAviso('Estado actualizado')
    } catch (fallo) {
      setErrorFila({
        id: cita.id,
        mensaje:
          fallo instanceof ApiError
            ? fallo.message
            : 'No pudimos guardar el cambio. Revisa tu conexión.',
      })
    } finally {
      setGuardandoId(null)
      setCancelando(null)
    }
  }

  function alCambiarEstado(cita: CitaAgenda, estado: EstadoCita) {
    if (estado === cita.estado) return

    setAviso(null)
    setErrorFila(null)

    if (estado === 'cancelada') {
      setCancelando({ id: cita.id, nombre: cita.cliente_nombre, hora: cita.hora })
      return
    }

    setCancelando(null)
    void aplicar(cita, estado)
  }

  async function agregarBloqueo(evento: React.FormEvent<HTMLFormElement>) {
    evento.preventDefault()
    setGuardandoBloqueo(true)
    setErrorBloqueo(null)
    setAviso(null)

    try {
      await crearBloqueo(
        {
          fecha,
          hora_inicio: bloqueoTodoDia ? '09:00' : bloqueoInicio,
          hora_fin: bloqueoTodoDia ? '19:00' : bloqueoFin,
          motivo: bloqueoMotivo.trim() || undefined,
        },
        clave,
      )

      if (await cargar(clave, fecha, true)) {
        setAviso('Horario bloqueado')
        setBloqueoMotivo('')
      }
    } catch (fallo) {
      setErrorBloqueo(
        fallo instanceof ApiError
          ? fallo.message
          : 'No pudimos guardar el bloqueo. Revisa tu conexión.',
      )
    } finally {
      setGuardandoBloqueo(false)
    }
  }

  async function quitarBloqueo(bloqueo: Bloqueo) {
    setErrorBloqueo(null)
    setAviso(null)

    try {
      await borrarBloqueo(bloqueo.id, clave)

      if (await cargar(clave, fecha, true)) setAviso('Bloqueo quitado')
    } catch (fallo) {
      setErrorBloqueo(
        fallo instanceof ApiError
          ? fallo.message
          : 'No pudimos quitar el bloqueo. Revisa tu conexión.',
      )
    }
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

        {aviso && <p className="mt-2 text-sm text-verde">{aviso}</p>}
      </div>

      {!cargando && !error && agenda && (
        <section
          aria-labelledby="bloqueos-titulo"
          className="mt-6 rounded-2xl border border-arena-2 bg-white/70 p-4"
        >
          <h3 id="bloqueos-titulo" className="text-sm font-semibold text-tinta">
            Horarios bloqueados
          </h3>

          {agenda.bloqueos.length === 0 ? (
            <p className="mt-1 text-sm text-tinta/60">Sin bloqueos este día.</p>
          ) : (
            <ul className="mt-2 space-y-2">
              {agenda.bloqueos.map((bloqueo) => (
                <li
                  key={bloqueo.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-arena-2/40 px-3 py-2 text-sm"
                >
                  <span>
                    <span className="font-mono">
                      {bloqueo.hora_inicio}–{bloqueo.hora_fin}
                    </span>
                    {bloqueo.motivo && (
                      <span className="ml-2 text-tinta/70">{bloqueo.motivo}</span>
                    )}
                  </span>
                  <button
                    type="button"
                    onClick={() => void quitarBloqueo(bloqueo)}
                    className="text-xs font-medium text-terracota underline-offset-4 hover:underline"
                  >
                    Quitar
                  </button>
                </li>
              ))}
            </ul>
          )}

          <form
            onSubmit={(evento) => void agregarBloqueo(evento)}
            className="mt-3 flex flex-wrap items-end gap-2"
          >
            <div>
              <label htmlFor="bloqueo-inicio" className="block text-xs text-tinta/60">
                Desde
              </label>
              <input
                id="bloqueo-inicio"
                type="time"
                step={1800}
                value={bloqueoTodoDia ? '09:00' : bloqueoInicio}
                disabled={bloqueoTodoDia}
                onChange={(evento) => setBloqueoInicio(evento.target.value)}
                className="mt-1 rounded-lg border border-arena-2 bg-white/70 px-2 py-1 text-sm disabled:opacity-60"
              />
            </div>

            <div>
              <label htmlFor="bloqueo-fin" className="block text-xs text-tinta/60">
                Hasta
              </label>
              <input
                id="bloqueo-fin"
                type="time"
                step={1800}
                value={bloqueoTodoDia ? '19:00' : bloqueoFin}
                disabled={bloqueoTodoDia}
                onChange={(evento) => setBloqueoFin(evento.target.value)}
                className="mt-1 rounded-lg border border-arena-2 bg-white/70 px-2 py-1 text-sm disabled:opacity-60"
              />
            </div>

            <div className="min-w-0 flex-1">
              <label htmlFor="bloqueo-motivo" className="block text-xs text-tinta/60">
                Motivo (opcional)
              </label>
              <input
                id="bloqueo-motivo"
                type="text"
                maxLength={60}
                value={bloqueoMotivo}
                placeholder="Comida, descanso…"
                onChange={(evento) => setBloqueoMotivo(evento.target.value)}
                className="mt-1 w-full rounded-lg border border-arena-2 bg-white/70 px-2 py-1 text-sm"
              />
            </div>

            <label className="flex items-center gap-2 pb-1 text-xs text-tinta/80">
              <input
                type="checkbox"
                checked={bloqueoTodoDia}
                onChange={(evento) => setBloqueoTodoDia(evento.target.checked)}
              />
              Todo el día
            </label>

            <button
              type="submit"
              disabled={guardandoBloqueo}
              className="rounded-lg bg-terracota px-3 py-2 text-xs font-medium text-white transition hover:opacity-90 disabled:opacity-60"
            >
              {guardandoBloqueo ? 'Bloqueando…' : 'Bloquear'}
            </button>
          </form>

          {errorBloqueo && (
            <p role="alert" className="mt-2 text-xs text-terracota">
              {errorBloqueo}
            </p>
          )}
        </section>
      )}

      {!cargando && !error && agenda && agenda.citas.length === 0 && (
        <p className="mt-6 rounded-2xl border border-arena-2 bg-white/70 px-4 py-6 text-sm text-tinta/70">
          No hay citas ese día.
        </p>
      )}

      {!cargando && !error && agenda && agenda.citas.length > 0 && (
        <div className="mt-6 overflow-x-auto">
          <table className="w-full min-w-[34rem] border-collapse text-left text-sm">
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
                <Fragment key={cita.id}>
                  <tr className="border-b border-arena-2/60 align-top">
                    <td className="py-3 pr-4 font-mono">{cita.hora}</td>
                    <td className="py-3 pr-4 font-medium">{cita.cliente_nombre}</td>
                    <td className="py-3 pr-4">
                      {cita.servicio.nombre}
                      <span className="block text-xs text-tinta/60">{cita.duracion_min} min</span>
                    </td>
                    <td className="py-3 pr-4">
                      <a
                        href={`tel:${cita.cliente_telefono}`}
                        className="underline-offset-4 hover:underline"
                      >
                        {cita.cliente_telefono}
                      </a>
                    </td>
                    <td className="py-3">
                      <span
                        className={`inline-block rounded-lg border px-2 py-1 text-xs font-medium ${ESTADOS[cita.estado].clase}`}
                      >
                        {ESTADOS[cita.estado].etiqueta}
                      </span>
                      <select
                        aria-label={`Cambiar el estado de la cita de ${cita.cliente_nombre}`}
                        value={cita.estado}
                        disabled={guardandoId === cita.id}
                        onChange={(evento) =>
                          alCambiarEstado(cita, evento.target.value as EstadoCita)
                        }
                        className="mt-2 block w-full max-w-[9rem] rounded-lg border border-arena-2 bg-white/70 px-2 py-1 text-xs disabled:opacity-60"
                      >
                        {OPCIONES_ESTADO.map((estado) => (
                          <option key={estado} value={estado}>
                            {ESTADOS[estado].etiqueta}
                          </option>
                        ))}
                      </select>
                    </td>
                  </tr>

                  {errorFila?.id === cita.id && (
                    <tr className="border-b border-arena-2/60">
                      <td colSpan={5} className="pb-3">
                        <p role="alert" className="text-xs text-terracota">
                          {errorFila.mensaje}
                        </p>
                      </td>
                    </tr>
                  )}

                  {cancelando?.id === cita.id && (
                    <tr className="border-b border-arena-2/60">
                      <td colSpan={5} className="pb-3">
                        <div className="rounded-xl border border-terracota/40 bg-terracota/5 p-3">
                          <p className="text-sm text-tinta">
                            ¿Cancelar la cita de {cancelando.nombre} de las {cancelando.hora}? Se
                            libera el horario.
                          </p>
                          <div className="mt-2 flex flex-wrap gap-2">
                            <button
                              type="button"
                              onClick={() => void aplicar(cita, 'cancelada')}
                              disabled={guardandoId === cita.id}
                              className="rounded-lg bg-terracota px-3 py-2 text-xs font-medium text-white disabled:opacity-60"
                            >
                              {guardandoId === cita.id ? 'Cancelando…' : 'Sí, cancelar'}
                            </button>
                            <button
                              type="button"
                              onClick={() => setCancelando(null)}
                              className="rounded-lg border border-arena-2 px-3 py-2 text-xs font-medium"
                            >
                              No, volver
                            </button>
                          </div>
                        </div>
                      </td>
                    </tr>
                  )}
                </Fragment>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {!cargando && !error && reporte && (
        <section aria-labelledby="reporte-titulo" className="mt-8">
          <h3 id="reporte-titulo" className="font-display text-xl font-semibold text-tinta">
            Reporte del día
          </h3>

          <dl className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {[
              { etiqueta: 'Citas', valor: reporte.total },
              { etiqueta: 'Atendidas', valor: reporte.atendidas },
              { etiqueta: 'Canceladas', valor: reporte.canceladas },
              { etiqueta: 'No asistió', valor: reporte.no_asistio },
            ].map((dato) => (
              <div
                key={dato.etiqueta}
                className="rounded-2xl border border-arena-2 bg-white/70 px-4 py-3"
              >
                <dt className="text-xs uppercase tracking-wide text-tinta/60">
                  {dato.etiqueta}
                </dt>
                <dd className="mt-1 font-display text-2xl font-semibold text-tinta">
                  {dato.valor}
                </dd>
              </div>
            ))}
          </dl>

          <p className="mt-4 text-sm text-tinta">
            Ingreso cobrado:{' '}
            <span className="font-display text-xl font-semibold text-tinta">
              ${reporte.ingreso_cobrado}
            </span>
          </p>
          <p className="mt-1 text-xs text-tinta/60">
            Cobrado = solo las citas atendidas. El «estimado» de arriba también cuenta
            las pendientes y confirmadas.
          </p>
          {reporte.pendientes + reporte.confirmadas > 0 && (
            <p className="mt-1 text-xs text-tinta/60">
              Por atender: {reporte.pendientes + reporte.confirmadas}{' '}
              {reporte.pendientes + reporte.confirmadas === 1 ? 'cita' : 'citas'}.
            </p>
          )}

          {reporte.por_servicio.length > 0 && (
            <div className="mt-4 overflow-x-auto">
              <table className="w-full min-w-[24rem] border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-arena-2 text-xs uppercase tracking-wide text-tinta/60">
                    <th scope="col" className="py-2 pr-4 font-medium">Servicio</th>
                    <th scope="col" className="py-2 pr-4 font-medium">Citas</th>
                    <th scope="col" className="py-2 pr-4 font-medium">Atendidas</th>
                    <th scope="col" className="py-2 font-medium">Cobrado</th>
                  </tr>
                </thead>
                <tbody>
                  {reporte.por_servicio.map((fila) => (
                    <tr key={fila.servicio_id} className="border-b border-arena-2/60">
                      <td className="py-2 pr-4 font-medium">{fila.nombre}</td>
                      <td className="py-2 pr-4">{fila.citas}</td>
                      <td className="py-2 pr-4">{fila.atendidas}</td>
                      <td className="py-2">${fila.ingreso_cobrado}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}
    </div>
  )
}
