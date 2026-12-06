import { useState } from 'react'

/** Imagen con respaldo: si falta o no carga, muestra la inicial del plato. */
export default function Foto({ src, alt = '', className = '', loading = 'lazy' }) {
  const [fallo, setFallo] = useState(false)

  if (!src || fallo) {
    return (
      <div role="img" aria-label={alt} className={`grid place-items-center bg-accent-soft text-accent ${className}`}>
        <span className="font-display text-6xl italic opacity-60">{alt.trim().charAt(0).toUpperCase() || '·'}</span>
      </div>
    )
  }

  return (
    <img
      src={src}
      alt={alt}
      loading={loading}
      decoding="async"
      onError={() => setFallo(true)}
      className={`object-cover ${className}`}
    />
  )
}
