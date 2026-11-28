// Identidad de marca (estructura del Laboratorio 6 · Guía de estilos, PDCC-IHC).
// Cambiar el nombre aquí lo cambia en toda la app.

export const BRAND = {
  name: 'Hifa',
  tagline: 'Clones Cognitivos sobre tu Segundo Cerebro',
  // Las hifas son los filamentos del micelio: llevan lo que sabe una parte de la red a todas las demás.
  meaning: 'Las hifas son los filamentos que forman el micelio y transportan nutrientes e información por toda la red. Hifa hace lo mismo con el conocimiento de cada persona: lo lleva, a través de su Clon, a quien lo necesita sin interrumpirla.',
  author: 'Desarrollado por ShonnyOS (Jonathan Torres)',
  event: 'Hackathon 30X',
  challenge: 'Reto Mycelium · «Comienza con tu Segundo Cerebro»',
  disclaimer: 'Prototipo creado para el Hackathon 30X en respuesta al reto de Mycelium. No es un producto oficial de Mycelium; Mycelium y su marca pertenecen a sus fundadoras.',
}

export const PALETTE = [
  { name: 'Tinta', hex: '#09090B', role: 'Fondo principal' },
  { name: 'Grafito', hex: '#121216', role: 'Superficies y tarjetas' },
  { name: 'Borde', hex: '#27272A', role: 'Bordes y divisores' },
  { name: 'Hifa Menta', hex: '#10B981', role: 'Primario: acciones, éxito, conocimiento técnico' },
  { name: 'Violeta Neural', hex: '#8B5CF6', role: 'Secundario: IA, habilidades blandas, Clones' },
  { name: 'Violeta Acción', hex: '#7C3AED', role: 'Fondo de botones IA (texto blanco AA)' },
  { name: 'Ámbar Espora', hex: '#F59E0B', role: 'Advertencias y brechas' },
  { name: 'Rosa Riesgo', hex: '#F43F5E', role: 'Errores, silos y Bus Factor' },
  { name: 'Niebla', hex: '#E4E4E7', role: 'Texto principal' },
  { name: 'Ceniza', hex: '#A1A1AA', role: 'Texto secundario' },
  { name: 'Blanco', hex: '#FFFFFF', role: 'Texto sobre botones de IA' },
]

// Pares texto/fondo que usa la interfaz, verificados contra WCAG 2.1.
export const PAIRS = [
  ['Niebla', 'Tinta', 'Texto principal'],
  ['Ceniza', 'Grafito', 'Texto secundario en tarjetas'],
  ['Hifa Menta', 'Tinta', 'Enlaces y acentos'],
  ['Tinta', 'Hifa Menta', 'Botón primario'],
  ['Blanco', 'Violeta Acción', 'Botón de IA'],
  ['Violeta Neural', 'Tinta', 'Etiquetas de IA'],
  ['Ámbar Espora', 'Tinta', 'Advertencias'],
  ['Rosa Riesgo', 'Tinta', 'Alertas de riesgo'],
]

export const hexOf = (name) => PALETTE.find((c) => c.name === name).hex

// Contraste WCAG 2.1: (L1 + 0.05) / (L2 + 0.05) con luminancia relativa sRGB.
export function contrast(a, b) {
  const lum = (hex) => {
    const [r, g, bl] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
      .map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4))
    return 0.2126 * r + 0.7152 * g + 0.0722 * bl
  }
  const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x)
  return (hi + 0.05) / (lo + 0.05)
}
export const wcag = (ratio) => (ratio >= 7 ? 'AAA' : ratio >= 4.5 ? 'AA' : ratio >= 3 ? 'AA grande' : 'No cumple')

export const TYPE_SCALE = [
  { use: 'Título de página (h1)', cls: 'text-2xl font-semibold', size: '24 px / 600' },
  { use: 'Título de sección', cls: 'text-sm font-medium', size: '14 px / 500' },
  { use: 'Párrafo', cls: 'text-sm', size: '14 px / 400, interlineado 1.6' },
  { use: 'Etiqueta de campo', cls: 'text-sm font-medium text-zinc-400', size: '14 px / 500, tipo oración' },
  { use: 'Datos y código', cls: 'font-mono text-sm', size: '14 px JetBrains Mono' },
]
