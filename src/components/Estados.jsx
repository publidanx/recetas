import Icon from './Icon'

export function AvisoConexion({ onReintentar, cargando }) {
  return (
    <div className="flex flex-col gap-3 rounded-2xl border border-accent/25 bg-accent-soft px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex items-start gap-3">
        <Icon name="cloudOff" className="mt-0.5 text-accent" />
        <p className="text-sm leading-relaxed">
          <strong className="font-semibold">Connexion au serveur impossible.</strong>{' '}
          <span className="text-muted">Vous consultez la dernière copie enregistrée sur cet appareil.</span>
        </p>
      </div>
      <button className="btn btn-ghost self-start sm:self-auto" onClick={onReintentar} disabled={cargando}>
        <Icon name="refresh" size={16} className={cargando ? 'animate-spin' : ''} />
        {cargando ? 'Connexion…' : 'Réessayer'}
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
      <h2 className="mt-6 font-display text-3xl font-semibold">Connexion impossible</h2>
      <p className="mt-3 leading-relaxed text-muted">
        {mensaje || 'Le serveur de recettes ne répond pas.'} Il met parfois un moment à se réveiller&nbsp;: réessayez dans quelques secondes.
      </p>
      <button className="btn btn-primary mt-8" onClick={onReintentar}>
        <Icon name="refresh" size={16} /> Réessayer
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
      <h2 className="mt-6 font-display text-3xl font-semibold">Votre recettier est vide</h2>
      <p className="mt-3 text-muted">Commencez par le plat qu’on vous réclame toujours.</p>
      <a href="#/nouvelle" className="btn btn-primary mt-8">
        <Icon name="plus" size={16} /> Ajouter la première recette
      </a>
    </div>
  )
}

export function CuentaSuspendida() {
  return (
    <main className="mx-auto max-w-md px-4 py-20 text-center">
      <span className="mx-auto grid size-16 place-items-center rounded-full bg-accent-soft text-accent">
        <Icon name="alert" size={28} />
      </span>
      <h1 className="mt-6 font-display text-3xl font-semibold">Votre compte est suspendu</h1>
      <p className="mt-3 text-muted">Vous pouvez toujours consulter les recettes, mais pas en publier ni en modifier.</p>
      <a href="#/" className="btn btn-primary mt-8">
        Voir les recettes
      </a>
    </main>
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
    <div role="status" aria-label="Chargement des recettes">
      <div className="grid grid-cols-1 gap-6 rounded-3xl border border-line bg-card p-3 md:grid-cols-5 md:gap-10 md:p-4">
        <div className="skeleton aspect-[4/3] rounded-2xl md:col-span-3 md:aspect-[16/11]" />
        <div className="space-y-4 p-3 md:col-span-2 md:self-center md:p-0">
          <div className="skeleton h-6 w-28 rounded-full" />
          <div className="skeleton h-12 w-4/5 rounded-xl" />
          <div className="skeleton h-4 w-2/3 rounded-lg" />
        </div>
      </div>
      <div className="mt-14 grid grid-cols-1 gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
        <EsqueletoTarjeta />
        <EsqueletoTarjeta />
        <EsqueletoTarjeta />
      </div>
    </div>
  )
}
