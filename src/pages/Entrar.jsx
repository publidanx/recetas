import { useEffect, useState } from 'react'
import Icon from '../components/Icon'
import { entrar, recuperar, registrarse } from '../lib/auth'
import { useToast } from '../lib/toast'
import { ir } from '../hooks/useRuta'

const TITULOS = {
  entrar: ['Bon retour', 'Connectez-vous pour ajouter et modifier vos recettes.'],
  registro: ['Créez votre compte', 'Gardez vos recettes et partagez-les avec tous.'],
  recuperar: ['Mot de passe oublié\u00a0?', 'Nous vous envoyons un lien pour en créer un nouveau.'],
}

function Campo({ id, etiqueta, ...props }) {
  return (
    <div>
      <label htmlFor={id} className="eyebrow">
        {etiqueta}
      </label>
      <input id={id} className="field mt-2" {...props} />
    </div>
  )
}

export default function Entrar({ destino = '/', motivo }) {
  const toast = useToast()
  const [modo, setModo] = useState('entrar')
  const [nombre, setNombre] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [enviando, setEnviando] = useState(false)
  const [error, setError] = useState('')
  const [aviso, setAviso] = useState('')

  useEffect(() => {
    document.title = `${TITULOS[modo][0]} · Recettier`
  }, [modo])

  const cambiarModo = (m) => {
    setModo(m)
    setError('')
    setAviso('')
  }

  const enviar = async (e) => {
    e.preventDefault()
    setError('')
    setAviso('')
    if (!email.trim()) return setError('Saisissez votre e-mail.')
    if (modo !== 'recuperar' && password.length < 6) return setError('Le mot de passe doit contenir au moins 6 caractères.')
    if (modo === 'registro' && !nombre.trim()) return setError('Indiquez votre nom.')

    setEnviando(true)
    try {
      if (modo === 'entrar') {
        await entrar(email.trim(), password)
        toast('Bienvenue\u00a0!')
        ir(destino)
      } else if (modo === 'registro') {
        const { necesitaConfirmar } = await registrarse(nombre.trim(), email.trim(), password)
        if (necesitaConfirmar) {
          setAviso(`Nous avons envoyé un e-mail à ${email.trim()}. Cliquez sur le lien pour activer votre compte, puis connectez-vous.`)
          setModo('entrar')
          setPassword('')
        } else {
          toast(`Compte créé\u00a0! Bonjour, ${nombre.trim()}`)
          ir(destino)
        }
      } else {
        await recuperar(email.trim())
        setAviso('Si un compte existe avec cet e-mail, vous recevrez un lien pour changer le mot de passe.')
      }
    } catch (err) {
      setError(err.message)
    } finally {
      setEnviando(false)
    }
  }

  const [titulo, subtitulo] = TITULOS[modo]

  return (
    <main className="mx-auto grid max-w-md px-4 pt-12 pb-24 sm:pt-20">
      <div className="animate-rise rounded-3xl border border-line bg-card p-6 shadow-sm sm:p-9">
        {motivo && modo === 'entrar' && (
          <p className="mb-6 rounded-xl bg-accent-soft px-4 py-3 text-sm text-ink">{motivo}</p>
        )}
        <h1 className="font-display text-4xl font-semibold tracking-tight">{titulo}</h1>
        <p className="mt-2 text-muted">{subtitulo}</p>

        {modo !== 'recuperar' && (
          <div className="mt-7 grid grid-cols-2 rounded-full border border-line p-1 text-sm font-semibold" role="tablist">
            {[
              ['entrar', 'Connexion'],
              ['registro', 'Créer un compte'],
            ].map(([m, txt]) => (
              <button
                key={m}
                type="button"
                role="tab"
                aria-selected={modo === m}
                onClick={() => cambiarModo(m)}
                className={`rounded-full py-2 transition ${modo === m ? 'bg-ink text-paper' : 'text-muted hover:text-ink'}`}
              >
                {txt}
              </button>
            ))}
          </div>
        )}

        <form onSubmit={enviar} noValidate className="mt-7 space-y-5">
          {modo === 'registro' && (
            <Campo id="nombre" etiqueta="Votre nom" value={nombre} onChange={(e) => setNombre(e.target.value)} autoComplete="name" placeholder="Anne" />
          )}
          <Campo
            id="email"
            etiqueta="E-mail"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            autoComplete="email"
            placeholder="vous@exemple.fr"
          />
          {modo !== 'recuperar' && (
            <div>
              <Campo
                id="password"
                etiqueta="Mot de passe"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete={modo === 'registro' ? 'new-password' : 'current-password'}
                placeholder={modo === 'registro' ? '6 caractères minimum' : ''}
              />
              {modo === 'entrar' && (
                <button type="button" onClick={() => cambiarModo('recuperar')} className="mt-2 text-sm text-muted underline-offset-4 hover:text-ink hover:underline">
                  Mot de passe oublié&nbsp;?
                </button>
              )}
            </div>
          )}

          {error && (
            <p role="alert" className="flex items-start gap-2 text-sm text-danger">
              <Icon name="alert" size={16} className="mt-0.5" /> {error}
            </p>
          )}
          {aviso && (
            <p role="status" className="flex items-start gap-2 rounded-xl bg-herb-soft px-4 py-3 text-sm text-ink">
              <Icon name="check" size={16} className="mt-0.5 text-herb" /> {aviso}
            </p>
          )}

          <button type="submit" className="btn btn-primary w-full py-3 text-base" disabled={enviando}>
            {enviando && <Icon name="refresh" size={16} className="animate-spin" />}
            {modo === 'entrar' ? 'Se connecter' : modo === 'registro' ? 'Créer un compte' : 'Envoyer le lien'}
          </button>

          {modo === 'registro' && (
            <p className="text-sm leading-relaxed text-muted">
              Votre e-mail et votre activité (recettes consultées, ajoutées ou modifiées) sont visibles par les administrateurs du site.
            </p>
          )}

          {modo === 'recuperar' && (
            <button type="button" onClick={() => cambiarModo('entrar')} className="btn w-full text-muted hover:text-ink">
              <Icon name="arrowLeft" size={16} /> Retour à la connexion
            </button>
          )}
        </form>
      </div>
    </main>
  )
}
