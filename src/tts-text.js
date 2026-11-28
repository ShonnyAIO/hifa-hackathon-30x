// Preparación de texto para Sol TTS. Compartido por el navegador y el servidor.

export const MAX_TTS_CHARS = 3000 // límite de Sol por solicitud (caracteres Unicode, incluye espacios y tags)

// Quita citas [1], marcadores [dato] y markdown: Sol interpreta [texto] como tags de emoción.
export const toSpeech = (text) =>
  String(text ?? '')
    .replace(/\[[^\]]*\]/g, '')
    .replace(/[*_#`>]/g, '')
    .replace(/[ \t]+/g, ' ')
    .replace(/\s*\n\s*/g, '\n')
    .trim()

// Divide por frases sin perder texto; si una frase excede el límite, la corta por palabras.
export function splitText(text, max = MAX_TTS_CHARS) {
  const sentences = String(text).split(/(?<=[.!?…;:])\s+|\n+/).filter((s) => s.trim())
  const chunks = []
  let cur = ''
  const push = (piece) => {
    const next = cur ? `${cur} ${piece}` : piece
    if ([...next].length <= max) { cur = next; return }
    if (cur) chunks.push(cur)
    cur = ''
    if ([...piece].length <= max) { cur = piece; return }
    for (const word of piece.split(/\s+/)) push(word) // frase demasiado larga: por palabras
  }
  for (const s of sentences) push(s.trim())
  if (cur) chunks.push(cur)
  return chunks
}
