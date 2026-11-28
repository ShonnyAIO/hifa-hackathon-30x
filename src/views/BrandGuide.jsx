import { Trophy, Check, X, Search } from 'lucide-react'
import { BRAND, PALETTE, PAIRS, TYPE_SCALE, hexOf, contrast, wcag } from '../brand'
import { Logo } from '../Logo'
import { Card, Badge, Button, inputCls } from '../ui'

const Section = ({ n, title, children }) => (
  <section className="space-y-3">
    <h2 className="flex items-baseline gap-2 text-lg font-semibold"><span className="font-mono text-sm text-emerald-400">0{n}</span>{title}</h2>
    {children}
  </section>
)

export default function BrandGuide() {
  return (
    <div id="tour-brand" className="space-y-8 rounded-xl">
      <Card className="relative overflow-hidden p-6">
        <div className="absolute -right-20 -top-20 size-64 rounded-full bg-violet-500/15 blur-3xl" />
        <div className="relative flex flex-wrap items-center gap-6">
          <Logo size={44} />
          <div className="max-w-xl flex-1">
            <Badge tone="neural"><Trophy className="size-3" />{BRAND.event} · {BRAND.challenge}</Badge>
            <p className="mt-3 text-sm text-zinc-300">{BRAND.meaning}</p>
            <p className="mt-2 text-sm font-medium text-zinc-200">{BRAND.author}</p>
            <p className="mt-1 text-xs text-zinc-400">{BRAND.disclaimer}</p>
          </div>
        </div>
      </Card>

      <Section n={1} title="Logotipo: 4 variantes">
        <div className="grid gap-3 sm:grid-cols-2">
          {[
            ['Horizontal · negativo (modo oscuro)', 'horizontal', 'negative', 'bg-ink'],
            ['Horizontal · positivo (fondo claro)', 'horizontal', 'positive', 'bg-zinc-50'],
            ['Vertical · negativo', 'vertical', 'negative', 'bg-panel'],
            ['Vertical · positivo', 'vertical', 'positive', 'bg-white'],
          ].map(([label, v, t, bg]) => (
            <figure key={label} className="overflow-hidden rounded-xl border border-zinc-800">
              <div className={`flex h-40 items-center justify-center ${bg}`}><Logo variant={v} tone={t} size={34} /></div>
              <figcaption className="border-t border-zinc-800 px-3 py-2 text-xs text-zinc-400">{label}</figcaption>
            </figure>
          ))}
        </div>
        <p className="text-xs text-zinc-400">Isotipo: un nodo central (la persona) del que salen hifas hacia otros nodos (quien necesita su conocimiento). Área de protección mínima: la altura del nodo central alrededor del logo. Tamaño mínimo: 24 px.</p>
      </Section>

      <Section n={2} title="Paleta de colores">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {PALETTE.map((c) => (
            <div key={c.name} className="overflow-hidden rounded-xl border border-zinc-800 bg-panel">
              <div className="h-16" style={{ background: c.hex }} />
              <div className="p-3">
                <p className="text-sm font-medium">{c.name}</p>
                <p className="font-mono text-xs text-zinc-400">{c.hex}</p>
                <p className="mt-1 text-xs text-zinc-400">{c.role}</p>
              </div>
            </div>
          ))}
        </div>
      </Section>

      <Section n={3} title="Contraste WCAG 2.1 (calculado en vivo)">
        <Card className="overflow-x-auto">
          <table className="w-full min-w-[520px] text-sm">
            <thead><tr className="border-b border-zinc-800 text-left text-sm font-medium text-zinc-400"><th className="p-3">Uso</th><th className="p-3">Muestra</th><th className="p-3">Relación</th><th className="p-3">Nivel</th></tr></thead>
            <tbody>
              {PAIRS.map(([fg, bg, use]) => {
                const r = contrast(hexOf(fg), hexOf(bg))
                const lvl = wcag(r)
                return (
                  <tr key={use} className="border-b border-zinc-800/60 last:border-0">
                    <td className="p-3 text-zinc-300">{use}<span className="block text-xs text-zinc-400">{fg} sobre {bg}</span></td>
                    <td className="p-3"><span className="rounded-md px-3 py-1 text-sm font-medium" style={{ color: hexOf(fg), background: hexOf(bg), outline: '1px solid #27272A' }}>Aa Hifa</span></td>
                    <td className="p-3 font-mono tabular-nums">{r.toFixed(2)}:1</td>
                    <td className="p-3"><Badge tone={lvl === 'AAA' ? 'mint' : lvl === 'AA' ? 'neural' : 'red'}>{lvl.startsWith('No') ? <X className="size-3" /> : <Check className="size-3" />}{lvl}</Badge></td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </Card>
        <p className="text-xs text-zinc-400">AA exige 4.5:1 para texto normal y AAA 7:1. El botón de IA usa Violeta Acción (#7C3AED) con texto blanco porque Violeta Neural con texto claro no llegaba a 4.5:1.</p>
      </Section>

      <Section n={4} title="Tipografía">
        <div className="grid gap-3 lg:grid-cols-[1fr_1.4fr]">
          <Card className="space-y-4 p-5">
            <div><p className="text-sm font-medium text-zinc-400">Principal</p><p className="text-3xl font-semibold">Plus Jakarta Sans</p><p className="text-sm text-zinc-400">Títulos, párrafos, botones. Legible en pantallas pequeñas y con carácter humano.</p></div>
            <div><p className="text-sm font-medium text-zinc-400">Datos y código</p><p className="font-mono text-2xl">JetBrains Mono</p><p className="text-sm text-zinc-400">Cifras, HEX, commits y métricas.</p></div>
          </Card>
          <Card className="divide-y divide-zinc-800">
            {TYPE_SCALE.map((t) => (
              <div key={t.use} className="flex flex-wrap items-baseline justify-between gap-2 p-3">
                <span className={t.cls}>{t.use}</span><span className="font-mono text-xs text-zinc-400">{t.size}</span>
              </div>
            ))}
          </Card>
        </div>
      </Section>

      <Section n={5} title="Estilos de interacción">
        <Card className="grid gap-6 p-5 md:grid-cols-2">
          <div className="space-y-2">
            <p className="text-sm font-medium text-zinc-400">Botones (alto 36 px, radio 8 px)</p>
            <div className="flex flex-wrap gap-2">
              <Button>Primario</Button><Button variant="neural">Acción de IA</Button><Button variant="ghost">Secundario</Button><Button disabled>Deshabilitado</Button>
            </div>
            <p className="text-xs text-zinc-400">Un solo botón primario por vista. Las acciones que llaman a la IA siempre en violeta. Respuesta visual en menos de 100 ms (hover y foco).</p>
          </div>
          <div className="space-y-2">
            <p className="text-sm font-medium text-zinc-400">Entradas de formulario</p>
            <div className="relative"><Search className="absolute left-3 top-2.5 size-4 text-zinc-400" /><input className={`${inputCls} pl-9`} placeholder="Pregúntale a tu Clon..." aria-label="Ejemplo de entrada" /></div>
            <p className="text-xs text-zinc-400">Foco con borde Hifa Menta. Etiqueta siempre visible encima del campo, nunca solo placeholder.</p>
          </div>
          <div className="space-y-2">
            <p className="text-sm font-medium text-zinc-400">Etiquetas semánticas</p>
            <div className="flex flex-wrap gap-1.5"><Badge tone="mint">Conocimiento técnico</Badge><Badge tone="neural">Habilidad blanda / IA</Badge><Badge tone="amber">Brecha</Badge><Badge tone="red">Riesgo / Silo</Badge><Badge>Neutral</Badge></div>
          </div>
          <div className="space-y-2">
            <p className="text-sm font-medium text-zinc-400">Menú e iconografía</p>
            <p className="text-sm text-zinc-300">Pestañas superiores con subrayado Hifa Menta en la activa; en móvil se desplazan horizontalmente con etiquetas cortas. Íconos de línea (Lucide, trazo 2 px, 16 px), siempre acompañados de texto.</p>
          </div>
        </Card>
      </Section>

      <Section n={6} title="Voz de marca">
        <Card className="grid gap-4 p-5 sm:grid-cols-3 text-sm">
          <div><p className="font-medium text-emerald-400">Clara</p><p className="text-zinc-400">Español natural, frases cortas, sin jerga innecesaria.</p></div>
          <div><p className="font-medium text-violet-300">Con fuente</p><p className="text-zinc-400">Cada respuesta dice de dónde salió. Si no lo sabe, lo dice.</p></div>
          <div><p className="font-medium text-amber-300">Respetuosa del foco</p><p className="text-zinc-400">Primero resuelve; solo interrumpe a una persona cuando hace falta.</p></div>
        </Card>
      </Section>
    </div>
  )
}
