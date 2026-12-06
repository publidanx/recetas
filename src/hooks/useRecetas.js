import { useCallback, useEffect, useState } from 'react'
import * as api from '../lib/api'

/**
 * Estado de las recetas:
 *  - muestra al instante la última copia guardada en el navegador
 *  - carga de Supabase con reintentos y tiempo máximo
 *  - expone `estado` ('cargando' | 'listo' | 'error') y `recargar`
 */
export function useRecetas() {
  const [cache] = useState(api.leerCache)
  const [recetas, setRecetas] = useState(cache?.recetas ?? [])
  const [estado, setEstado] = useState('cargando')
  const [error, setError] = useState(null)
  const [desdeCache, setDesdeCache] = useState(Boolean(cache))
  const [intento, setIntento] = useState(0)

  useEffect(() => {
    let vivo = true
    api
      .listar()
      .then((data) => {
        if (!vivo) return
        setRecetas(data)
        api.guardarCache(data)
        setDesdeCache(false)
        setError(null)
        setEstado('listo')
      })
      .catch((e) => {
        if (!vivo) return
        setError(e)
        setEstado('error')
      })
    return () => {
      vivo = false
    }
  }, [intento])

  const recargar = useCallback(() => {
    setEstado('cargando')
    setIntento((n) => n + 1)
  }, [])

  const aplicar = useCallback((fn) => {
    setRecetas((prev) => {
      const next = fn(prev)
      api.guardarCache(next)
      return next
    })
  }, [])

  const crear = useCallback(
    async (datos) => {
      const nueva = await api.crear(datos)
      aplicar((l) => [nueva, ...l])
      return nueva
    },
    [aplicar],
  )

  const actualizar = useCallback(
    async (id, datos) => {
      const cambios = await api.actualizar(id, datos)
      let resultado
      aplicar((l) =>
        l.map((r) => {
          if (r.id !== id) return r
          resultado = { ...r, ...cambios }
          return resultado
        }),
      )
      return resultado ?? { id, ...cambios }
    },
    [aplicar],
  )

  const eliminar = useCallback(
    async (id) => {
      await api.eliminar(id)
      aplicar((l) => l.filter((r) => r.id !== id))
    },
    [aplicar],
  )

  return { recetas, estado, error, desdeCache, recargar, crear, actualizar, eliminar }
}
