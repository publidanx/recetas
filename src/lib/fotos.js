// Vercel sirve las fotos reducidas y en caché; los originales siguen en Supabase.
// Los anchos y el origen permitidos están en vercel.json: si cambian, hay que cambiarlos en los dos sitios.
const ANCHOS = [400, 640, 828, 1200]
const ORIGEN = /^https:\/\/[^/]+\.supabase\.co\/storage\/v1\/object\/public\/imagen_recetas\//

const reducida = (src, ancho) => `/_vercel/image?url=${encodeURIComponent(src)}&w=${ancho}&q=75`

/** Atributos `src`/`srcSet` reducidos, o null si esta foto no se puede reducir (por ejemplo, en local). */
export function fotoReducida(src) {
  if (!import.meta.env.PROD || !ORIGEN.test(src ?? '')) return null
  return { src: reducida(src, 828), srcSet: ANCHOS.map((a) => `${reducida(src, a)} ${a}w`).join(', ') }
}
