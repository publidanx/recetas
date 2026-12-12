import { useEffect, useState } from 'react'
import Icon from '../components/Icon'

export default function ModoCocina({ nombre, pasos, ingredientes, onCerrar }) {
  const [paso, setPaso] = useState(0)
  const [verIngredientes, setVerIngredientes] = useState(false)
  const total = pasos.length
  const ultimo = paso === total - 1

  // Teclado: flechas para avanzar, Esc para salir
  useEffect(() => {
    const alPulsar = (e) => {
      if (e.key === 'Escape') onCerrar()
      if (e.key === 'ArrowRight') setPaso((p) => Math.min(total - 1, p + 1))
      if (e.key === 'ArrowLeft') setPaso((p) => Math.max(0, p - 1))
    }
    window.addEventListener('keydown', alPulsar)
    return () => window.removeEventListener('keydown', alPulsar)
  }, [total, onCerrar])

  // Pantalla siempre encendida mientras cocinas (si el navegador lo permite)
  useEffect(() => {
    let lock
    navigator.wakeLock
      ?.request('screen')
      .then((l) => (lock = l))
      .catch(() => {})
    const overflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      lock?.release().catch(() => {})
      document.body.style.overflow = overflow
    }
  }, [])

  return (
    <div role="dialog" aria-modal="true" aria-label={`Mode cuisine\u00a0: ${nombre}`} className="fixed inset-0 z-50 flex flex-col bg-paper">
      <div className="flex items-center justify-between gap-4 border-b border-line px-4 py-3 sm:px-8">
        <div className="min-w-0">
          <p className="eyebrow">Mode cuisine</p>
          <p className="truncate font-display text-lg font-semibold">{nombre}</p>
        </div>
        <div className="flex shrink-0 gap-2">
          {ingredientes.length > 0 && (
            <button
              className="btn btn-ghost px-4"
              onClick={() => setVerIngredientes((v) => !v)}
              aria-expanded={verIngredientes}
            >
              <Icon name="list" size={18} /> <span className="hidden sm:inline">Ingrédients</span>
            </button>
          )}
          <button className="btn btn-ghost px-3" onClick={onCerrar} aria-label="Quitter le mode cuisine">
            <Icon name="x" size={18} />
          </button>
        </div>
      </div>

      <div className="h-1 bg-line">
        <div className="h-full bg-accent transition-all duration-500" style={{ width: `${((paso + 1) / total) * 100}%` }} />
      </div>

      <div className="relative flex min-h-0 flex-1">
        <div className="flex flex-1 items-center overflow-y-auto px-6 py-10 sm:px-16">
          <div key={paso} className="animate-rise mx-auto w-full max-w-3xl">
            <p className="font-display text-7xl font-light text-accent tabular-nums sm:text-8xl">
              {String(paso + 1).padStart(2, '0')}
              <span className="text-2xl text-muted sm:text-3xl"> / {String(total).padStart(2, '0')}</span>
            </p>
            <p className="mt-8 font-display text-2xl leading-snug sm:text-4xl sm:leading-tight">{pasos[paso]}</p>
          </div>
        </div>

        {verIngredientes && (
          <aside className="animate-rise absolute inset-y-0 right-0 w-full max-w-sm overflow-y-auto border-l border-line bg-card p-6 shadow-2xl">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-2xl font-semibold">Ingrédients</h2>
              <button className="btn btn-ghost px-3" onClick={() => setVerIngredientes(false)} aria-label="Fermer les ingrédients">
                <Icon name="x" size={16} />
              </button>
            </div>
            <ul className="mt-4 divide-y divide-line">
              {ingredientes.map((ing, i) => (
                <li key={i} className="py-3">
                  {ing}
                </li>
              ))}
            </ul>
          </aside>
        )}
      </div>

      <div className="flex gap-3 border-t border-line px-4 py-4 pb-[max(1rem,env(safe-area-inset-bottom))] sm:px-8">
        <button
          className="btn btn-ghost flex-1 py-4 text-base sm:flex-none sm:px-8"
          onClick={() => setPaso((p) => p - 1)}
          disabled={paso === 0}
        >
          <Icon name="chevronLeft" /> Précédent
        </button>
        <button
          className="btn btn-primary flex-[2] py-4 text-base sm:ml-auto sm:flex-none sm:px-10"
          onClick={() => (ultimo ? onCerrar() : setPaso((p) => p + 1))}
        >
          {ultimo ? (
            <>
              C’est prêt&nbsp;! <Icon name="check" />
            </>
          ) : (
            <>
              Suivant <Icon name="chevronRight" />
            </>
          )}
        </button>
      </div>
    </div>
  )
}
