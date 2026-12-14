import { useState } from 'react'
import {
  ApiError,
  cancelarCita,
  getCita,
  type CitaDetalle,
  type EstadoCita,
} from '../lib/api'
import { fechaLarga } from '../lib/fecha'
import { enlaceWhatsapp, mensajeConsulta } from '../lib/whatsapp'

const ESTADOS: Record<EstadoCita, { etiqueta: string; clase: string }> = {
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

const CODIGO_MAX = 8

export default function ConsultaCita() {
  const [codigo, setCodigo] = useState('')
  const [cita, setCita] = useState<CitaDetalle | null>(null)
  const [buscando, setBuscando] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [confirmando, setConfirmando] = useState(false)
  const [cancelando, setCancelando] = useState(false)
  const [aviso, setAviso] = useState<string | null>(null)

  const sePuedeCancelar = cita?.estado === 'pendiente' || cita?.estado === 'confirmada'
  const enlace = cita ? enlaceWhatsapp(mensajeConsulta(cita)) : null

  async function buscar(evento: React.FormEvent<HTMLFormElement>) {
    evento.preventDefault()
    const limpio = codigo.trim().toUpperCase()
    if (!limpio) {
      setError('Escribe el código de tu cita.')
      return
    }

    setBuscando(true)
    setError(null)
    setAviso(null)
    setConfirmando(false)

    try {
      setCita(await getCita(limpio))
      setCodigo(limpio)
    } catch (fallo) {
      setCita(null)
      setError(
        fallo instanceof ApiError
          ? fallo.message
          : 'No pudimos consultar la cita. Revisa tu conexión.',
      )
    } finally {
      setBuscando(false)
    }
  }

  async function confirmarCancelacion() {
    if (!cita) return

    setCancelando(true)
    setError(null)

    try {
      const actualizada = await cancelarCita(cita.codigo)
      setCita(actualizada)
      setAviso('Tu cita quedó cancelada. El horario ya está libre.')
      setConfirmando(false)
    } catch (fallo) {
      setConfirmando(false)
      if (fallo instanceof ApiError && fallo.status === 409) {
        setError(fallo.message)
        try {
          setCita(await getCita(cita.codigo))
        } catch {
          // si tampoco se puede refrescar, queda el mensaje del servidor
        }
      } else if (fallo instanceof ApiError) {
        setError(fallo.message)
      } else {
        setError('No pudimos cancelar la cita. Revisa tu conexión e inténtalo otra vez.')
      }
    } finally {
      setCancelando(false)
    }
  }

  return (
    <div className="max-w-md">
      <form onSubmit={buscar} className="flex flex-col gap-3 sm:flex-row sm:items-end">
        <div className="flex-1">
          <label htmlFor="consulta-codigo" className="block text-sm font-medium">
            Código de tu cita
          </label>
          <input
            id="consulta-codigo"
            value={codigo}
            maxLength={CODIGO_MAX}
            autoComplete="off"
            spellCheck={false}
            placeholder="6 caracteres"
            onChange={(evento) => setCodigo(evento.target.value.toUpperCase())}
            className="mt-1 w-full rounded-xl border border-arena-2 bg-white/70 px-3 py-2 font-mono tracking-[0.2em] uppercase"
          />
        </div>
        <button
          type="submit"
          disabled={buscando}
          className="rounded-xl border border-terracota px-4 py-2 font-medium text-terracota transition hover:bg-terracota hover:text-white disabled:opacity-60"
        >
          {buscando ? 'Buscando…' : 'Buscar cita'}
        </button>
      </form>

      <div aria-live="polite" className="mt-4">
        {error && (
          <p role="alert" className="rounded-xl bg-terracota/10 px-4 py-3 text-sm text-terracota">
            {error}
          </p>
        )}

        {aviso && (
          <p className="rounded-xl bg-verde/10 px-4 py-3 text-sm text-verde">{aviso}</p>
        )}
      </div>

      {cita && (
        <div className="mt-4 rounded-2xl border border-arena-2 bg-white/80 p-6">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h3 className="font-display text-xl font-semibold text-tinta">
                {cita.servicio.nombre}
              </h3>
              <p className="mt-1 text-sm text-tinta/70">
                {fechaLarga(cita.fecha)} · {cita.hora} · {cita.duracion_min} min
              </p>
            </div>
            <span
              className={`shrink-0 rounded-lg border px-2 py-1 text-xs font-medium ${ESTADOS[cita.estado].clase}`}
            >
              {ESTADOS[cita.estado].etiqueta}
            </span>
          </div>

          <dl className="mt-4 space-y-1 text-sm">
            <div className="flex justify-between gap-4">
              <dt className="text-tinta/70">A nombre de</dt>
              <dd className="text-right font-medium">{cita.cliente_nombre}</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-tinta/70">Precio</dt>
              <dd className="text-right font-medium">${cita.servicio.precio}</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-tinta/70">Código</dt>
              <dd className="text-right font-mono tracking-[0.15em]">{cita.codigo}</dd>
            </div>
          </dl>

          {confirmando ? (
            <div className="mt-5 rounded-xl border border-terracota/40 bg-terracota/5 p-4">
              <p className="text-sm text-tinta">
                ¿Cancelar tu cita del {fechaLarga(cita.fecha)} a las {cita.hora}? Se libera
                el horario.
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={confirmarCancelacion}
                  disabled={cancelando}
                  className="rounded-lg bg-terracota px-3 py-2 text-sm font-medium text-white disabled:opacity-60"
                >
                  {cancelando ? 'Cancelando…' : 'Sí, cancelar'}
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmando(false)}
                  className="rounded-lg border border-arena-2 px-3 py-2 text-sm font-medium"
                >
                  No, volver
                </button>
              </div>
            </div>
          ) : (
            sePuedeCancelar && (
              <button
                type="button"
                onClick={() => setConfirmando(true)}
                className="mt-5 w-full rounded-xl border border-terracota px-4 py-2 font-medium text-terracota transition hover:bg-terracota hover:text-white"
              >
                Cancelar cita
              </button>
            )
          )}

          {enlace && (
            <a
              href={enlace}
              target="_blank"
              rel="noreferrer noopener"
              className="mt-3 block w-full rounded-xl border border-verde px-4 py-2 text-center font-medium text-verde transition hover:bg-verde hover:text-white"
            >
              Enviar por WhatsApp
            </a>
          )}
        </div>
      )}
    </div>
  )
}
