# Cómo continuar Hifa con Claude Code

Guía de traspaso para el equipo. Hifa es el prototipo del **equipo ShonnyOS** para el **Hackathon 30X**, reto de Mycelium «Comienza con tu Segundo Cerebro».

## Antes de empezar

1. Abre Claude Code en la carpeta `mycelium/`. El archivo `CLAUDE.md` se carga solo y trae las reglas, el mapa del código y las trampas conocidas.
2. Pide a Jonathan la clave de Sol, o crea la tuya en https://www.buildsol.ai/api-keys. Luego, en la carpeta `mycelium/`:
   ```bash
   cp .env.example .env.local
   ```
   Pon la clave en `SOL_API_KEY=`. **No la pegues en el chat ni la subas al repositorio.**
3. Levanta ShonnyProxy (Docker, puerto 3000) si vas a usar la IA. Sin él, la app funciona en modo local.
4. Comprueba que todo arranca:
   ```bash
   npm install
   ```
   ```bash
   npm test
   ```
   ```bash
   npm run dev
   ```
5. En la app, pulsa "Explorar un Clon de ejemplo" (Valentina Ríos, persona ficticia) para tener datos con los que probar. Los cerebros reales van en `privado/`, que git ignora.

## Prompt para pegar en una sesión nueva

Copia esto, elige una tarea del backlog y reemplaza la última línea:

```text
Continúas el desarrollo de Hifa, un prototipo para el Hackathon 30X (reto de Mycelium
«Comienza con tu Segundo Cerebro»), desarrollado por el equipo ShonnyOS.
Lee primero CLAUDE.md: tiene las reglas, el mapa del código, las integraciones y las
trampas conocidas.

Estado actual:
- "Mi Clon" (datos reales): Inicio con red de memoria, Preguntar (IA con citas vía
  ShonnyProxy), Comunicar (borradores sin "humo" para directivos e inversionistas),
  Monitorear, Tendencias (Hacker News y GitHub en vivo), Crecer (planes de habilidades que
  se guardan) y Memoria. Los datos viven en localStorage y se importan/exportan en JSON.
- "Demo del reto" (datos de ejemplo de Mateo): Onboarding, Mapa de talento, Agente gestor,
  Gobernanza, y la guía de marca de Hifa.
- La voz sale de Sol (buildsol, plan Plus) por /api/tts en el servidor, reproducida en
  streaming (empieza a sonar en ~1.8 s).
- Pruebas: npm test (9 pruebas del backend de voz con mocks + autoverificación de la
  lógica del cerebro).

Cómo trabajamos:
- Primero lee el código que vas a tocar y repite en una línea lo que entendiste.
- Haz el cambio más pequeño que resuelva todo; reutiliza los componentes de src/ui.jsx y
  los tokens de src/brand.js.
- Si tocas la UI: compruébalo en el navegador en escritorio (1440 px) y móvil (375 px), y
  pide una crítica con ojos frescos antes de darlo por terminado.
- Corre npm test y npm run build antes de terminar.
- No inventes datos de la persona, no uses nombres ni marca de Mycelium y no expongas claves.
- Responde en español.

Tarea: <describe aquí qué quieres hacer>
```

## Backlog priorizado

**Para la entrega del hackathon**
1. **Ensayar el pitch de 3 minutos** con el "Tour para jueces": Demo → Mi Clon → Marca. Preparar 2 o 3 preguntas a Preguntar y Comunicar con respuestas ya probadas, porque el proxy tarda entre 2 y 15 s.
2. **Completar el cerebro de Jonathan:** faltan memorias de tipo *anécdota* (hay 1) y *arrepentimiento* (0), y Jonathan debe ajustar los niveles de habilidades, que fueron estimados.
3. **Validar las cifras del CV** que usa el Clon (80 % de eficiencia, menos de 10 minutos, más de 100 000 registros). Un inversionista va a preguntar cómo se midieron.

**Para publicar la app (no solo en local)**
4. Mover `server/tts.js` a una función serverless (por ejemplo, Vercel) con autenticación propia; hoy `/api/tts` solo existe en `npm run dev` y `npm run preview`.
5. Llamar al LLM desde el servidor, no desde el navegador: hoy el token del proxy queda guardado en el navegador de quien lo escribe.
6. Guardar el cerebro en una base de datos con cuentas de usuario; hoy vive en un solo navegador.

**Producto**
7. Conectores reales de fuentes (Gmail, Drive, Slack), como plantea el reto. Hoy la memoria se carga a mano o por JSON.
8. Búsqueda semántica (embeddings) en lugar de la búsqueda léxica de `brain.js`.
9. Voz clonada de Jonathan con Sol (`POST /v1/voices`), **solo con su consentimiento explícito**.
10. Demo: el botón principal del Onboarding queda bajo el primer pantallazo, y las líneas del Mapa de talento se cruzan; atenuar las que no están en foco.

## Decisiones ya tomadas (no reabrir sin motivo)

- **Marca propia "Hifa"** (las hifas son los filamentos del micelio), en vez de "Mycelium", para no hacerse pasar por la empresa.
- **Arquitectura de información:** "Mi Clon" (producto) separado de "Demo del reto" (historia para los jueces), siguiendo el mapa de contenido PDCC-IHC (Laboratorio 4).
- **Accesibilidad:** contraste AA como mínimo, etiquetas en tipo oración y una sola acción primaria por vista. Sale de la evaluación heurística de Nielsen (Laboratorio 8).
- **LLM vía ShonnyProxy** (multiproveedor, agnóstico) y **voz vía Sol**. La clave de Sol nunca toca el navegador.
- **El Clon no inventa:** responde con la memoria y cita `[n]`; si no sabe, lo dice. En Comunicar quita el "humo" y deja `[dato]` donde falta información.
