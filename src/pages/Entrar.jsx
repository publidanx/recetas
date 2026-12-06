import { useEffect, useState } from 'react'
import Icon from '../components/Icon'
import { entrar, recuperar, registrarse } from '../lib/auth'
import { useToast } from '../lib/toast'
import { ir } from '../hooks/useRuta'

const TITULOS = {
  entrar: ['Hola de nuevo', 'Entra para añadir y editar tus recetas.'],
  registro: ['Crea tu cuenta', 'Guarda tus recetas y compártelas con todos.'],
  recuperar: ['¿Olvidaste la contraseña?', 'Te enviamos un enlace para crear una nueva.'],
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
    document.title = `${TITULOS[modo][0]} · Recetario`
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
    if (!email.trim()) return setError('Escribe tu email.')
    if (modo !== 'recuperar' && password.length < 6) return setError('La contraseña debe tener al menos 6 caracteres.')
    if (modo === 'registro' && !nombre.trim()) return setError('Dinos cómo te llamas.')

    setEnviando(true)
    try {
      if (modo === 'entrar') {
        await entrar(email.trim(), password)
        toast('¡Bienvenido!')
        ir(destino)
      } else if (modo === 'registro') {
        const { necesitaConfirmar } = await registrarse(nombre.trim(), email.trim(), password)
        if (necesitaConfirmar) {
          setAviso(`Te hemos enviado un correo a ${email.trim()}. Pulsa el enlace para activar tu cuenta y luego entra.`)
          setModo('entrar')
          setPassword('')
        } else {
          toast(`¡Cuenta creada! Hola, ${nombre.trim()}`)
          ir(destino)
        }
      } else {
        await recuperar(email.trim())
        setAviso('Si existe una cuenta con ese email, te llegará un enlace para cambiar la contraseña.')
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
              ['entrar', 'Entrar'],
              ['registro', 'Crear cuenta'],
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
            <Campo id="nombre" etiqueta="Tu nombre" value={nombre} onChange={(e) => setNombre(e.target.value)} autoComplete="name" placeholder="Ana" />
          )}
          <Campo
            id="email"
            etiqueta="Email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            autoComplete="email"
            placeholder="tu@correo.com"
          />
          {modo !== 'recuperar' && (
            <div>
              <Campo
                id="password"
                etiqueta="Contraseña"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete={modo === 'registro' ? 'new-password' : 'current-password'}
                placeholder={modo === 'registro' ? 'Mínimo 6 caracteres' : ''}
              />
              {modo === 'entrar' && (
                <button type="button" onClick={() => cambiarModo('recuperar')} className="mt-2 text-sm text-muted underline-offset-4 hover:text-ink hover:underline">
                  ¿Olvidaste la contraseña?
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
            {modo === 'entrar' ? 'Entrar' : modo === 'registro' ? 'Crear cuenta' : 'Enviar enlace'}
          </button>

          {modo === 'recuperar' && (
            <button type="button" onClick={() => cambiarModo('entrar')} className="btn w-full text-muted hover:text-ink">
              <Icon name="arrowLeft" size={16} /> Volver a entrar
            </button>
          )}
        </form>
      </div>
    </main>
  )
}
