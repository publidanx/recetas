import { useEffect, useRef, useState } from 'react'
import Icon from '../components/Icon'
import { prepararFoto } from '../lib/api'
import { useToast } from '../lib/toast'
import { parseIngredientes, parsePasos } from '../lib/texto'
import { ir } from '../hooks/useRuta'

export default function FormReceta({ receta, onGuardar }) {
  const editando = Boolean(receta)
  const toast = useToast()
  const [nombre, setNombre] = useState(receta?.nombre ?? '')
  const [ingredientes, setIngredientes] = useState(receta?.ingredientes ?? '')
  const [pasos, setPasos] = useState(receta?.pasos ?? '')
  const [foto, setFoto] = useState(null)
  const [preview, setPreview] = useState(receta?.imagen_url ?? null)
  const [arrastrando, setArrastrando] = useState(false)
  const [guardando, setGuardando] = useState(false)
  const [preparando, setPreparando] = useState(false)
  const [errores, setErrores] = useState({})
  const urlLocal = useRef(null)

  useEffect(() => {
    document.title = `${editando ? 'Modifier la recette' : 'Nouvelle recette'} · Recettier`
    return () => urlLocal.current && URL.revokeObjectURL(urlLocal.current)
  }, [editando])

  // La foto se ajusta nada más elegirla: la vista previa y la subida usan ya la versión ligera.
  const elegirFoto = async (original) => {
    if (!original) return
    setPreparando(true)
    setErrores((e) => ({ ...e, foto: undefined }))
    try {
      const file = await prepararFoto(original)
      if (urlLocal.current) URL.revokeObjectURL(urlLocal.current)
      urlLocal.current = URL.createObjectURL(file)
      setFoto(file)
      setPreview(urlLocal.current)
    } catch (err) {
      setErrores((e) => ({ ...e, foto: err.message }))
    } finally {
      setPreparando(false)
    }
  }

  const enviar = async (e) => {
    e.preventDefault()
    const errs = {}
    if (!nombre.trim()) errs.nombre = 'Donnez un nom à la recette.'
    if (!editando && !foto) errs.foto = 'Ajoutez une photo du plat.'
    setErrores(errs)
    if (Object.keys(errs).length || preparando) return

    setGuardando(true)
    try {
      const guardada = await onGuardar({ nombre: nombre.trim(), ingredientes, pasos, foto })
      toast(editando ? 'Modifications enregistrées' : 'Recette enregistrée\u00a0!')
      ir(`/recette/${guardada.id}`)
    } catch (err) {
      toast(err.message, 'error')
      setGuardando(false)
    }
  }

  const nIng = parseIngredientes(ingredientes).length
  const nPasos = parsePasos(pasos).length
  const volver = editando ? `#/recette/${receta.id}` : '#/'

  return (
    <main className="mx-auto max-w-6xl px-4 pt-8 pb-24 sm:px-6">
      <a href={volver} className="inline-flex items-center gap-2 text-sm font-medium text-muted transition hover:text-ink">
        <Icon name="arrowLeft" size={16} /> {editando ? 'Retour à la recette' : 'Retour'}
      </a>
      <h1 className="mt-6 font-display text-4xl font-semibold tracking-tight sm:text-6xl">
        {editando ? 'Modifier la recette' : 'Nouvelle recette'}
      </h1>

      <form onSubmit={enviar} noValidate className="mt-10 grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)] lg:gap-14">
        {/* Foto */}
        <div className="lg:sticky lg:top-24 lg:self-start">
          <label
            onDragOver={(e) => {
              e.preventDefault()
              setArrastrando(true)
            }}
            onDragLeave={() => setArrastrando(false)}
            onDrop={(e) => {
              e.preventDefault()
              setArrastrando(false)
              elegirFoto(e.dataTransfer.files?.[0])
            }}
            className={`group relative block aspect-[4/3] cursor-pointer overflow-hidden rounded-3xl border-2 border-dashed transition ${
              arrastrando ? 'border-accent bg-accent-soft' : errores.foto ? 'border-danger' : 'border-line bg-card hover:border-accent/50'
            } ${preview ? 'border-solid border-transparent' : ''}`}
          >
            <input
              type="file"
              accept="image/*"
              className="sr-only"
              disabled={preparando}
              onChange={(e) => {
                elegirFoto(e.target.files?.[0])
                e.target.value = '' // permite volver a elegir el mismo archivo
              }}
            />
            {preparando && (
              <span className="absolute inset-0 z-10 flex items-center justify-center gap-2 bg-card/80 text-sm font-semibold backdrop-blur-sm">
                <Icon name="refresh" size={16} className="animate-spin" /> Optimisation de la photo…
              </span>
            )}
            {preview ? (
              <>
                <img src={preview} alt="Aperçu du plat" className="h-full w-full object-cover" />
                <span className="absolute inset-x-3 bottom-3 inline-flex items-center justify-center gap-2 rounded-full bg-black/55 px-4 py-2 text-sm font-semibold text-white backdrop-blur transition group-hover:bg-black/70">
                  <Icon name="camera" size={16} /> Changer la photo
                </span>
              </>
            ) : (
              <span className="flex h-full flex-col items-center justify-center gap-3 p-6 text-center">
                <span className="grid size-14 place-items-center rounded-full bg-accent-soft text-accent">
                  <Icon name="camera" size={24} />
                </span>
                <span className="font-semibold">Ajoutez une photo du plat</span>
                <span className="text-sm text-muted">Cliquez ou déposez une image ici</span>
              </span>
            )}
          </label>
          {errores.foto && <p className="mt-2 text-sm text-danger">{errores.foto}</p>}
        </div>

        {/* Campos */}
        <div className="space-y-7">
          <div>
            <label htmlFor="nombre" className="eyebrow">
              Nom
            </label>
            <input
              id="nombre"
              value={nombre}
              onChange={(e) => setNombre(e.target.value)}
              placeholder="La tarte aux pommes de Mamie"
              aria-invalid={Boolean(errores.nombre)}
              className={`field mt-2 font-display text-2xl ${errores.nombre ? 'border-danger' : ''}`}
            />
            {errores.nombre && <p className="mt-2 text-sm text-danger">{errores.nombre}</p>}
          </div>

          <div>
            <div className="flex items-baseline justify-between">
              <label htmlFor="ingredientes" className="eyebrow">
                Ingrédients
              </label>
              <span className="text-xs text-muted">{nIng ? `${nIng} ingrédient${nIng > 1 ? 's' : ''}` : 'Un par ligne'}</span>
            </div>
            <textarea
              id="ingredientes"
              value={ingredientes}
              onChange={(e) => setIngredientes(e.target.value)}
              rows={7}
              placeholder={'200 g de farine\n3 œufs\n1 pincée de sel'}
              className="field mt-2 resize-y leading-relaxed"
            />
          </div>

          <div>
            <div className="flex items-baseline justify-between">
              <label htmlFor="pasos" className="eyebrow">
                Préparation
              </label>
              <span className="text-xs text-muted">{nPasos ? `${nPasos} étape${nPasos > 1 ? 's' : ''}` : 'Une étape par ligne'}</span>
            </div>
            <textarea
              id="pasos"
              value={pasos}
              onChange={(e) => setPasos(e.target.value)}
              rows={10}
              placeholder={'Préchauffer le four à 180 °C.\nMélanger la farine et les œufs.\nEnfourner 25 minutes.'}
              className="field mt-2 resize-y leading-relaxed"
            />
          </div>

          <div className="flex flex-col-reverse gap-3 border-t border-line pt-7 sm:flex-row sm:justify-end">
            <a href={volver} className="btn btn-ghost py-3">
              Annuler
            </a>
            <button type="submit" className="btn btn-primary px-8 py-3 text-base" disabled={guardando || preparando}>
              {guardando ? (
                <>
                  <Icon name="refresh" size={16} className="animate-spin" /> Enregistrement…
                </>
              ) : (
                <>
                  <Icon name="check" size={18} /> {editando ? 'Enregistrer les modifications' : 'Enregistrer la recette'}
                </>
              )}
            </button>
          </div>
        </div>
      </form>
    </main>
  )
}
