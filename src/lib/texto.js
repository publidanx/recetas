// Convierte el texto libre guardado en la base de datos en listas.

const lineas = (texto = '') =>
  String(texto ?? '')
    .split(/\r?\n/)
    .map((s) => s.trim())
    .filter(Boolean)

export function parseIngredientes(texto) {
  let ls = lineas(texto)
  // Recetas escritas en una sola línea separada por comas
  if (ls.length === 1 && ls[0].includes(',')) ls = ls[0].split(/,(?!\d)/)
  return ls.map((s) => s.replace(/^[-•*·–]+\s*/, '').trim()).filter(Boolean)
}

export function parsePasos(texto) {
  let ls = lineas(texto)
    .map((s) => s.replace(/^(?:(?:paso|étape)\s*)?\d+\s*[.):]\s*|^[-•*·–]+\s*/i, '').trim())
    .filter(Boolean)
  // Un único párrafo largo: lo separamos en frases
  if (ls.length === 1 && ls[0].length > 160) {
    const frases = ls[0].split(/(?<=[.!?])\s+(?=[A-ZÀ-ÖØ-ÞŒ¿¡])/)
    if (frases.length > 1) ls = frases
  }
  return ls
}

export const normalizar = (s) =>
  String(s ?? '')
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
