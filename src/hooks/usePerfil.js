import { useEffect, useState } from 'react'
import { leerPerfil } from '../lib/api'

/**
 * Rol y estado de la cuenta con sesión. Solo sirve para mostrar u ocultar opciones:
 * los permisos de verdad los comprueba Supabase en cada operación.
 */
export function usePerfil(usuario) {
  const id = usuario?.id
  const [leido, setLeido] = useState(null)

  useEffect(() => {
    if (!id) return
    let vivo = true
    leerPerfil(id)
      .catch(() => null)
      .then((perfil) => vivo && setLeido({ id, perfil }))
    return () => {
      vivo = false
    }
  }, [id])

  const actual = id && leido?.id === id ? leido : null
  const suspendido = Boolean(actual?.perfil?.suspendido)
  return {
    cargando: Boolean(id) && !actual,
    admin: actual?.perfil?.rol === 'admin' && !suspendido,
    suspendido,
  }
}
