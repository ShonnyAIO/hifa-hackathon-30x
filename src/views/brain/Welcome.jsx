import { PlayCircle, Sparkles, ShieldCheck } from 'lucide-react'
import { validateBrain } from '../../brain'
import shonny from '../../seeds/shonny.json'
import { Button, Card } from '../../ui'
import { AuthForm } from './Account'

// Antes de crear un Clon propio hay que tener cuenta: así el cerebro queda guardado y la IA y la voz quedan autorizadas.
// Quien solo quiere mirar entra a la demo sin registrarse.
export default function Welcome({ account, go, onExample }) {
  return (
    <div className="mx-auto max-w-4xl">
      <div className="text-center">
        <h1 className="text-3xl font-semibold tracking-tight">Crea tu Clon o mira cómo funciona</h1>
        <p className="mx-auto mt-2 max-w-xl text-zinc-400">Para crear tu propio Segundo Cerebro necesitas una cuenta. Si solo quieres conocer Hifa, entra a la demo sin registrarte.</p>
        <a href="#ver-demo" onClick={(e) => { e.preventDefault(); document.getElementById('ver-demo')?.scrollIntoView({ behavior: 'smooth' }) }} className="mt-3 inline-flex min-h-11 items-center text-sm font-medium text-violet-300 underline underline-offset-4 md:hidden">Ver la demo sin registrarme</a>
      </div>

      <div className="mt-8 grid gap-5 md:grid-cols-2">
        <Card className="p-6">
          <h2 className="flex items-center gap-2 text-lg font-semibold"><Sparkles className="size-5 text-emerald-400" />Crear mi Clon</h2>
          <p className="mt-1 text-sm text-zinc-400">Tu cerebro se guarda en tu cuenta y lo abres desde cualquier dispositivo. Luego respondes la entrevista por escrito o con notas de voz.</p>
          <AuthForm account={account} initialMode="signup" />
        </Card>

        <Card className="flex scroll-mt-20 flex-col p-6" id="ver-demo">
          <h2 className="flex items-center gap-2 text-lg font-semibold"><PlayCircle className="size-5 text-violet-300" />Ver la demo</h2>
          <p className="mt-1 text-sm text-zinc-400">Sin registrarte. Los datos son de ejemplo y nada de lo que hagas se guarda en una cuenta.</p>
          <div className="mt-5 space-y-3">
            <Button variant="ghost" className="w-full" onClick={() => go('demo/onboarding')}><PlayCircle className="size-4" />Recorrer la demo del reto</Button>
            <Button variant="ghost" className="w-full" onClick={() => onExample(validateBrain(shonny))}>Explorar el Clon de ejemplo (Jonathan)</Button>
          </div>
          <p className="mt-auto flex gap-2 pt-6 text-xs text-zinc-400"><ShieldCheck className="size-4 shrink-0 text-zinc-400" />Para usar la IA y la voz en la demo, inicia sesión o escribe el código de acceso en «Motor IA».</p>
        </Card>
      </div>
    </div>
  )
}
