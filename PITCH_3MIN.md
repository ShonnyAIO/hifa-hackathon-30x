# Hifa · Guion de pitch de 3 minutos (Hackathon 30X)

Guía cronometrada para presentar **Hifa** usando el **Tour para jueces** (Demo → Mi Clon → Marca), con preguntas ya probadas en vivo contra ShonnyProxy.

## Checklist 5 minutos antes de subir
1. Verificar ShonnyProxy activo: `curl http://localhost:3000/health` (debe responder `HEALTHY`).
2. App abierta en `http://localhost:5173/#/demo/onboarding` (mismo puerto `5173` para mantener `localStorage`).
3. En otra pestaña o previamente cargado: **Mi Clon** con «Cargar mi cerebro (CV + Laboratorio)» ya pulsado.
4. Probar 1 clic en `<SpeakButton>` para confirmar audio del proyector/equipo (`/api/tts` responde `200 audio/mpeg` en ~1.8 s).

---

## Estructura cronometrada (3:00 min)

### 0:00 – 0:25 · El problema (sin pantalla compleja)
> «En las empresas el conocimiento crítico no vive en documentos: vive en la cabeza de las personas. Cuando alguien sale, cambia de rol o se satura de interrupciones, el equipo se frena. **Hifa** es nuestro prototipo de Clones Cognitivos sobre un Segundo Cerebro —no oficial, creado por ShonnyOS para el reto de Mycelium en el Hackathon 30X— para que cada persona trabaje en conjunto con su propio clon.»

### 0:25 – 1:25 · Demo del reto con el Tour para jueces (pasos 1 a 5)
Pulsar **Tour para jueces** en la barra lateral:
1. **Motor IA agnóstico (10 s):** cambia de modelo en el selector. «La memoria vive en el Segundo Cerebro, no en el proveedor de IA.»
2. **Onboarding del Clon (15 s):** muestra estilo, autonomía (producción bloqueada a aprobación humana) y la entrevista de memoria tácita. Pulsa **Continuar a fuentes** (ya visible arriba sin scroll).
3. **Mapa de talento y memoria (15 s):** haz clic en **Clon de Mateo** (las demás líneas se atenúan) y luego en el filtro **Riesgo de bus factor**. «Detectamos 2 silos críticos y el clon responde sin interrumpir a Mateo.»
4. **Agente gestor (10 s):** menciona los 3 casos: escudo anti-interrupciones, delegación por habilidades blandas y reporte ejecutivo.
5. **Gobernanza (10 s):** «Cada área ve solo lo que debe; credenciales y salarios nunca salen de su dueño.»

### 1:25 – 2:35 · Mi Clon en vivo con datos reales (paso 6 del Tour)
Avanza al paso 6 (**Inicio** de Mi Clon) y pasa a **Preguntar**:
- **Truco de ritmo:** ShonnyProxy tarda entre **3.5 s y 15 s** según proveedor. Lanza la pregunta primero y, mientras responde, explica en voz alta: *«Esto consulta mi memoria real en JSON, cita la fuente `[n]`, y si algo no existe en mi memoria no lo inventa.»*
- Cuando llegue la respuesta, pulsa **Escuchar** (`SpeakButton`) 4–5 segundos para mostrar la voz en streaming (~1.8 s) y pasa brevemente por **Comunicar** («quita el humo y deja `[dato]` si falta evidencia»).

### 2:35 – 3:00 · Marca Hifa y cierre (paso 7 del Tour)
Avanza a **Marca** (`#/marca`):
> «Construimos Hifa con identidad propia, accesibilidad WCAG AA verificada, motor IA agnóstico y separación estricta entre demo y producto real. Hifa no reemplaza a las personas: protege su foco y multiplica su criterio.»

---

## Preguntas probadas en vivo (ShonnyProxy)

Probadas el 28 nov 2026 con el cerebro actual de Jonathan (28 memorias, Gemini vía ShonnyProxy):

| Orden sugerido | Pregunta | Tiempo medido | Qué demuestra ante jueces |
| --- | --- | --- | --- |
| **1 (Principal — más rápida)** | `¿Cómo explico mi impacto a un directivo sin exagerar?` | **3.76 s** | Responde con tono ejecutivo, cita `[1]` y `[2]`, trae la cifra del 80 % en Canguro C.A. y refuerza «sin vender humo». |
| **2 (Respaldo — métricas)** | `¿Qué proyecto mío tuvo el resultado más medible?` | **15.55 s** | Cita AlgoLearn (SUS 86.5/100, SEQ 4.6/5, 95 % éxito) `[3][5]` y conciliación bancaria en < 10 min en Canguro C.A. |
| **3 (Respaldo — criterio)** | `¿Qué criterio uso para decidir qué construir?` | **13.43 s** | Cita criterios personales `[3][4]` sobre innovación, arquitectura de software y cifras defendibles. |

## Plan B si falla el Wi‑Fi o el proxy
Si ShonnyProxy no responde, **Preguntar** cae automáticamente a búsqueda léxica local mostrando las memorias exactas con su fuente, sin romper la demo. Simplemente di: *«Incluso sin conexión al proveedor de IA, la memoria sigue viva y consultable en local.»*
