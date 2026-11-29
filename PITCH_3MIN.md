# Hifa · Guion de pitch de 3 minutos (Hackathon 30X)

Material:
- [pitch/Hifa-Pitch-Hackathon30X.pdf](pitch/Hifa-Pitch-Hackathon30X.pdf): 8 diapositivas, más un anexo de fuentes.
- [pitch/Hifa-Demo.mp4](pitch/Hifa-Demo.mp4): video de 89 s, narrado con la voz de Sol.

Cada diapositiva dice qué criterio de evaluación cubre:

| Criterio | Peso | Diapositivas |
|---|---|---|
| Impacto en el reto | 30 % | 2, 3, 7 |
| Innovación | 20 % | 5 |
| Viabilidad técnica | 20 % | 4 (video), 5 |
| Viabilidad de implementación | 20 % | 6 |
| Presentación | 10 % | todo el guion |

**Confidencialidad:** el video usa a **Valentina Ríos, de «Distribuidora Nova»**, una persona y una empresa ficticias. Su correo y su teléfono son de ejemplo (`example.com`, `+58 412 000 0000`), y en pantalla siempre se ve el sello «Demo con datos ficticios». No aparece ningún CV ni dato real.

## Checklist 5 minutos antes

1. Abre el PDF en pantalla completa y deja el video listo en otra pestaña, con el sonido probado.
2. Ten abierta https://hifa-clones.vercel.app por si un jurado pide verla en vivo. El código de acceso está en `mycelium/codigo-jueces.local`.
3. Cronómetro visible: el video ocupa 1:29 de los 3:00.

## Guion cronometrado (3:00)

### 0:00 – 0:10 · Diapositiva 1, portada
> «Somos el equipo ShonnyOS. Hifa hace que tu conocimiento trabaje aunque tú no estés.»

### 0:10 – 0:30 · Diapositiva 2, el problema con cifras
> «Cada persona pierde 5,3 horas por semana esperando información o rehaciendo lo que otro ya sabe, y el 42 % del conocimiento de una empresa lo tiene una sola persona. Cada interrupción le cuesta al experto unos 23 minutos para retomar lo que hacía. Las fuentes están al pie.»

### 0:30 – 0:42 · Diapositiva 3, la solución
> «Hifa captura lo que sabe una persona, aunque no esté escrito en ningún documento, y lo convierte en un Clon que responde por ella, con sus cifras y citando de dónde sale cada dato.»

### 0:42 – 2:11 · Diapositiva 4, video (89 s)
Pon el video y **no hables encima**: ya viene narrado. Muestra:
- la bienvenida, con cuenta obligatoria;
- el CV convertido en borrador, quitando antes correos, teléfonos y enlaces;
- la entrevista, que solo pregunta lo que falta;
- Preguntar, con citas;
- Conversar por voz, con el checklist automático;
- la confidencialidad.

### 2:11 – 2:25 · Diapositiva 5, innovación y viabilidad técnica
> «No es un chat genérico: no inventa, cita la fuente y guarda lo que no está en los documentos. Y ya funciona en línea: el borrador sale en 3,4 segundos, la voz en 1,8, y hay 20 pruebas automáticas.»

### 2:25 – 2:43 · Diapositiva 6, confidencialidad y adopción
> «La información de la empresa no tiene que salir de la empresa. Las claves viven en el servidor, y cada empresa puede usar su propio modelo o uno local en su red, sin cambiar el código. Lo siguiente, antes de un piloto, es cifrar el cerebro con una clave que solo tenga la persona.»

### 2:43 – 3:00 · Diapositivas 7 y 8, impacto y pedido
> «Con 50 personas, solo buscar información cuesta unos 100 mil dólares al año. Donde hay un buscador interno, ese tiempo baja tres cuartas partes; si Hifa logra la mitad, son 50 mil. Pedimos un piloto de 30 días con un área de 10 a 20 personas, para medirlo antes y después. Hifa no reemplaza a las personas: protege su foco y conserva su criterio.»

## Si te falta tiempo

- **Diapositiva 5:** di solo la segunda frase. El video ya mostró la innovación.
- **Video:** si hace falta, ponlo a 1,1× (dura unos 81 s). La voz se entiende bien a esa velocidad.

## Preguntas probables del jurado

| Pregunta | Respuesta corta |
|---|---|
| ¿De dónde salen las cifras? | Anexo de la diapositiva 9: Panopto 2018, APQC 2021 y Gloria Mark (UC Irvine). El costo por hora y el tamaño del equipo son supuestos que se reemplazan por los de la empresa. |
| ¿Qué pasa si nos hackean? | Hoy el cerebro se guarda en Supabase con reglas por usuario. Lo siguiente es cifrarlo con una clave que solo tiene la persona, para que un robo de la base no sirva de nada. |
| ¿Qué modelo de IA usan? | El que elija la empresa: su contrato, uno local (Ollama o vLLM) o nuestro proxy. No dependemos de un proveedor. |
| ¿Funciona sin internet? | La IA puede correr en la red de la empresa. La voz hoy usa Sol en la nube; existen alternativas locales. |

## Regenerar el material

```bash
node pitch/demo/record.mjs
```

```bash
node pitch/demo/build.mjs
```

El primer comando graba la app local (`npm run dev` debe estar corriendo) y el segundo monta la narración. El guion y los textos están en `pitch/demo/narration.json`. Si cambias la narración, antes regenera los audios con Sol: `node pitch/demo/voices.mjs`.
