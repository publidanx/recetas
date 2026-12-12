import { useEffect, useState } from 'react'
import { supabase } from '../supabaseClient'
import { ir } from './useRuta'

/** Usuario con sesión iniciada (o null). `listo` es false hasta saberlo. */
export function useSesion() {
  const [usuario, setUsuario] = useState(null)
  const [listo, setListo] = useState(false)

  useEffect(() => {
    let vivo = true
    supabase.auth
      .getSession()
      .then(({ data }) => {
        if (!vivo) return
        setUsuario(data.session?.user ?? null)
        setListo(true)
      })
      .catch(() => vivo && setListo(true))

    const { data } = supabase.auth.onAuthStateChange((evento, sesion) => {
      setUsuario(sesion?.user ?? null)
      setListo(true)
      if (evento === 'PASSWORD_RECOVERY') ir('/nouveau-mot-de-passe')
    })

    return () => {
      vivo = false
      data.subscription.unsubscribe()
    }
  }, [])

  return { usuario, listo }
}
