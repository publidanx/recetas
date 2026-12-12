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
    document.title = 'Nouveau mot de passe · Recettier'
  }, [])

  const enviar = async (e) => {
    e.preventDefault()
    if (password.length < 6) return setError('Le mot de passe doit contenir au moins 6 caractères.')
    setEnviando(true)
    setError('')
    try {
      await cambiarContrasena(password)
      toast('Mot de passe modifié')
      ir('/')
    } catch (err) {
      setError(err.message)
      setEnviando(false)
    }
  }

  return (
    <main className="mx-auto max-w-md px-4 pt-12 pb-24 sm:pt-20">
      <div className="rounded-3xl border border-line bg-card p-6 shadow-sm sm:p-9">
        <h1 className="font-display text-4xl font-semibold tracking-tight">Nouveau mot de passe</h1>
        {usuario ? (
          <form onSubmit={enviar} noValidate className="mt-7 space-y-5">
            <div>
              <label htmlFor="nueva" className="eyebrow">
                Votre nouveau mot de passe
              </label>
              <input
                id="nueva"
                type="password"
                autoComplete="new-password"
                className="field mt-2"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="6 caractères minimum"
              />
            </div>
            {error && (
              <p role="alert" className="flex items-start gap-2 text-sm text-danger">
                <Icon name="alert" size={16} className="mt-0.5" /> {error}
              </p>
            )}
            <button type="submit" className="btn btn-primary w-full py-3 text-base" disabled={enviando}>
              {enviando ? 'Enregistrement…' : 'Enregistrer'}
            </button>
          </form>
        ) : (
          <>
            <p className="mt-3 text-muted">Ce lien a expiré ou a déjà été utilisé. Demandez-en un nouveau depuis «&nbsp;Mot de passe oublié&nbsp;?&nbsp;».</p>
            <a href="#/connexion" className="btn btn-primary mt-7">
              Aller à la connexion
            </a>
          </>
        )}
      </div>
    </main>
  )
}
