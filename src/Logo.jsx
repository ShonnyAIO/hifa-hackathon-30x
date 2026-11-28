import { useId } from 'react'
import { BRAND } from './brand'

// Isotipo: un nodo central (la persona) del que salen hifas hacia otros nodos (quien necesita su conocimiento).
export function Mark({ size = 36, mono }) {
  const id = useId()
  const stroke = mono || `url(#${id})`
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true">
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#10B981" /><stop offset="1" stopColor="#8B5CF6" />
        </linearGradient>
      </defs>
      <g fill="none" stroke={stroke} strokeWidth="3.2" strokeLinecap="round">
        <path d="M32 32 C 26 22, 18 18, 12 12" />
        <path d="M32 32 C 40 24, 46 16, 52 10" />
        <path d="M32 32 C 42 36, 50 40, 56 46" />
        <path d="M32 32 C 28 42, 22 48, 16 54" />
        <path d="M32 32 C 22 33, 14 34, 7 35" />
      </g>
      <g fill={stroke}>
        <circle cx="32" cy="32" r="7.5" />
        <circle cx="12" cy="12" r="3.6" /><circle cx="52" cy="10" r="3.6" /><circle cx="56" cy="46" r="3.6" />
        <circle cx="16" cy="54" r="3.6" /><circle cx="7" cy="35" r="3" />
      </g>
    </svg>
  )
}

// variant: horizontal | vertical; tone: negative (sobre oscuro) | positive (sobre claro)
export function Logo({ variant = 'horizontal', tone = 'negative', size = 36, sub = true }) {
  const text = tone === 'negative' ? '#F4F4F5' : '#09090B'
  const subColor = tone === 'negative' ? '#A1A1AA' : '#52525B'
  const vertical = variant === 'vertical'
  return (
    <span className={`inline-flex items-center ${vertical ? 'flex-col gap-2 text-center' : 'gap-2.5'}`}>
      <Mark size={vertical ? size * 1.6 : size} />
      <span className="leading-tight">
        <span className="block font-semibold tracking-tight" style={{ color: text, fontSize: vertical ? size * 0.75 : size * 0.6 }}>{BRAND.name.toLowerCase()}</span>
        {sub && <span className="block text-xs" style={{ color: subColor }}>{BRAND.tagline}</span>}
      </span>
    </span>
  )
}
