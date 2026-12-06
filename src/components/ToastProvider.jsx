import { useCallback, useState } from 'react'
import { ToastContext } from '../lib/toast'
import Icon from './Icon'

export default function ToastProvider({ children }) {
  const [avisos, setAvisos] = useState([])

  const toast = useCallback((mensaje, tipo = 'ok') => {
    const id = Date.now() + Math.random()
    setAvisos((l) => [...l, { id, mensaje, tipo }])
    setTimeout(() => setAvisos((l) => l.filter((a) => a.id !== id)), tipo === 'error' ? 6000 : 3500)
  }, [])

  return (
    <ToastContext.Provider value={toast}>
      {children}
      <div
        aria-live="polite"
        className="pointer-events-none fixed inset-x-4 bottom-4 z-[70] flex flex-col items-stretch gap-2 sm:inset-x-auto sm:right-6 sm:bottom-6 sm:items-end"
      >
        {avisos.map((a) => (
          <div
            key={a.id}
            role={a.tipo === 'error' ? 'alert' : 'status'}
            className={`animate-rise flex max-w-md items-start gap-2.5 rounded-2xl px-4 py-3 text-sm font-medium shadow-xl ${
              a.tipo === 'error' ? 'bg-danger text-white' : 'bg-ink text-paper'
            }`}
          >
            <Icon name={a.tipo === 'error' ? 'alert' : 'check'} size={18} className="mt-px" />
            <span>{a.mensaje}</span>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  )
}
