import { useEffect, useState } from 'react'

// Rutas con hash (#/recette/12) — no necesitan configuración extra en Vercel.
// Los enlaces antiguos, con las rutas en español, siguen valiendo.
const ANTIGUAS = {
  nueva: 'nouvelle',
  receta: 'recette',
  editar: 'modifier',
  entrar: 'connexion',
  'nueva-contrasena': 'nouveau-mot-de-passe',
}
const leer = () =>
  window.location.hash
    .replace(/^#\/?/, '')
    .split('/')
    .filter(Boolean)
    .map((p) => ANTIGUAS[p] ?? p)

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
