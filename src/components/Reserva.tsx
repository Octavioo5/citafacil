import { useEffect, useRef, useState } from 'react'
import {
  ApiError,
  crearCita,
  getDisponibilidad,
  type CitaCreada,
  type Servicio,
} from '../lib/api'
import { fechaLarga, hoyMazatlan, sumarDias } from '../lib/fecha'
import { enlaceWhatsapp, mensajeConfirmacion } from '../lib/whatsapp'

interface ReservaProps {
  servicio: Servicio | null
}

type Errores = Partial<Record<'nombre' | 'telefono' | 'hora' | 'aviso', string>>

const TELEFONO_LIMPIO = /[\s-]/g

export default function Reserva({ servicio }: ReservaProps) {
  const [fecha, setFecha] = useState(hoyMazatlan())
  const [horas, setHoras] = useState<string[]>([])
  const [motivo, setMotivo] = useState<string | null>(null)
  const [cargandoHoras, setCargandoHoras] = useState(false)
  const [horaElegida, setHoraElegida] = useState('')
  const [nombre, setNombre] = useState('')
  const [telefono, setTelefono] = useState('')
  const [notas, setNotas] = useState('')
  const [aceptaAviso, setAceptaAviso] = useState(false)
  const [errores, setErrores] = useState<Errores>({})
  const [enviando, setEnviando] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [conflicto, setConflicto] = useState<string | null>(null)
  const [alternas, setAlternas] = useState<string[]>([])
  const [creada, setCreada] = useState<CitaCreada | null>(null)
  const [recarga, setRecarga] = useState(0)

  const refConfirmacion = useRef<HTMLHeadingElement>(null)

  useEffect(() => {
    if (!creada) return
    refConfirmacion.current?.focus()
  }, [creada])

  useEffect(() => {
    if (!servicio) return

    let vigente = true
    setCargandoHoras(true)
    setHoraElegida('')
    setHoras([])
    setMotivo(null)

    getDisponibilidad(servicio.id, fecha)
      .then((disp) => {
        if (!vigente) return
        setHoras(disp.horas)
        setMotivo(disp.cerrado ? (disp.motivo ?? 'Ese día no hay servicio.') : null)
        setError(null)
      })
      .catch((fallo: unknown) => {
        if (!vigente) return
        setError(
          fallo instanceof ApiError
            ? fallo.message
            : 'No pudimos consultar los horarios. Revisa tu conexión.',
        )
      })
      .finally(() => {
        if (vigente) setCargandoHoras(false)
      })

    return () => {
      vigente = false
    }
  }, [servicio, fecha, recarga])

  function elegirHora(hora: string) {
    setHoraElegida(hora)
    setConflicto(null)
    setAlternas([])
    setErrores((previos) => ({ ...previos, hora: undefined }))
  }

  function validar(): boolean {
    const nuevos: Errores = {}
    const nombreLimpio = nombre.trim()
    const telefonoLimpio = telefono.replace(TELEFONO_LIMPIO, '')

    if (nombreLimpio.length < 2) {
      nuevos.nombre = 'Escribe tu nombre (mínimo 2 letras).'
    } else if (nombreLimpio.length > 60) {
      nuevos.nombre = 'Tu nombre no puede pasar de 60 caracteres.'
    }

    if (!/^\d{10}$/.test(telefonoLimpio)) {
      nuevos.telefono = 'El teléfono debe tener 10 dígitos.'
    }

    if (!horaElegida) {
      nuevos.hora = 'Elige una hora disponible.'
    }

    if (!aceptaAviso) {
      nuevos.aviso = 'Necesitamos que aceptes el aviso de privacidad.'
    }

    setErrores(nuevos)
    return Object.keys(nuevos).length === 0
  }

  async function enviar(evento: React.FormEvent<HTMLFormElement>) {
    evento.preventDefault()
    if (!servicio || enviando) return

    setError(null)
    setConflicto(null)
    setAlternas([])

    if (!validar()) return

    setEnviando(true)
    try {
      const cita = await crearCita({
        servicio_id: servicio.id,
        fecha,
        hora: horaElegida,
        cliente_nombre: nombre.trim(),
        cliente_telefono: telefono.replace(TELEFONO_LIMPIO, ''),
        notas: notas.trim() || undefined,
        acepta_aviso: true,
      })
      setCreada(cita)
    } catch (fallo) {
      if (fallo instanceof ApiError && fallo.status === 409) {
        setConflicto('Ese horario se acaba de ocupar. Elige otra hora.')
        setAlternas(fallo.horasAlternas)
        setRecarga((n) => n + 1)
      } else if (fallo instanceof ApiError) {
        setError(fallo.message)
      } else {
        setError('No pudimos registrar tu cita. Revisa tu conexión e inténtalo otra vez.')
      }
    } finally {
      setEnviando(false)
    }
  }

  function reservarOtra() {
    setCreada(null)
    setNombre('')
    setTelefono('')
    setNotas('')
    setAceptaAviso(false)
    setHoraElegida('')
    setErrores({})
    setError(null)
    setConflicto(null)
    setAlternas([])
    setFecha(hoyMazatlan())
    setRecarga((n) => n + 1)
  }

  if (!servicio) {
    return (
      <p className="max-w-md text-sm text-tinta/70">
        Elige un servicio del catálogo para empezar.
      </p>
    )
  }

  if (creada) {
    const enlace = enlaceWhatsapp(mensajeConfirmacion(creada))

    return (
      <div className="max-w-md rounded-2xl border border-verde/30 bg-white/80 p-6">
        <h2
          ref={refConfirmacion}
          tabIndex={-1}
          className="font-display text-2xl font-semibold text-verde outline-none"
        >
          ✓ Cita confirmada
        </h2>

        <p className="mt-3 text-base text-tinta">
          <span className="font-medium">{creada.servicio.nombre}</span> ·{' '}
          {fechaLarga(creada.fecha)} · {creada.hora} ({creada.duracion_min} min)
        </p>

        <p className="mt-4 text-sm text-tinta/70">Tu código de la cita</p>
        <p
          aria-label="Código de tu cita"
          className="mt-1 font-mono text-3xl font-semibold tracking-[0.3em] text-tinta"
        >
          {creada.codigo}
        </p>

        <p className="mt-4 text-sm text-tinta/70">
          Llega 5 minutos antes. Guarda tu código para consultar o cancelar.
        </p>

        {enlace && (
          <a
            href={enlace}
            target="_blank"
            rel="noreferrer noopener"
            className="mt-6 block w-full rounded-xl border border-verde px-4 py-3 text-center font-medium text-verde transition hover:bg-verde hover:text-white"
          >
            Enviar por WhatsApp
          </a>
        )}

        <button
          type="button"
          onClick={reservarOtra}
          className="mt-3 w-full rounded-xl bg-terracota px-4 py-3 font-medium text-white transition hover:opacity-90"
        >
          Reservar otra cita
        </button>
      </div>
    )
  }

  return (
    <form onSubmit={enviar} noValidate className="max-w-md">
      <p className="rounded-xl border border-arena-2 bg-white/70 px-4 py-3 text-sm text-tinta">
        Servicio: <span className="font-medium">{servicio.nombre}</span> ·{' '}
        {servicio.duracion_min} min · ${servicio.precio}
      </p>

      <div className="mt-5">
        <label htmlFor="reserva-fecha" className="block text-sm font-medium">
          Fecha
        </label>
        <input
          id="reserva-fecha"
          type="date"
          value={fecha}
          min={hoyMazatlan()}
          max={sumarDias(hoyMazatlan(), 30)}
          onChange={(evento) => setFecha(evento.target.value)}
          className="mt-1 w-full rounded-xl border border-arena-2 bg-white/70 px-3 py-2 text-tinta"
        />
      </div>

      <fieldset className="mt-5">
        <legend className="text-sm font-medium">Hora</legend>

        <div aria-live="polite" className="mt-2">
          {cargandoHoras && <p className="text-sm text-tinta/70">Buscando horarios…</p>}

          {!cargandoHoras && motivo && (
            <p className="rounded-xl border border-arena-2 bg-arena-2/50 px-3 py-2 text-sm text-tinta/80">
              {motivo}
            </p>
          )}

          {!cargandoHoras && !motivo && horas.length === 0 && (
            <p className="text-sm text-tinta/70">
              No quedan horas libres ese día. Prueba otra fecha.
            </p>
          )}
        </div>

        {!cargandoHoras && horas.length > 0 && (
          <div className="mt-2 grid grid-cols-4 gap-2">
            {horas.map((hora) => {
              const elegida = hora === horaElegida
              return (
                <button
                  key={hora}
                  type="button"
                  aria-pressed={elegida}
                  onClick={() => elegirHora(hora)}
                  className={
                    elegida
                      ? 'rounded-lg border border-terracota bg-terracota px-2 py-2 text-sm font-medium text-white'
                      : 'rounded-lg border border-arena-2 bg-white/70 px-2 py-2 text-sm transition hover:border-terracota'
                  }
                >
                  {hora}
                </button>
              )
            })}
          </div>
        )}

        {errores.hora && <p className="mt-2 text-sm text-terracota">{errores.hora}</p>}
      </fieldset>

      <div className="mt-5">
        <label htmlFor="reserva-nombre" className="block text-sm font-medium">
          Nombre
        </label>
        <input
          id="reserva-nombre"
          value={nombre}
          maxLength={60}
          required
          aria-invalid={Boolean(errores.nombre)}
          onChange={(evento) => setNombre(evento.target.value)}
          className="mt-1 w-full rounded-xl border border-arena-2 bg-white/70 px-3 py-2"
        />
        {errores.nombre && <p className="mt-1 text-sm text-terracota">{errores.nombre}</p>}
      </div>

      <div className="mt-4">
        <label htmlFor="reserva-telefono" className="block text-sm font-medium">
          Teléfono
        </label>
        <input
          id="reserva-telefono"
          inputMode="tel"
          placeholder="10 dígitos"
          value={telefono}
          required
          aria-invalid={Boolean(errores.telefono)}
          onChange={(evento) => setTelefono(evento.target.value)}
          className="mt-1 w-full rounded-xl border border-arena-2 bg-white/70 px-3 py-2"
        />
        {errores.telefono && (
          <p className="mt-1 text-sm text-terracota">{errores.telefono}</p>
        )}
      </div>

      <div className="mt-4">
        <label htmlFor="reserva-notas" className="block text-sm font-medium">
          Notas (opcional)
        </label>
        <textarea
          id="reserva-notas"
          value={notas}
          maxLength={200}
          rows={2}
          onChange={(evento) => setNotas(evento.target.value)}
          className="mt-1 w-full rounded-xl border border-arena-2 bg-white/70 px-3 py-2"
        />
      </div>

      <div className="mt-5">
        <label className="flex items-start gap-2 text-sm">
          <input
            type="checkbox"
            checked={aceptaAviso}
            onChange={(evento) => setAceptaAviso(evento.target.checked)}
            className="mt-0.5"
          />
          <span>Acepto el aviso de privacidad y el uso de mis datos para esta cita.</span>
        </label>
        {errores.aviso && <p className="mt-1 text-sm text-terracota">{errores.aviso}</p>}
      </div>

      {conflicto && (
        <div className="mt-5 rounded-xl border border-terracota/40 bg-terracota/5 p-4">
          <p className="text-sm font-medium text-terracota">{conflicto}</p>
          {alternas.length > 0 && (
            <>
              <p className="mt-2 text-sm text-tinta/80">Estas horas siguen libres:</p>
              <div className="mt-2 flex flex-wrap gap-2">
                {alternas.map((hora) => (
                  <button
                    key={hora}
                    type="button"
                    onClick={() => elegirHora(hora)}
                    className="rounded-lg border border-terracota px-3 py-1 text-sm font-medium text-terracota"
                  >
                    {hora}
                  </button>
                ))}
              </div>
            </>
          )}
        </div>
      )}

      {error && (
        <p role="alert" className="mt-5 rounded-xl bg-terracota/10 px-4 py-3 text-sm text-terracota">
          {error}
        </p>
      )}

      <div className="sticky bottom-0 z-10 mt-6 border-t border-arena-2 bg-arena/95 px-1 pb-3 pt-3 backdrop-blur sm:static sm:border-0 sm:bg-transparent sm:p-0">
        <button
          type="submit"
          disabled={enviando}
          className="w-full rounded-xl bg-terracota px-4 py-3 font-medium text-white transition hover:opacity-90 disabled:opacity-60"
        >
          {enviando ? 'Reservando…' : 'Confirmar cita'}
        </button>
      </div>
    </form>
  )
}
