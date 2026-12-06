import { useCallback, useEffect, useMemo, useState } from 'react'
import Confirmar from '../components/Confirmar'
import Foto from '../components/Foto'
import Icon from '../components/Icon'
import { useToast } from '../lib/toast'
import { parseIngredientes, parsePasos } from '../lib/texto'
import { ir } from '../hooks/useRuta'
import ModoCocina from './ModoCocina'

function Volver() {
  return (
    <a href="#/" className="inline-flex items-center gap-2 rounded-full text-sm font-medium text-muted transition hover:text-ink">
      <Icon name="arrowLeft" size={16} /> Todas las recetas
    </a>
  )
}

export function RecetaNoEncontrada({ cargando }) {
  if (cargando) {
    return (
      <main className="mx-auto max-w-6xl px-4 pt-8 pb-24 sm:px-6" role="status" aria-label="Cargando receta">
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
      <h1 className="font-display text-4xl font-semibold">No encontramos esta receta</h1>
      <p className="mt-3 text-muted">Puede que se haya eliminado.</p>
      <a href="#/" className="btn btn-primary mt-8">
        <Icon name="arrowLeft" size={16} /> Volver al recetario
      </a>
    </main>
  )
}

export default function Receta({ receta, esAutor, onEliminar }) {
  const toast = useToast()
  const ingredientes = useMemo(() => parseIngredientes(receta.ingredientes), [receta.ingredientes])
  const pasos = useMemo(() => parsePasos(receta.pasos), [receta.pasos])
  const [marcados, setMarcados] = useState(() => new Set())
  const [confirmando, setConfirmando] = useState(false)
  const [borrando, setBorrando] = useState(false)
  const [cocinando, setCocinando] = useState(false)

  useEffect(() => {
    document.title = `${receta.nombre} · Recetario`
  }, [receta.nombre])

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
      toast(`«${receta.nombre}» eliminada`)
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

      <header className="mt-6 grid items-end gap-8 lg:grid-cols-2 lg:gap-14">
        <div className="animate-rise overflow-hidden rounded-3xl lg:order-2">
          <Foto key={receta.imagen_url} src={receta.imagen_url} alt={receta.nombre} loading="eager" className="aspect-[4/3] w-full" />
        </div>
        <div className="lg:pb-4">
          <h1 className="font-display text-4xl leading-[1.02] font-semibold tracking-tight sm:text-6xl">{receta.nombre}</h1>
          {receta.autor_nombre && (
            <p className="mt-4 text-muted">
              Receta de <span className="font-semibold text-ink">{receta.autor_nombre}</span>
            </p>
          )}
          <dl className="mt-7 flex gap-10">
            <div>
              <dt className="eyebrow">Ingredientes</dt>
              <dd className="mt-1 font-display text-4xl tabular-nums">{ingredientes.length}</dd>
            </div>
            <div>
              <dt className="eyebrow">Pasos</dt>
              <dd className="mt-1 font-display text-4xl tabular-nums">{pasos.length}</dd>
            </div>
          </dl>
          <div className="mt-8 flex flex-wrap gap-3">
            <button className="btn btn-primary px-6 py-3 text-base" onClick={() => setCocinando(true)} disabled={!pasos.length}>
              <Icon name="chef" size={18} /> Empezar a cocinar
            </button>
            {esAutor && (
              <>
                <a href={`#/receta/${receta.id}/editar`} className="btn btn-ghost py-3">
                  <Icon name="pencil" size={16} /> Editar
                </a>
                <button className="btn btn-ghost py-3 text-danger" onClick={() => setConfirmando(true)}>
                  <Icon name="trash" size={16} /> Eliminar
                </button>
              </>
            )}
          </div>
        </div>
      </header>

      <div className="mt-16 grid gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)] lg:gap-16">
        <aside className="self-start rounded-3xl border border-line bg-card p-6 sm:p-8 lg:sticky lg:top-24">
          <div className="flex items-baseline justify-between gap-4">
            <h2 className="font-display text-2xl font-semibold">Ingredientes</h2>
            {marcados.size > 0 && (
              <button className="text-sm text-muted underline-offset-4 hover:text-ink hover:underline" onClick={() => setMarcados(new Set())}>
                Desmarcar
              </button>
            )}
          </div>
          {ingredientes.length ? (
            <>
              <p className="mt-1 text-sm text-muted">
                {marcados.size} de {ingredientes.length} preparados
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
            <p className="mt-3 text-muted">Sin ingredientes apuntados.</p>
          )}
        </aside>

        <section>
          <h2 className="font-display text-3xl font-semibold">Preparación</h2>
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
            <p className="mt-4 text-muted">Todavía no hay pasos.{esAutor && ' Puedes añadirlos desde Editar.'}</p>
          )}
        </section>
      </div>

      <Confirmar
        abierto={confirmando}
        titulo="¿Eliminar esta receta?"
        texto={`«${receta.nombre}» se borrará para siempre.`}
        ocupado={borrando}
        onConfirmar={eliminar}
        onCancelar={() => setConfirmando(false)}
      />

      {cocinando && <ModoCocina nombre={receta.nombre} pasos={pasos} ingredientes={ingredientes} onCerrar={cerrarCocina} />}
    </main>
  )
}
