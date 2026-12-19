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
  if (/exceeded the maximum|too large|payload|413/i.test(msg)) {
    return new Error('Cette photo est trop lourde. Choisissez-en une autre.', { cause: error })
  }
  if (/mime|invalid_mime_type|not supported/i.test(msg)) {
    return new Error('Ce format de photo n’est pas accepté. Utilisez JPEG ou PNG.', { cause: error })
  }
  if (/row-level security|permission denied|not authorized|unauthorized/i.test(msg)) {
    return new Error('Vous n’avez pas l’autorisation de faire cela. Êtes-vous connecté avec le bon compte\u00a0?', { cause: error })
  }
  return new Error('Une erreur est survenue. Réessayez.', { cause: error })
}

/**
 * Ejecuta una consulta de Supabase con tiempo máximo. `crear` recibe un AbortSignal.
 * Si la operación no lo usa (las subidas), el tiempo máximo corta la espera igualmente.
 */
async function ejecutar(crear, ms = TIMEOUT_MS) {
  const ctrl = new AbortController()
  let t
  const limite = new Promise((_, rechazar) => {
    t = setTimeout(() => {
      ctrl.abort()
      rechazar(new Error('timeout'))
    }, ms)
  })
  try {
    const { data, error } = await Promise.race([crear(ctrl.signal), limite])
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

// Toda foto se ajusta en el navegador antes de subirla: como mucho 1600 px de lado y ~900 KB.
const LADO_MAX = 1600
const PESO_OBJETIVO = 900 * 1024
const ILEGIBLE = 'Impossible de lire cette image. Choisissez une photo au format JPEG ou PNG.'

/** Decodifica la imagen; si createImageBitmap no puede (p. ej. HEIC en Safari), lo intenta con <img>. */
async function decodificar(file) {
  try {
    const bmp = await createImageBitmap(file, { imageOrientation: 'from-image' })
    return { fuente: bmp, ancho: bmp.width, alto: bmp.height, cerrar: () => bmp.close() }
  } catch {
    const url = URL.createObjectURL(file)
    try {
      const img = new Image()
      img.src = url
      await img.decode()
      return { fuente: img, ancho: img.naturalWidth, alto: img.naturalHeight, cerrar: () => URL.revokeObjectURL(url) }
    } catch {
      URL.revokeObjectURL(url)
      return null
    }
  }
}

const aBlob = (canvas, calidad) => new Promise((r) => canvas.toBlob(r, 'image/jpeg', calidad))

/** Devuelve una foto lista para subir, o lanza un error con un mensaje para el usuario. */
export async function prepararFoto(file) {
  if (!file?.type?.startsWith('image/')) throw new Error('Ce fichier n’est pas une image.')
  const img = await decodificar(file)
  if (!img?.ancho) throw new Error(ILEGIBLE)
  try {
    const escala = Math.min(1, LADO_MAX / Math.max(img.ancho, img.alto))
    // Ya es pequeña y en un formato que todos los navegadores muestran: se deja tal cual.
    if (escala === 1 && file.size <= PESO_OBJETIVO && /^image\/(jpeg|png|webp)$/.test(file.type)) return file

    const canvas = document.createElement('canvas')
    canvas.width = Math.max(1, Math.round(img.ancho * escala))
    canvas.height = Math.max(1, Math.round(img.alto * escala))
    const ctx = canvas.getContext('2d')
    ctx.fillStyle = '#fff' // las zonas transparentes de un PNG no salen negras en JPEG
    ctx.fillRect(0, 0, canvas.width, canvas.height)
    ctx.drawImage(img.fuente, 0, 0, canvas.width, canvas.height)

    let blob = null
    for (const calidad of [0.82, 0.7, 0.58]) {
      blob = await aBlob(canvas, calidad)
      if (!blob || blob.size <= PESO_OBJETIVO) break
    }
    canvas.width = canvas.height = 0 // libera memoria pronto (importante en móviles)
    if (!blob) throw new Error(ILEGIBLE)
    return new File([blob], (file.name.replace(/\.\w+$/, '') || 'photo') + '.jpg', { type: 'image/jpeg' })
  } finally {
    img.cerrar()
  }
}

async function subirFoto(file) {
  const lista = await prepararFoto(file)
  const limpio = lista.name.normalize('NFD').replace(/[^\w.-]+/g, '_')
  const nombre = `${Date.now()}-${limpio}`
  await ejecutar(() => supabase.storage.from(BUCKET).upload(nombre, lista, { contentType: lista.type, cacheControl: '31536000' }), 60000)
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
