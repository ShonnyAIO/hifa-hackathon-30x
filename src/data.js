// Datos de demo: todo es local, no hay llamadas a APIs externas.

export const MODELS = [
  { id: 'claude', name: 'Claude Opus 5.5', vendor: 'Anthropic', color: '#d97757' },
  { id: 'gemini', name: 'Gemini 3.5 Flash', vendor: 'Google', color: '#4f8ff7' },
  { id: 'proxy', name: 'ShonnyProxy · Auto', vendor: 'Multi-proveedor', color: '#10b981' },
]

export const SOURCES = [
  { id: 'github', name: 'GitHub', detail: '42 repos · 3.1k commits', docs: 3120 },
  { id: 'clickup', name: 'ClickUp / Linear', detail: 'Sprint 14 · 186 tareas', docs: 186 },
  { id: 'slack', name: 'Slack / Telegram', detail: '18 canales · 12k mensajes', docs: 12040 },
  { id: 'drive', name: 'Google Drive / Notion', detail: '640 documentos', docs: 640 },
  { id: 'aws', name: 'AWS Docs', detail: '27 runbooks · 9 servicios', docs: 36 },
]

export const PEOPLE = [
  {
    id: 'mateo', name: 'Mateo', role: 'Tech Lead', area: 'Ingeniería',
    tech: ['Arquitectura Backend', 'Microservicios', 'Node.js', 'Webhooks'],
    soft: ['Resolución de Crisis', 'Liderazgo Técnico'],
    load: 78, color: '#10b981', sources: ['github', 'clickup', 'slack', 'drive'],
    silo: 'Webhook de inventario',
    sample: 'El webhook de inventario reintenta 3 veces con backoff exponencial; si ves 409, revisa la idempotency key antes de reintentar a mano.',
  },
  {
    id: 'alberto', name: 'Alberto', role: 'Infra & Cloud', area: 'Ingeniería',
    tech: ['AWS', 'PostgreSQL', 'Despliegues', 'Terraform'],
    soft: ['Comunicación Directa', 'Mentoría'],
    load: 54, color: '#8b5cf6', sources: ['github', 'drive', 'slack'],
    silo: 'Pipeline de despliegue AWS',
    sample: 'Los despliegues a producción salen por el pipeline blue/green; nunca toques la RDS primaria sin snapshot previo.',
  },
  {
    id: 'mariannys', name: 'Mariannys', role: 'Operaciones & Producto', area: 'Operaciones',
    tech: ['Logística', 'ERP', 'Flujos de Negocio'],
    soft: ['Empatía Operativa', 'Negociación'],
    load: 31, color: '#f59e0b', sources: ['clickup', 'drive', 'slack'],
    silo: null,
    sample: 'Operaciones acepta mover el corte de inventario a las 22:00 si se les avisa con 48 h y hay un responsable de guardia.',
  },
  {
    id: 'sofi', name: 'Sofi', role: 'Frontend & UX', area: 'Producto',
    tech: ['React', 'Design System', 'Accesibilidad'],
    soft: ['Síntesis Visual'],
    load: 62, color: '#ec4899', sources: ['github', 'drive'],
    silo: null,
    sample: 'Todos los componentes nuevos salen del Design System v2; si falta uno, se propone en #ds-propuestas antes de crearlo.',
  },
]

export const AREAS = ['Ingeniería', 'Operaciones', 'Ventas', 'Dirección']

export const DATA_CLASSES = [
  { id: 'entregas', name: 'Estados de entrega', sensitive: false },
  { id: 'docs', name: 'Documentación pública', sensitive: false },
  { id: 'arquitectura', name: 'Diagramas de arquitectura', sensitive: false },
  { id: 'incidentes', name: 'Post-mortems de incidentes', sensitive: false },
  { id: 'credenciales', name: 'Credenciales y llaves AWS', sensitive: true },
  { id: 'salarios', name: 'Salarios y evaluaciones', sensitive: true },
]

// Permisos iniciales: qué ve cada área del Clon de Ingeniería.
export const INITIAL_PERMS = {
  Ingeniería: { entregas: true, docs: true, arquitectura: true, incidentes: true, credenciales: false, salarios: false },
  Operaciones: { entregas: true, docs: true, arquitectura: false, incidentes: true, credenciales: false, salarios: false },
  Ventas: { entregas: true, docs: true, arquitectura: false, incidentes: false, credenciales: false, salarios: false },
  Dirección: { entregas: true, docs: true, arquitectura: true, incidentes: true, credenciales: false, salarios: false },
}

// Preguntas de la entrevista de memoria: lo que no está en ningún repositorio.
export const MEMORY_QUESTIONS = [
  { id: 'anecdota', label: 'Anécdota', q: '¿Cuál fue el incendio más grave que apagaste y cómo lo resolviste?', a: 'Black Friday 2025: el webhook de inventario duplicó pedidos. Lo cortamos con una idempotency key en Redis y un feature flag en 40 min.' },
  { id: 'arrepentimiento', label: 'Arrepentimiento', q: '¿Qué decisión técnica no volverías a tomar?', a: 'Desplegar un viernes sin rollback automático. Desde entonces todo release lleva blue/green y checklist de reversa.' },
  { id: 'criterio', label: 'Criterio', q: '¿Cómo decides si algo merece interrumpirte?', a: 'Solo si toca producción, dinero o un cliente bloqueado. Lo demás puede esperar a mi bloque de 16:00.' },
]
