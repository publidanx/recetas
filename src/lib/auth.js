import { supabase } from '../supabaseClient'

const volverA = () => window.location.origin + window.location.pathname

function amigable(error) {
  const msg = String(error?.message || '')
  if (/invalid login credentials/i.test(msg)) return new Error('E-mail ou mot de passe incorrect.')
  if (/email not confirmed/i.test(msg)) return new Error('Confirmez votre e-mail avant de vous connecter\u00a0: consultez votre boîte de réception.')
  if (/already registered|already exists/i.test(msg)) return new Error('Un compte existe déjà avec cet e-mail. Essayez de vous connecter.')
  if (/password should be at least/i.test(msg)) return new Error('Le mot de passe doit contenir au moins 6 caractères.')
  if (/rate limit|too many/i.test(msg)) return new Error('Trop de tentatives. Patientez un instant avant de réessayer.')
  if (/fetch|network/i.test(msg)) return new Error('Connexion au serveur impossible. Réessayez.')
  if (/should be different/i.test(msg)) return new Error('Le nouveau mot de passe doit être différent de l’ancien.')
  if (/invalid.*email|email.*invalid|validate email/i.test(msg)) return new Error('Cette adresse e-mail n’est pas valide.')
  return new Error('Une erreur est survenue. Réessayez.')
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
  llamar(supabase.auth.resetPasswordForEmail(email, { redirectTo: volverA() + '#/nouveau-mot-de-passe' }))

export const cambiarContrasena = (password) => llamar(supabase.auth.updateUser({ password }))

export const nombreDe = (usuario) =>
  usuario?.user_metadata?.nombre?.trim() || usuario?.email?.split('@')[0] || ''
