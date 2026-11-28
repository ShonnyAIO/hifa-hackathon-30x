<p align="center">
  <img src="public/favicon.svg" alt="Hifa" height="72">
  &nbsp;&nbsp;&nbsp;
  <img src="public/brand/30x-logo.svg" alt="Hackathon 30X" height="72">
</p>

# Hifa · Clones Cognitivos sobre tu Segundo Cerebro

Prototipo creado para el **Hackathon 30X**, en respuesta al **reto de Mycelium «Comienza con tu Segundo Cerebro»**. No es un producto oficial de Mycelium; Mycelium y su marca pertenecen a sus fundadoras. El logo de 30X se usa solo para identificar el evento donde participa el proyecto.

Desarrollado por el **equipo ShonnyOS**.

Hifa captura la memoria de una persona (conocimiento, experiencias, anécdotas, arrepentimientos, criterios y tendencias) y la convierte en un Clon que responde con esa memoria, cita de dónde sale cada dato y dice cuando no lo sabe.

- **App en vivo:** https://hifa-clones.vercel.app
- **Pitch para la entrega:** [pitch/Hifa-Pitch-Hackathon30X.pdf](pitch/Hifa-Pitch-Hackathon30X.pdf). Para regenerarlo, edita `pitch/pitch.html` e imprímelo a PDF con Chrome.
- **Guion de 3 minutos:** [PITCH_3MIN.md](PITCH_3MIN.md)
- **Traspaso al equipo:** [PROMPT_CONTINUAR.md](PROMPT_CONTINUAR.md) y [CLAUDE.md](CLAUDE.md)

## Ejecutar

```bash
cp .env.example .env.local   # completa las claves; nunca lo subas al repositorio
npm install
npm run dev      # http://localhost:5173
npm test         # pruebas del servidor (con mocks) y de la lógica del cerebro
npm run build
```

## Integraciones

Todas las claves viven solo en el servidor: ninguna variable usa el prefijo `VITE_`, así que nunca entran al bundle del navegador. En local las monta `vite.config.js`; en Vercel, las funciones de `api/`.

| Endpoint | Servicio | Variables |
|---|---|---|
| `/api/llm` | Motor de IA compatible con OpenAI: ShonnyProxy, el modelo de la empresa o uno local | `LLM_API_URL`, `LLM_API_KEY`, `LLM_MODEL`, `LLM_TIMEOUT_MS` (o `SHONNY_PROXY_*`) |
| `/api/tts` | Sol · buildsol.ai: voz del Clon (SDK `buildsol`, plan Plus) | `SOL_API_KEY` |
| `/api/stt` | Sol: notas de voz a texto para Conversar y la entrevista del registro (se cobra en USD aparte) | `SOL_API_KEY` |
| `/api/embed` | Embeddings para búsqueda semántica (opcional) | `EMBEDDINGS_API_URL`, `EMBEDDINGS_API_KEY`, `EMBEDDINGS_MODEL` |
| `/api/auth`, `/api/brain` | Supabase: cuentas y cerebro por usuario (`supabase/schema.sql`) | `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY` |
| `/api/connectors` | Slack y Google (opcional) | `SLACK_BOT_TOKEN`, `GOOGLE_ACCESS_TOKEN` |

Sin ShonnyProxy, cada sección cae a modo local. Sin `SOL_API_KEY`, `/api/tts` responde 503 con instrucciones.

## Usar el modelo de la empresa o uno local

Hifa no depende de un proveedor: el servidor habla con cualquier API compatible con OpenAI. Así, la información de una empresa puede quedarse bajo su propio contrato, o dentro de su red.

- **Modelo de la empresa:** apunta `LLM_API_URL` y `LLM_API_KEY` al servicio que ya tiene contratado y fija `LLM_MODEL`. Pruébalo antes: no todos los servicios usan exactamente el formato de OpenAI.
- **Modelo local con Ollama:**
  ```bash
  ollama pull qwen2.5:7b
  ollama serve
  ```
  En `.env.local`: `LLM_API_URL=http://localhost:11434`, `LLM_MODEL=qwen2.5:7b` y, sin GPU, `LLM_TIMEOUT_MS=180000`. Reinicia `npm run dev`.
- **Lo que no cubre:** la voz y las notas de voz siguen pasando por Sol, y los embeddings usan `EMBEDDINGS_API_URL` (Ollama también los ofrece en `/v1/embeddings`).

## Observaciones de la revisión (28 nov 2026)

Estado: 15 pruebas pasan, `npm run build` sale bien y `oxlint` solo da avisos menores.

**Antes de publicar en Vercel (importante)**

1. **Voz e IA quedan públicas por defecto.** En [server/auth.js](server/auth.js), una solicitud sin token se acepta si no están `HIFA_API_TOKEN` ni `REQUIRE_AUTH=true`. En Vercel, cualquiera podría gastar los créditos de Sol y del proxy. Configura `REQUIRE_AUTH=true` (o `HIFA_API_TOKEN`) en las variables del proyecto.
2. **El límite de solicitudes vive en memoria.** En funciones serverless cada instancia tiene su propio contador, así que no frena el abuso. Hace falta un límite compartido (por ejemplo, en la base de datos o un KV) o un firewall con límite de tasa.

**Detalles**

3. Con `HIFA_API_TOKEN` todos los clientes comparten el usuario `api-token`, que no es un UUID válido para la tabla `brains`. Guardar el cerebro en la nube solo funciona con cuentas de Supabase.
4. Avisos de `oxlint`: `setState` dentro de efectos (`src/ui.jsx`, `src/App.jsx`, `src/views/brain/Account.jsx`), `Date.now()` durante el render (`src/views/brain/Monitoring.jsx`) y una exportación que no es componente en `Account.jsx`.

**Contenido y pitch**

5. Validar cómo se midieron las cifras del CV (80 % de eficiencia, menos de 10 minutos, más de 100 000 registros) antes de usarlas con inversionistas; por eso no están en el PDF del pitch.
6. Completar memorias de tipo anécdota (hay 1) y arrepentimiento (0), y que Jonathan ajuste los niveles de sus habilidades, que fueron estimados.
7. Voz clonada solo con consentimiento explícito.
