import { useEffect, useMemo, useState } from 'react'
import Foto from '../components/Foto'
import Icon from '../components/Icon'
import { AvisoConexion, EsqueletoInicio, EstadoError, EstadoVacio } from '../components/Estados'
import { normalizar, parseIngredientes, parsePasos } from '../lib/texto'

function resumen(r) {
  const ni = parseIngredientes(r.ingredientes).length
  const np = parsePasos(r.pasos).length
  return [ni && `${ni} ingrédient${ni > 1 ? 's' : ''}`, np && `${np} étape${np > 1 ? 's' : ''}`].filter(Boolean).join(' · ') || 'Pas encore de détails'
}

function Destacada({ receta }) {
  const ingredientes = parseIngredientes(receta.ingredientes)
  const visibles = ingredientes.slice(0, 6)
  return (
    <a
      href={`#/recette/${receta.id}`}
      className="group animate-rise grid grid-cols-1 items-center gap-6 rounded-3xl border border-line bg-card p-3 shadow-sm transition hover:shadow-xl md:grid-cols-5 md:gap-10 md:p-4"
    >
      <div className="min-w-0 overflow-hidden rounded-2xl md:col-span-3">
        <Foto
          src={receta.imagen_url}
          alt={receta.nombre}
          loading="eager"
          sizes="(min-width: 1152px) 640px, (min-width: 768px) 58vw, 94vw"
          className="aspect-[4/3] w-full transition duration-700 group-hover:scale-[1.03] md:aspect-[16/11]"
        />
      </div>
      <div className="min-w-0 px-3 pb-5 md:col-span-2 md:p-0 md:pr-6">
        <span className="inline-flex rounded-full bg-herb-soft px-3 py-1 text-xs font-semibold tracking-wider text-herb uppercase">
          La plus récente
        </span>
        <h2 className="mt-4 font-display text-3xl leading-[1.05] font-semibold sm:text-5xl">{receta.nombre}</h2>
        {visibles.length > 0 && (
          <ul className="mt-5 flex flex-wrap gap-2">
            {visibles.map((ing, i) => (
              <li key={i} className="max-w-full truncate rounded-full border border-line px-3 py-1 text-sm text-muted">
                {ing}
              </li>
            ))}
            {ingredientes.length > visibles.length && (
              <li className="rounded-full px-2 py-1 text-sm text-muted">+{ingredientes.length - visibles.length}</li>
            )}
          </ul>
        )}
        <span className="mt-7 inline-flex items-center gap-2 font-semibold text-accent">
          Voir la recette <Icon name="arrowRight" size={18} className="transition group-hover:translate-x-1" />
        </span>
      </div>
    </a>
  )
}

function Tarjeta({ receta, indice }) {
  return (
    <a
      href={`#/recette/${receta.id}`}
      className="group animate-rise block rounded-2xl"
      style={{ animationDelay: `${Math.min(indice, 8) * 60}ms` }}
    >
      <div className="overflow-hidden rounded-2xl bg-line">
        <Foto
          src={receta.imagen_url}
          alt={receta.nombre}
          sizes="(min-width: 1152px) 352px, (min-width: 1024px) 31vw, (min-width: 640px) 46vw, 92vw"
          className="aspect-[4/3] w-full transition duration-700 group-hover:scale-[1.04]"
        />
      </div>
      <h3 className="mt-4 font-display text-2xl leading-tight font-semibold transition group-hover:text-accent">
        {receta.nombre}
      </h3>
      <p className="mt-1 text-sm text-muted">
        {receta.autor_nombre && <>Par {receta.autor_nombre} · </>}
        {resumen(receta)}
      </p>
    </a>
  )
}

export default function Inicio({ recetas, estado, error, desdeCache, recargar }) {
  const [busqueda, setBusqueda] = useState('')

  useEffect(() => {
    document.title = 'Recettier'
  }, [])

  const filtradas = useMemo(() => {
    const q = normalizar(busqueda.trim())
    if (!q) return recetas
    return recetas.filter((r) => normalizar(r.nombre).includes(q) || normalizar(r.ingredientes).includes(q))
  }, [recetas, busqueda])

  const hayRecetas = recetas.length > 0
  const buscando = busqueda.trim().length > 0
  const [destacada, ...resto] = filtradas

  let contenido
  if (!hayRecetas && estado === 'cargando') contenido = <EsqueletoInicio />
  else if (!hayRecetas && estado === 'error') contenido = <EstadoError mensaje={error?.message} onReintentar={recargar} />
  else if (!hayRecetas) contenido = <EstadoVacio />
  else if (buscando && filtradas.length === 0)
    contenido = (
      <div className="py-16 text-center">
        <p className="font-display text-2xl">Aucun résultat pour «&nbsp;{busqueda.trim()}&nbsp;»</p>
        <p className="mt-2 text-muted">Essayez un autre plat ou un ingrédient.</p>
      </div>
    )
  else
    contenido = (
      <>
        {!buscando && <Destacada receta={destacada} />}
        {(buscando ? filtradas : resto).length > 0 && (
          <section className={buscando ? '' : 'mt-16'}>
            {!buscando && <h2 className="eyebrow mb-6">Toutes les recettes</h2>}
            <div className="grid grid-cols-1 gap-x-6 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
              {(buscando ? filtradas : resto).map((r, i) => (
                <Tarjeta key={r.id} receta={r} indice={i} />
              ))}
            </div>
          </section>
        )}
      </>
    )

  return (
    <main className="mx-auto max-w-6xl px-4 pb-24 sm:px-6">
      <section className="pt-10 pb-10 sm:pt-16 sm:pb-14">
        <p className="eyebrow">
          Carnet de cuisine
          {hayRecetas && ` · ${recetas.length} ${recetas.length === 1 ? 'recette' : 'recettes'}`}
          {hayRecetas && estado === 'cargando' && ' · mise à jour…'}
        </p>
        <h1 className="mt-4 max-w-3xl font-display text-5xl leading-[0.98] font-semibold tracking-tight sm:text-7xl">
          Recettes maison, <em className="font-normal text-accent italic">bien gardées.</em>
        </h1>
        <label className="relative mt-9 block max-w-xl">
          <span className="sr-only">Rechercher une recette</span>
          <Icon name="search" className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-muted" />
          <input
            type="search"
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
            placeholder="Cherchez un plat ou un ingrédient…"
            className="field rounded-full py-3.5 pl-12"
          />
        </label>
      </section>

      {hayRecetas && desdeCache && estado !== 'listo' && (
        <div className="mb-8">
          <AvisoConexion onReintentar={recargar} cargando={estado === 'cargando'} />
        </div>
      )}

      {contenido}
    </main>
  )
}
