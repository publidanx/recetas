import { useCallback, useEffect, useMemo, useState } from 'react'
import Confirmar from '../components/Confirmar'
import Foto from '../components/Foto'
import Icon from '../components/Icon'
import { useToast } from '../lib/toast'
import { parseIngredientes, parsePasos } from '../lib/texto'
import { registrarUso } from '../lib/uso'
import { ir } from '../hooks/useRuta'
import ModoCocina from './ModoCocina'

function Volver() {
  return (
    <a href="#/" className="inline-flex items-center gap-2 rounded-full text-sm font-medium text-muted transition hover:text-ink">
      <Icon name="arrowLeft" size={16} /> Toutes les recettes
    </a>
  )
}

export function RecetaNoEncontrada({ cargando }) {
  if (cargando) {
    return (
      <main className="mx-auto max-w-6xl px-4 pt-8 pb-24 sm:px-6" role="status" aria-label="Chargement de la recette">
        <div className="grid gap-8 lg:grid-cols-2">
          <div className="space-y-4 lg:pt-24">
            <div className="skeleton h-14 w-4/5 rounded-xl" />
            <div className="skeleton h-14 w-3/5 rounded-xl" />
          </div>
          <div className="skeleton aspect-[4/3] rounded-3xl" />
        </div>
      </main>
    )
  }
  return (
    <main className="mx-auto max-w-md px-4 py-24 text-center">
      <h1 className="font-display text-4xl font-semibold">Recette introuvable</h1>
      <p className="mt-3 text-muted">Elle a peut-être été supprimée.</p>
      <a href="#/" className="btn btn-primary mt-8">
        <Icon name="arrowLeft" size={16} /> Retour aux recettes
      </a>
    </main>
  )
}

