import { supabase } from '../supabaseClient'

const TABLA = 'Recetas'
const BUCKET = 'imagen_recetas'
const CACHE_KEY = 'recetario:cache:v1'
const TIMEOUT_MS = 10000

// ---------- utilidades de red ----------

const espera = (ms) => new Promise((r) => setTimeout(r, ms))

function amigable(error) {
  const msg = String(error?.message || error || '')
  if (/abort|fetch|network|timeout|load failed/i.test(msg)) {
    return new Error('Connexion au serveur impossible. Vérifiez votre connexion et réessayez.', { cause: error })
  }
  if (/row-level security|permission denied|not authorized|unauthorized/i.test(msg)) {
    return new Error('Vous n’avez pas l’autorisation de faire cela. Êtes-vous connecté avec le bon compte\u00a0?', { cause: error })
  }
  return new Error('Une erreur est survenue. Réessayez.', { cause: error })
}

/** Ejecuta una consulta de Supabase con tiempo máximo. `crear` recibe un AbortSignal. */
async function ejecutar(crear) {
  const ctrl = new AbortController()
  const t = setTimeout(() => ctrl.abort(), TIMEOUT_MS)
  try {
    const { data, error } = await crear(ctrl.signal)
    if (error) throw error
    return data
  } catch (e) {
    throw amigable(e)
  } finally {
    clearTimeout(t)
  }
}

/** Reintenta operaciones idempotentes (lecturas, updates, deletes) con espera creciente. */
async function reintentar(fn, intentos = 3) {
  let ultimo
  for (let i = 0; i < intentos; i++) {
    try {
      return await fn()
    } catch (e) {
      ultimo = e
      if (i < intentos - 1) await espera(700 * 2 ** i)
    }
  }
  throw ultimo
}

// ---------- caché local ----------

export function leerCache() {
  try {
    const raw = localStorage.getItem(CACHE_KEY)
    const data = raw ? JSON.parse(raw) : null
    return Array.isArray(data?.recetas) ? data : null
  } catch {
    return null
  }
}

export function guardarCache(recetas) {
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify({ recetas, guardado: Date.now() }))
  } catch {
    /* almacenamiento no disponible: no pasa nada */
  }
}

// ---------- fotos ----------

/** Reduce fotos grandes (las del móvil pesan mucho) antes de subirlas. */
export async function prepararFoto(file, max = 1800) {
  if (!file?.type?.startsWith('image/') || file.type === 'image/gif') return file
  try {
    const bmp = await createImageBitmap(file)
    const escala = Math.min(1, max / Math.max(bmp.width, bmp.height))
    if (escala === 1 && file.size < 1.5e6) {
      bmp.close()
      return file
    }
    const canvas = document.createElement('canvas')
    canvas.width = Math.round(bmp.width * escala)
    canvas.height = Math.round(bmp.height * escala)
    canvas.getContext('2d').drawImage(bmp, 0, 0, canvas.width, canvas.height)
    bmp.close()
    const blob = await new Promise((r) => canvas.toBlob(r, 'image/jpeg', 0.85))
    if (!blob) return file
    return new File([blob], file.name.replace(/\.\w+$/, '') + '.jpg', { type: 'image/jpeg' })
  } catch {
    return file
  }
}

async function subirFoto(file) {
  const lista = await prepararFoto(file)
  const limpio = lista.name.normalize('NFD').replace(/[^\w.-]+/g, '_')
  const nombre = `${Date.now()}-${limpio}`
  await ejecutar(() => supabase.storage.from(BUCKET).upload(nombre, lista, { contentType: lista.type, cacheControl: '31536000' }))
  return supabase.storage.from(BUCKET).getPublicUrl(nombre).data.publicUrl
}

// ---------- perfil y administración ----------

export const leerPerfil = (id) =>
  reintentar(() =>
    ejecutar((signal) => supabase.from('perfiles').select('id, nombre, rol, suspendido').eq('id', id).abortSignal(signal).maybeSingle()),
  )

const leerAdmin = (fn) => reintentar(() => ejecutar((signal) => supabase.rpc(fn).abortSignal(signal)))

export async function leerPanel() {
  const [resumen, usuarios, registro] = await Promise.all(['admin_resumen', 'admin_usuarios', 'admin_registro'].map(leerAdmin))
  return { resumen, usuarios, registro }
}

export const cambiarUsuario = (id, { rol, suspendido }) =>
  ejecutar((signal) =>
    supabase.rpc('admin_cambiar_usuario', { p_id: id, p_rol: rol, p_suspendido: suspendido }).abortSignal(signal),
  )

// ---------- recetas ----------

export function listar() {
  return reintentar(() =>
    ejecutar((signal) => supabase.from(TABLA).select('*').order('id', { ascending: false }).abortSignal(signal)),
  )
}

export async function crear({ nombre, ingredientes, pasos, foto, user_id, autor_nombre }) {
  const imagen_url = await subirFoto(foto)
  // Sin reintento: un insert repetido podría duplicar la receta.
  const data = await ejecutar((signal) =>
    supabase
      .from(TABLA)
      .insert([{ nombre, ingredientes, pasos, imagen_url, user_id, autor_nombre }])
      .select()
      .abortSignal(signal),
  )
  return data[0]
}

export async function actualizar(id, { nombre, ingredientes, pasos, foto }) {
  const cambios = { nombre, ingredientes, pasos }
  if (foto) cambios.imagen_url = await subirFoto(foto)
  const data = await reintentar(() =>
    ejecutar((signal) => supabase.from(TABLA).update(cambios).eq('id', id).select().abortSignal(signal)),
  )
  // Si las reglas de acceso lo impiden, Supabase no da error: simplemente no cambia ninguna fila.
  if (!data?.length) throw amigable({ message: 'not authorized' })
  return data[0]
}

export async function eliminar(id) {
  const data = await reintentar(() =>
    ejecutar((signal) => supabase.from(TABLA).delete().eq('id', id).select('id').abortSignal(signal)),
  )
  if (!data?.length) throw amigable({ message: 'not authorized' })
}
