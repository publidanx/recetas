import Icon from './Icon'

export function AvisoConexion({ onReintentar, cargando }) {
  return (
    <div className="flex flex-col gap-3 rounded-2xl border border-accent/25 bg-accent-soft px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex items-start gap-3">
        <Icon name="cloudOff" className="mt-0.5 text-accent" />
        <p className="text-sm leading-relaxed">
          <strong className="font-semibold">Sin conexión con el servidor.</strong>{' '}
          <span className="text-muted">Estás viendo la última copia guardada en este dispositivo.</span>
        </p>
      </div>
      <button className="btn btn-ghost self-start sm:self-auto" onClick={onReintentar} disabled={cargando}>
        <Icon name="refresh" size={16} className={cargando ? 'animate-spin' : ''} />
        {cargando ? 'Conectando…' : 'Reintentar'}
      </button>
    </div>
  )
}

export function EstadoError({ mensaje, onReintentar }) {
  return (
    <div className="mx-auto max-w-md py-20 text-center">
      <span className="mx-auto grid size-16 place-items-center rounded-full bg-accent-soft text-accent">
        <Icon name="cloudOff" size={28} />
      </span>
      <h2 className="mt-6 font-display text-3xl font-semibold">No hemos podido conectar</h2>
      <p className="mt-3 leading-relaxed text-muted">
        {mensaje || 'El servidor de recetas no responde.'} A veces tarda en despertar: prueba de nuevo en unos segundos.
      </p>
      <button className="btn btn-primary mt-8" onClick={onReintentar}>
        <Icon name="refresh" size={16} /> Reintentar
      </button>
    </div>
  )
}

export function EstadoVacio() {
  return (
    <div className="mx-auto max-w-md py-20 text-center">
      <span className="mx-auto grid size-16 place-items-center rounded-full bg-herb-soft text-herb">
        <Icon name="chef" size={28} />
      </span>
      <h2 className="mt-6 font-display text-3xl font-semibold">Tu recetario está vacío</h2>
      <p className="mt-3 text-muted">Empieza por ese plato que siempre te piden.</p>
      <a href="#/nueva" className="btn btn-primary mt-8">
        <Icon name="plus" size={16} /> Añadir la primera receta
      </a>
    </div>
  )
}

export function EsqueletoTarjeta() {
  return (
    <div aria-hidden="true">
      <div className="skeleton aspect-[4/3] rounded-2xl" />
      <div className="skeleton mt-4 h-6 w-3/4 rounded-lg" />
      <div className="skeleton mt-2 h-4 w-1/3 rounded-lg" />
    </div>
  )
}

export function EsqueletoInicio() {
  return (
    <div role="status" aria-label="Cargando recetas">
      <div className="grid gap-6 rounded-3xl border border-line bg-card p-3 md:grid-cols-5 md:gap-10 md:p-4">
        <div className="skeleton aspect-[4/3] rounded-2xl md:col-span-3 md:aspect-[16/11]" />
        <div className="space-y-4 p-3 md:col-span-2 md:self-center md:p-0">
          <div className="skeleton h-6 w-28 rounded-full" />
          <div className="skeleton h-12 w-4/5 rounded-xl" />
          <div className="skeleton h-4 w-2/3 rounded-lg" />
        </div>
      </div>
      <div className="mt-14 grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
        <EsqueletoTarjeta />
        <EsqueletoTarjeta />
        <EsqueletoTarjeta />
      </div>
    </div>
  )
}