export default function Receta({ receta, puedeEditar, onEliminar }) {
  const toast = useToast()
  const ingredientes = useMemo(() => parseIngredientes(receta.ingredientes), [receta.ingredientes])
  const pasos = useMemo(() => parsePasos(receta.pasos), [receta.pasos])
  const [marcados, setMarcados] = useState(() => new Set())
  const [confirmando, setConfirmando] = useState(false)
  const [borrando, setBorrando] = useState(false)
  const [cocinando, setCocinando] = useState(false)

  useEffect(() => {
    document.title = `${receta.nombre} · Recettier`
  }, [receta.nombre])

  useEffect(() => {
    registrarUso('recette_vue', receta.id)
  }, [receta.id])

  useEffect(() => {
    if (cocinando) registrarUso('mode_cuisine', receta.id)
  }, [cocinando, receta.id])

  const alternar = (i) =>
    setMarcados((s) => {
      const n = new Set(s)
      if (n.has(i)) n.delete(i)
      else n.add(i)
      return n
    })

  const eliminar = async () => {
    setBorrando(true)
    try {
      await onEliminar(receta.id)
      toast(`«\u00a0${receta.nombre}\u00a0» supprimée`)
      ir('/')
    } catch (e) {
      toast(e.message, 'error')
      setBorrando(false)
      setConfirmando(false)
    }
  }

  const cerrarCocina = useCallback(() => setCocinando(false), [])

  return (
    <main className="mx-auto max-w-6xl px-4 pt-8 pb-24 sm:px-6">
      <Volver />

      <header className="mt-6 grid grid-cols-1 items-end gap-8 lg:grid-cols-2 lg:gap-14">
        <div className="animate-rise overflow-hidden rounded-3xl lg:order-2">
          <Foto key={receta.imagen_url} src={receta.imagen_url} alt={receta.nombre} loading="eager" sizes="(min-width: 1152px) 524px, (min-width: 1024px) 46vw, 94vw" className="aspect-[4/3] w-full" />
        </div>
        <div className="lg:pb-4">
          <h1 className="font-display text-4xl leading-[1.02] font-semibold tracking-tight sm:text-6xl">{receta.nombre}</h1>
          {receta.autor_nombre && (
            <p className="mt-4 text-muted">
              Recette de <span className="font-semibold text-ink">{receta.autor_nombre}</span>
            </p>
          )}
          <dl className="mt-7 flex gap-10">
            <div>
              <dt className="eyebrow">Ingrédients</dt>
              <dd className="mt-1 font-display text-4xl tabular-nums">{ingredientes.length}</dd>
            </div>
            <div>
              <dt className="eyebrow">Étapes</dt>
              <dd className="mt-1 font-display text-4xl tabular-nums">{pasos.length}</dd>
            </div>
          </dl>
          <div className="mt-8 flex flex-wrap gap-3">
            <button className="btn btn-primary px-6 py-3 text-base" onClick={() => setCocinando(true)} disabled={!pasos.length}>
              <Icon name="chef" size={18} /> Commencer à cuisiner
            </button>
            {puedeEditar && (
              <>
                <a href={`#/recette/${receta.id}/modifier`} className="btn btn-ghost py-3">
                  <Icon name="pencil" size={16} /> Modifier
                </a>
                <button className="btn btn-ghost py-3 text-danger" onClick={() => setConfirmando(true)}>
                  <Icon name="trash" size={16} /> Supprimer
                </button>
              </>
            )}
          </div>
        </div>
      </header>

      <div className="mt-16 grid grid-cols-1 gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)] lg:gap-16">
        <aside className="self-start rounded-3xl border border-line bg-card p-6 sm:p-8 lg:sticky lg:top-24">
          <div className="flex items-baseline justify-between gap-4">
            <h2 className="font-display text-2xl font-semibold">Ingrédients</h2>
            {marcados.size > 0 && (
              <button className="text-sm text-muted underline-offset-4 hover:text-ink hover:underline" onClick={() => setMarcados(new Set())}>
                Tout décocher
              </button>
            )}
          </div>
          {ingredientes.length ? (
            <>
              <p className="mt-1 text-sm text-muted">
                {marcados.size} sur {ingredientes.length} {ingredientes.length > 1 ? 'préparés' : 'préparé'}
              </p>
              <ul className="mt-4 divide-y divide-line">
                {ingredientes.map((ing, i) => (
                  <li key={i}>
                    <label className="flex cursor-pointer items-start gap-3 py-3">
                      <input type="checkbox" className="peer sr-only" checked={marcados.has(i)} onChange={() => alternar(i)} />
                      <span className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-md border-2 border-line text-transparent transition peer-checked:border-herb peer-checked:bg-herb peer-checked:text-paper peer-focus-visible:ring-2 peer-focus-visible:ring-accent">
                        <Icon name="check" size={13} strokeWidth={3} />
                      </span>
                      <span className="leading-snug transition peer-checked:text-muted peer-checked:line-through">{ing}</span>
                    </label>
                  </li>
                ))}
              </ul>
            </>
          ) : (
            <p className="mt-3 text-muted">Aucun ingrédient indiqué.</p>
          )}
        </aside>

        <section>
          <h2 className="font-display text-3xl font-semibold">Préparation</h2>
          {pasos.length ? (
            <ol className="mt-8 space-y-9">
              {pasos.map((p, i) => (
                <li key={i} className="grid grid-cols-[3rem_1fr] gap-4 sm:grid-cols-[4rem_1fr]">
                  <span className="font-display text-4xl leading-none font-light text-accent tabular-nums">
                    {String(i + 1).padStart(2, '0')}
                  </span>
                  <p className="pt-1 text-lg leading-relaxed">{p}</p>
                </li>
              ))}
            </ol>
          ) : (
            <p className="mt-4 text-muted">Pas encore d’étapes.{puedeEditar && ' Ajoutez-les avec «\u00a0Modifier\u00a0».'}</p>
          )}
        </section>
      </div>

      <Confirmar
        abierto={confirmando}
        titulo="Supprimer cette recette&nbsp;?"
        texto={`«\u00a0${receta.nombre}\u00a0» sera supprimée définitivement.`}
        ocupado={borrando}
        onConfirmar={eliminar}
        onCancelar={() => setConfirmando(false)}
      />

      {cocinando && <ModoCocina nombre={receta.nombre} pasos={pasos} ingredientes={ingredientes} onCerrar={cerrarCocina} />}
    </main>
  )
}
