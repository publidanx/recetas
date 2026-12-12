import { useEffect, useRef } from 'react'

export default function Confirmar({ abierto, titulo, texto, accion = 'Supprimer', enCurso = 'Suppression…', peligro = true, ocupado, onConfirmar, onCancelar }) {
  const ref = useRef(null)

  useEffect(() => {
    const d = ref.current
    if (!d) return
    if (abierto && !d.open) d.showModal()
    if (!abierto && d.open) d.close()
  }, [abierto])

  return (
    <dialog
      ref={ref}
      onCancel={(e) => {
        e.preventDefault()
        if (!ocupado) onCancelar()
      }}
      onClick={(e) => {
        if (e.target === ref.current && !ocupado) onCancelar()
      }}
      className="m-auto w-[min(92vw,420px)] rounded-3xl bg-card p-0 text-ink shadow-2xl backdrop:bg-black/50 backdrop:backdrop-blur-sm"
    >
      <div className="p-6 sm:p-7">
        <h2 className="font-display text-2xl font-semibold">{titulo}</h2>
        <p className="mt-2 leading-relaxed text-muted">{texto}</p>
        <div className="mt-7 flex justify-end gap-3">
          <button type="button" className="btn btn-ghost" onClick={onCancelar} disabled={ocupado}>
            Annuler
          </button>
          <button type="button" className={`btn ${peligro ? 'btn-danger' : 'btn-primary'}`} onClick={onConfirmar} disabled={ocupado}>
            {ocupado ? enCurso : accion}
          </button>
        </div>
      </div>
    </dialog>
  )
}
