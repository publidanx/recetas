import { useEffect, useRef, useState } from 'react'
import Icon from '../components/Icon'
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
  const [errores, setErrores] = useState({})
  const urlLocal = useRef(null)

  useEffect(() => {
    document.title = `${editando ? 'Editar receta' : 'Nueva receta'} · Recetario`
    return () => urlLocal.current && URL.revokeObjectURL(urlLocal.current)
  }, [editando])

  const elegirFoto = (file) => {
    if (!file) return
    if (!file.type.startsWith('image/')) {
      setErrores((e) => ({ ...e, foto: 'Ese archivo no es una imagen.' }))
      return
    }
    if (urlLocal.current) URL.revokeObjectURL(urlLocal.current)
    urlLocal.current = URL.createObjectURL(file)
    setFoto(file)
    setPreview(urlLocal.current)
    setErrores((e) => ({ ...e, foto: undefined }))
  }

  const enviar = async (e) => {
    e.preventDefault()
    const errs = {}
    if (!nombre.trim()) errs.nombre = 'Ponle un nombre a la receta.'
    if (!editando && !foto) errs.foto = 'Añade una foto del plato.'
    setErrores(errs)
    if (Object.keys(errs).length) return

    setGuardando(true)
    try {
      const guardada = await onGuardar({ nombre: nombre.trim(), ingredientes, pasos, foto })
      toast(editando ? 'Cambios guardados' : '¡Receta guardada!')
      ir(`/receta/${guardada.id}`)
    } catch (err) {
      toast(err.message, 'error')
      setGuardando(false)
    }
  }

  const nIng = parseIngredientes(ingredientes).length
  const nPasos = parsePasos(pasos).length
  const volver = editando ? `#/receta/${receta.id}` : '#/'

  return (
    <main className="mx-auto max-w-6xl px-4 pt-8 pb-24 sm:px-6">
      <a href={volver} className="inline-flex items-center gap-2 text-sm font-medium text-muted transition hover:text-ink">
        <Icon name="arrowLeft" size={16} /> {editando ? 'Volver a la receta' : 'Volver'}
      </a>
      <h1 className="mt-6 font-display text-4xl font-semibold tracking-tight sm:text-6xl">
        {editando ? 'Editar receta' : 'Nueva receta'}
      </h1>

      <form onSubmit={enviar} noValidate className="mt-10 grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)] lg:gap-14">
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
            <input type="file" accept="image/*" className="sr-only" onChange={(e) => elegirFoto(e.target.files?.[0])} />
            {preview ? (
              <>
                <img src={preview} alt="Vista previa del plato" className="h-full w-full object-cover" />
                <span className="absolute inset-x-3 bottom-3 inline-flex items-center justify-center gap-2 rounded-full bg-black/55 px-4 py-2 text-sm font-semibold text-white backdrop-blur transition group-hover:bg-black/70">
                  <Icon name="camera" size={16} /> Cambiar foto
                </span>
              </>
            ) : (
              <span className="flex h-full flex-col items-center justify-center gap-3 p-6 text-center">
                <span className="grid size-14 place-items-center rounded-full bg-accent-soft text-accent">
                  <Icon name="camera" size={24} />
                </span>
                <span className="font-semibold">Añade una foto del plato</span>
                <span className="text-sm text-muted">Pulsa o arrastra una imagen aquí</span>
              </span>
            )}
          </label>
          {errores.foto && <p className="mt-2 text-sm text-danger">{errores.foto}</p>}
        </div>

        {/* Campos */}
        <div className="space-y-7">
          <div>
            <label htmlFor="nombre" className="eyebrow">
              Nombre
            </label>
            <input
              id="nombre"
              value={nombre}
              onChange={(e) => setNombre(e.target.value)}
              placeholder="Tarta de queso de la abuela"
              aria-invalid={Boolean(errores.nombre)}
              className={`field mt-2 font-display text-2xl ${errores.nombre ? 'border-danger' : ''}`}
            />
            {errores.nombre && <p className="mt-2 text-sm text-danger">{errores.nombre}</p>}
          </div>

          <div>
            <div className="flex items-baseline justify-between">
              <label htmlFor="ingredientes" className="eyebrow">
                Ingredientes
              </label>
              <span className="text-xs text-muted">{nIng ? `${nIng} detectados` : 'Uno por línea'}</span>
            </div>
            <textarea
              id="ingredientes"
              value={ingredientes}
              onChange={(e) => setIngredientes(e.target.value)}
              rows={7}
              placeholder={'200 g de harina\n3 huevos\n1 pizca de sal'}
              className="field mt-2 resize-y leading-relaxed"
            />
          </div>

          <div>
            <div className="flex items-baseline justify-between">
              <label htmlFor="pasos" className="eyebrow">
                Preparación
              </label>
              <span className="text-xs text-muted">{nPasos ? `${nPasos} pasos` : 'Un paso por línea'}</span>
            </div>
            <textarea
              id="pasos"
              value={pasos}
              onChange={(e) => setPasos(e.target.value)}
              rows={10}
              placeholder={'Precalienta el horno a 180 °C.\nMezcla la harina con los huevos.\nHornea 25 minutos.'}
              className="field mt-2 resize-y leading-relaxed"
            />
          </div>

          <div className="flex flex-col-reverse gap-3 border-t border-line pt-7 sm:flex-row sm:justify-end">
            <a href={volver} className="btn btn-ghost py-3">
              Cancelar
            </a>
            <button type="submit" className="btn btn-primary px-8 py-3 text-base" disabled={guardando}>
              {guardando ? (
                <>
                  <Icon name="refresh" size={16} className="animate-spin" /> Guardando…
                </>
              ) : (
                <>
                  <Icon name="check" size={18} /> {editando ? 'Guardar cambios' : 'Guardar receta'}
                </>
              )}
            </button>
          </div>
        </div>
      </form>
    </main>
  )
}
