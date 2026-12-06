import { useEffect, useRef, useState } from 'react'
import { nombreDe, salir } from '../lib/auth'
import { useToast } from '../lib/toast'
import { ir } from '../hooks/useRuta'
import Icon from './Icon'

function MenuUsuario({ usuario }) {
  const toast = useToast()
  const [abierto, setAbierto] = useState(false)
  const ref = useRef(null)
  const nombre = nombreDe(usuario)

  useEffect(() => {
    if (!abierto) return
    const cerrar = (e) => {
      if (e.type === 'keydown' ? e.key === 'Escape' : !ref.current?.contains(e.target)) setAbierto(false)
    }
    document.addEventListener('pointerdown', cerrar)
    document.addEventListener('keydown', cerrar)
    return () => {
      document.removeEventListener('pointerdown', cerrar)
      document.removeEventListener('keydown', cerrar)
    }
  }, [abierto])

  const cerrarSesion = async () => {
    setAbierto(false)
    try {
      await salir()
      toast('Has cerrado sesión')
      ir('/')
    } catch (e) {
      toast(e.message, 'error')
    }
  }

  return (
    <div ref={ref} className="relative">
      <button
        onClick={() => setAbierto((v) => !v)}
        aria-expanded={abierto}
        aria-haspopup="menu"
        aria-label={`Cuenta de ${nombre}`}
        className="grid size-10 place-items-center rounded-full border border-line bg-card font-display text-lg font-semibold transition hover:border-ink/30"
      >
        {nombre.charAt(0).toUpperCase()}
      </button>
      {abierto && (
        <div role="menu" className="animate-rise absolute right-0 mt-2 w-64 overflow-hidden rounded-2xl border border-line bg-card shadow-xl">
          <div className="border-b border-line px-4 py-3">
            <p className="truncate font-semibold">{nombre}</p>
            <p className="truncate text-sm text-muted">{usuario.email}</p>
          </div>
          <button role="menuitem" onClick={cerrarSesion} className="flex w-full items-center gap-2 px-4 py-3 text-left text-sm font-medium transition hover:bg-paper">
            <Icon name="logout" size={16} /> Cerrar sesión
          </button>
        </div>
      )}
    </div>
  )
}

export default function Cabecera({ usuario, listo, mostrarNueva = true }) {
  return (
    <header className="sticky top-0 z-40 border-b border-line/70 bg-paper/80 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
        <a href="#/" className="flex items-center gap-2.5 rounded-full">
          <span className="grid size-9 place-items-center rounded-full bg-accent text-accent-ink">
            <Icon name="chef" size={18} />
          </span>
          <span className="font-display text-xl font-semibold tracking-tight">Recetario</span>
        </a>
        <div className="flex items-center gap-2 sm:gap-3">
          {mostrarNueva && (
            <a href="#/nueva" className="btn btn-primary">
              <Icon name="plus" size={18} />
              <span className="hidden sm:inline">Nueva receta</span>
              <span className="sm:hidden">Nueva</span>
            </a>
          )}
          {listo && (usuario ? <MenuUsuario usuario={usuario} /> : (
            <a href="#/entrar" className="btn btn-ghost">
              Entrar
            </a>
          ))}
        </div>
      </div>
    </header>
  )
}
