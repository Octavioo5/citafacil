export default function App() {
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

        <div className="mt-10 rounded-xl border border-arena-2 bg-white/60 p-6">
          <p className="text-sm text-tinta/70">
            Esqueleto listo. Las historias se implementan por ticket desde Linear.
          </p>
        </div>
      </main>
    </div>
  )
}
