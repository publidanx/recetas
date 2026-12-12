import { supabase } from '../supabaseClient'

// Medición de uso propia, sin cookies: cada acción cuenta una vez por carga de la página.
const enviados = new Set()

/** `tipo`: 'visite' | 'recette_vue' | 'mode_cuisine'. Si falla, no molesta a quien navega. */
export function registrarUso(tipo, receta = null) {
  if (import.meta.env.DEV) return // probar en local no debe inflar las cifras
  const clave = `${tipo}:${receta}`
  if (enviados.has(clave)) return
  enviados.add(clave)
  supabase.rpc('registrar_uso', { p_tipo: tipo, p_receta: receta }).then(
    () => {},
    () => {},
  )
}
