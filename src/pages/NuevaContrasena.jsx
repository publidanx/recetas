import { useEffect, useState } from 'react'
import Icon from '../components/Icon'
import { cambiarContrasena } from '../lib/auth'
import { useToast } from '../lib/toast'
import { ir } from '../hooks/useRuta'

export default function NuevaContrasena({ usuario }) {
  const toast = useToast()
  const [password, setPassword] = useState('')
  const [enviando, setEnviando] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    document.title = 'Nueva contraseña · Recetario'
  }, [])

  const enviar = async (e) => {
    e.preventDefault()
    if (password.length < 6) return setError('La contraseña debe tener al menos 6 caracteres.')
    setEnviando(true)
    setError('')
    try {
      await cambiarContrasena(password)
      toast('Contraseña cambiada')
      ir('/')
    } catch (err) {
      setError(err.message)
      setEnviando(false)
    }
  }

  return (
    <main className="mx-auto max-w-md px-4 pt-12 pb-24 sm:pt-20">
      <div className="rounded-3xl border border-line bg-card p-6 shadow-sm sm:p-9">
        <h1 className="font-display text-4xl font-semibold tracking-tight">Nueva contraseña</h1>
        {usuario ? (
          <form onSubmit={enviar} noValidate className="mt-7 space-y-5">
            <div>
              <label htmlFor="nueva" className="eyebrow">
                Contraseña nueva
              </label>
              <input
                id="nueva"
                type="password"
                autoComplete="new-password"
                className="field mt-2"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Mínimo 6 caracteres"
              />
            </div>
            {error && (
              <p role="alert" className="flex items-start gap-2 text-sm text-danger">
                <Icon name="alert" size={16} className="mt-0.5" /> {error}
              </p>
            )}
            <button type="submit" className="btn btn-primary w-full py-3 text-base" disabled={enviando}>
              {enviando ? 'Guardando…' : 'Guardar contraseña'}
            </button>
          </form>
        ) : (
          <>
            <p className="mt-3 text-muted">Este enlace ha caducado o ya se usó. Pide uno nuevo desde «¿Olvidaste la contraseña?».</p>
            <a href="#/entrar" className="btn btn-primary mt-7">
              Ir a entrar
            </a>
          </>
        )}
      </div>
    </main>
  )
}
