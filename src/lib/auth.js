import { supabase } from '../supabaseClient'

const volverA = () => window.location.origin + window.location.pathname

function amigable(error) {
  const msg = String(error?.message || '')
  if (/invalid login credentials/i.test(msg)) return new Error('Email o contraseña incorrectos.')
  if (/email not confirmed/i.test(msg)) return new Error('Confirma tu email antes de entrar: revisa tu bandeja de entrada.')
  if (/already registered|already exists/i.test(msg)) return new Error('Ya existe una cuenta con ese email. Prueba a entrar.')
  if (/password should be at least/i.test(msg)) return new Error('La contraseña debe tener al menos 6 caracteres.')
  if (/rate limit|too many/i.test(msg)) return new Error('Demasiados intentos. Espera un momento y vuelve a probar.')
  if (/fetch|network/i.test(msg)) return new Error('No se pudo conectar con el servidor. Inténtalo de nuevo.')
  return new Error(msg || 'Algo salió mal. Inténtalo de nuevo.')
}

async function llamar(promesa) {
  const { data, error } = await promesa
  if (error) throw amigable(error)
  return data
}

export const entrar = (email, password) => llamar(supabase.auth.signInWithPassword({ email, password }))

/** Devuelve `{ necesitaConfirmar }`: true si Supabase envió un correo de confirmación. */
export async function registrarse(nombre, email, password) {
  const data = await llamar(
    supabase.auth.signUp({ email, password, options: { data: { nombre }, emailRedirectTo: volverA() } }),
  )
  // Supabase no da error si el email ya existe (para no revelarlo): devuelve un usuario sin identidades.
  if (data.user && data.user.identities?.length === 0) throw amigable({ message: 'already registered' })
  return { necesitaConfirmar: !data.session }
}

export const salir = () => llamar(supabase.auth.signOut())

export const recuperar = (email) =>
  llamar(supabase.auth.resetPasswordForEmail(email, { redirectTo: volverA() + '#/nueva-contrasena' }))

export const cambiarContrasena = (password) => llamar(supabase.auth.updateUser({ password }))

export const nombreDe = (usuario) =>
  usuario?.user_metadata?.nombre?.trim() || usuario?.email?.split('@')[0] || ''
