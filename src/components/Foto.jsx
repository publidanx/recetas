import { useState } from 'react'
import { fotoReducida } from '../lib/fotos'

/**
 * Imagen con respaldo: versión reducida → original → inicial del plato.
 * `sizes` es el ancho que ocupa en pantalla, para descargar solo lo necesario.
 */
export default function Foto({ src, alt = '', className = '', loading = 'lazy', sizes = '100vw' }) {
  const [fallo, setFallo] = useState(false)
  const [usarOriginal, setUsarOriginal] = useState(false)
  const ligera = usarOriginal ? null : fotoReducida(src)

  if (!src || fallo) {
    return (
      <div role="img" aria-label={alt} className={`grid place-items-center bg-accent-soft text-accent ${className}`}>
        <span className="font-display text-6xl italic opacity-60">{alt.trim().charAt(0).toUpperCase() || '·'}</span>
      </div>
    )
  }

  return (
    <img
      loading={loading}
      sizes={ligera ? sizes : undefined}
      srcSet={ligera?.srcSet}
      src={ligera?.src ?? src}
      alt={alt}
      decoding="async"
      onError={() => (ligera ? setUsarOriginal(true) : setFallo(true))}
      className={`object-cover ${className}`}
    />
  )
}
