import { useEffect, useState } from 'react'

// Rutas con hash (#/receta/12) — no necesitan configuración extra en Vercel.
const leer = () => window.location.hash.replace(/^#\/?/, '').split('/').filter(Boolean)

export function useRuta() {
  const [partes, setPartes] = useState(leer)
  useEffect(() => {
    const alCambiar = () => setPartes(leer())
    window.addEventListener('hashchange', alCambiar)
    return () => window.removeEventListener('hashchange', alCambiar)
  }, [])
  return partes
}

export const ir = (ruta) => {
  window.location.hash = ruta
}
