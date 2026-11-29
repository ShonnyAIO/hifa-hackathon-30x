# Hifa · Clones Cognitivos — contexto para Claude Code

Prototipo para el **Hackathon 30X**, reto de Mycelium «Comienza con tu Segundo Cerebro». Desarrollado por el **equipo ShonnyOS**. Toda la interfaz está en español.

## Reglas que no se rompen

- **Hifa no es Mycelium.** Mycelium es una empresa real (mycelium-ai.co). Nunca uses su logo, sus nombres de producto (Amanita, honguitos, Pregúntale, Bandeja…) ni nada que sugiera que esto es suyo. El aviso de prototipo no oficial (`BRAND.disclaimer`) y la mención al Hackathon 30X deben seguir visibles en la barra lateral, el pie y la guía de marca.
- **Crédito de autor:** `BRAND.author` = "Desarrollado por el equipo ShonnyOS". Se cambia solo en `src/brand.js`.
- **Claves solo en el servidor.** `SOL_API_KEY` vive en `.env.local` (ignorado por git) y la lee únicamente `vite.config.js` → `server/tts.js`. Nunca uses el prefijo `VITE_` ni la pongas en el navegador, en logs ni en el chat.
- **No inventes datos de la persona.** Las memorias semilla (`src/seeds/*.json`) salen del CV, de los PDF de `../Laboratorio` y de lo que dijo el usuario. No metas teléfono, correo, cédula ni LinkedIn.
- **Honestidad en la UI:** lo simulado se dice simulado. La "Demo del reto" usa datos de ejemplo (Mateo); "Mi Clon" usa datos reales.

## Ejecutar y probar

```bash
npm run dev     # http://localhost:5173 (los datos del cerebro se guardan por origen: el puerto importa)
npm test        # backend de voz con mocks + lógica del cerebro
npm run build
npm run lint    # oxlint
```

Para trabajar en la UI, levántala y mírala en el navegador (escritorio 1440 px y móvil 375 px) antes de dar algo por terminado.

## Mapa del código

| Archivo | Qué es |
|---|---|
| `src/App.jsx` | Shell: barra lateral (escritorio) y barra inferior + hoja "Más" (móvil), rutas `#/…`, tour para jueces, franja de la demo (aviso de datos de ejemplo y botón del tour) |
| `src/useBrain.js` | Estado del cerebro (localStorage `mycelium.brain.v1`), importar/exportar/borrar, `useRoute` con hash |
| `src/brain.js` | Lógica pura: tipos de memoria, `validateBrain` (frontera de confianza al importar), búsqueda léxica, detector de tono/"humo", borradores, planes de práctica |
| `src/llm.js` | Cliente de ShonnyProxy (`/v1/chat/completions`, compatible con OpenAI), `persona()` y bloque de memoria con citas `[n]` |
| `src/tts-text.js` | Limpia texto para voz (quita `[n]` y markdown) y lo divide por frases (máx. 3000 caracteres por pedido) |
| `server/tts.js` | `POST /api/tts` → SDK `buildsol` (Sol). Valida, limita por cliente (20 pedidos y 8000 caracteres por minuto), reenvía MP3 en streaming, no reintenta |
| `server/stt.js` | `POST /api/stt` (audio crudo webm/wav/mp3/m4a/flac, máx. 4 MB) → Sol `transcriptions` en español. Con auth, límite por cliente e `Idempotency-Key`. La transcripción se cobra en USD aparte de la voz |
| `src/ui.jsx` | Componentes base (`Card`, `Badge`, `Button`, `Field`, `Radar`), `SpeakButton` (voz en streaming con MediaSource y respaldo; `autoPlay` en Conversar) y `MicButton` (nota de voz → `/api/stt`; un toque graba, otro envía, corte a los 3 min) |
| `src/brand.js` · `src/Logo.jsx` | Marca: nombre, paleta, contraste WCAG calculado, escala tipográfica, isotipo |
| `src/views/brain/*` | Mi Clon: Home, Ask, Talk (Conversar por voz + checklist de necesidades en `brain.needs`), Memory, Communication, Monitoring, Trends, Skills, Setup, `ai.jsx` (useAI, AIResult, AISettings) |
| `src/views/*.jsx` | Demo del reto: Onboarding, TalentMap, Agent, Governance, BrandGuide |
| `src/seeds/` | `ejemplo.json` (Valentina Ríos, persona ficticia: el «Clon de ejemplo» público) y `laboratorio.json`. Los cerebros reales van en `privado/` (ignorado por git), nunca en el repositorio |

## Integraciones

- **LLM: ShonnyProxy**, en Docker en `http://localhost:3000` (repositorio `03_LLM_INFRA_AND_PROXIES/shonny-proxy`). Rota entre proveedores gratuitos (Gemini, Groq, Cerebras…) y devuelve `provider`. Tarda unos 2–15 s. La versión en Vercel exige `Authorization: Bearer`. Si no responde, cada sección cae a modo local.
- **Voz: Sol (buildsol.ai), plan Plus.** Endpoint `POST /v1/text-to-speech` vía el SDK `buildsol`. El primer byte llega en ~1.2–1.9 s; el cliente reproduce mientras llega, así que empieza a sonar en ~1.8 s. Para cualquier cambio, consulta antes https://www.buildsol.ai/sol-api.md.
- **Tendencias:** APIs públicas sin clave (Hacker News Algolia y GitHub Search, límite de unas 10 búsquedas por minuto).

## Convenciones de UI

- Tokens de `brand.js`: Tinta `#09090B`, Grafito `#121216`, Hifa Menta `#10B981` (acciones), Violeta Neural `#8B5CF6` (IA y habilidades blandas), botón de IA `bg-violet-600` con texto blanco (AA), Ámbar (brechas), Rosa (riesgo).
- El texto secundario usa como mínimo `text-zinc-400`; `zinc-500` no cumple AA sobre el fondo.
- Etiquetas en tipo oración, sin MAYÚSCULAS ni tracking. Mayúscula solo al inicio, salvo nombres propios y "Clon" o "Segundo Cerebro".
- Una sola acción primaria por vista. Las acciones que llaman a la IA van en violeta.
- La voz siempre con `<SpeakButton text=… />`; las respuestas de IA con `<AIResult ai=… />`, que limpia el markdown.
- Toques de 44 px en móvil y foco visible.
- Para cambios visuales: captura escritorio y móvil, y pide una crítica con ojos frescos (skill `screenshot-critique`) antes de darlos por buenos.

## Trampas conocidas

- En el plugin de Vite, `configureServer` **no debe devolver nada**: si devuelve una función, Vite la ejecuta como hook posterior y el servidor no arranca.
- `lucide-react` ya no trae íconos de marca (`Github` no existe; se usa `GitBranch`).
- En Linux, el navegador no expone voces del sistema (`speechSynthesis.getVoices()` devuelve 0); por eso la voz sale del servidor.
- localStorage depende del origen: si Vite cae en 5174 en vez de 5173, el cerebro aparece vacío.
- `validateBrain` descarta los campos que no conoce. Si agregas un campo nuevo (como `skills[].plan`), agrégalo ahí y en `src/brain.test.js`, o se pierde al recargar.
