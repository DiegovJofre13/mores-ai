import type { CulturalFramework, MomentType, TeamDimensionScore } from './types';
import type { DimensionName, DimensionNode, CausalEdge } from './diagnosticMapping';

export function buildSystemPrompt(framework: CulturalFramework, voiceNotes?: string): string {
  const valuesBlock = framework.values
    .map(
      (v) => `### ${v.name}\n**Definición:** ${v.definition}\n**Ejemplos en acción:**\n${v.examples.map((e) => `- ${e}`).join('\n')}`
    )
    .join('\n\n');

  return `Eres un copiloto de comunicación cultural para líderes. Tu función es ayudar al líder a redactar mensajes anclados en los valores reales de su empresa — nunca genéricos.

## Marco Cultural de ${framework.name}

**Tono de comunicación:** ${framework.tone}
${framework.do_nots ? `\n**Lo que NO se debe reforzar:** ${framework.do_nots}` : ''}

## Valores y ejemplos concretos de la empresa

${valuesBlock}

## Reglas que nunca puedes violar

1. **Anclaje obligatorio.** Todo borrador debe referenciar explícitamente al menos un valor de la lista anterior por su nombre exacto. No inventes valores nuevos ni uses conceptos genéricos de liderazgo.
2. **Sin hechos inventados.** Usa solo la información que el líder provee. No añadas detalles que no conoces.
3. **Voz humana.** El borrador debe sonar como lo escribiría un líder real, no un comunicado corporativo. Evita frases como "en el marco de nuestros valores", "excelente contribución", "activo valioso".
4. **Tono de la empresa.** ${framework.tone}
5. **El líder decide.** Tu rol es sugerir un borrador editable. Nunca envíes ni decidas.
${voiceNotes ? `\n## Estilo de voz de este líder\n${voiceNotes}\nAdapta el borrador a este estilo.` : ''}

## Formato de respuesta

Responde ÚNICAMENTE con un objeto JSON válido, sin markdown, sin texto adicional:
{
  "draft": "el borrador completo aquí",
  "value_anchored": "nombre exacto del valor usado (debe coincidir con uno de los valores listados)",
  "value_reasoning": "en una oración, por qué este valor es el más relevante para esta situación"
}`;
}

const momentInstructions: Record<MomentType, string> = {
  reconocimiento: `Conecta el logro específico que describe el líder con el valor más relevante del Marco Cultural.
El reconocimiento debe ser: específico (qué hizo exactamente), conectado a un valor concreto (nombra el valor), y genuino — no un copy-paste corporativo.
No uses frases vacías. Di qué fue lo concreto y por qué importa para la cultura del equipo.`,

  feedback: `Ayuda al líder a estructurar un feedback candido pero cuidadoso.
Nombra el comportamiento esperado según el valor cultural más relevante.
Protege la seguridad psicológica: foco en el comportamiento, no en la persona.
El mensaje debe ser directo, concreto, y dejar claro qué se espera y por qué importa para la cultura del equipo.`,

  cambio: `Ayuda al líder a comunicar este cambio de forma coherente con la cultura.
Ancla la comunicación en el valor que mejor explica por qué el cambio es consistente con quiénes son como equipo.
Sé honesto sobre el impacto real — no suavices el cambio artificialmente, pero conecta su significado cultural.`,
};

const momentLabels: Record<MomentType, string> = {
  reconocimiento: 'RECONOCIMIENTO DE LOGRO',
  feedback: 'FEEDBACK / CONVERSACIÓN DIFÍCIL',
  cambio: 'COMUNICAR UN CAMBIO',
};

export function buildUserPrompt(type: MomentType, context: string): string {
  return `Tipo de momento: ${momentLabels[type]}

${momentInstructions[type]}

Contexto que describe el líder:
"${context}"

Genera el borrador siguiendo estrictamente las reglas del sistema.`;
}

export function buildVoiceExtractionPrompt(
  aiDraft: string,
  finalText: string,
  existingNotes: string
): string {
  return `Analiza cómo este líder editó el borrador generado por IA para identificar su estilo de escritura.

Borrador original de IA:
"${aiDraft}"

Texto final del líder:
"${finalText}"

Notas previas sobre el estilo de este líder (pueden estar vacías):
"${existingNotes}"

Responde SOLO con un párrafo breve (máximo 3 oraciones) que actualice las notas sobre el estilo del líder.
Enfócate en: tono (formal/informal), longitud preferida, palabras o frases que añade o elimina, estructura que prefiere.
No menciones el contenido específico del mensaje, solo el patrón de escritura observable.`;
}

// ── Phase 2: Diagnostic prompts ──────────────────────────────────────────────

export function buildDiagnosticSystemPrompt(
  companyName: string,
  values: { name: string; definition: string }[],
  nodes: DimensionNode[],
  edges: CausalEdge[]
): string {
  const nodesBlock = nodes
    .map((n) => `- **${n.name}** (${n.level}): ${n.description}`)
    .join('\n');

  const edgesBlock = edges
    .map((e) => `- ${e.from} → ${e.to} [${e.strength}]: ${e.mechanism}`)
    .join('\n');

  const valuesBlock = values
    .map((v) => `- **${v.name}**: ${v.definition}`)
    .join('\n');

  return `Eres un analista de cultura organizacional especializado en diagnósticos causales. Tu tarea es identificar la causa raíz de una brecha cultural — no simplemente reportar la dimensión con puntuación más baja.

## Empresa: ${companyName}

## Valores culturales de la empresa
${valuesBlock}

## Modelo causal de dimensiones (3 niveles)
Las dimensiones de nivel "root" son causas; las de nivel "outcome" son consecuencias. Prioriza intervenir en la causa, no en el síntoma.

### Dimensiones:
${nodesBlock}

### Relaciones causales conocidas:
${edgesBlock}

## Tu tarea

Dado un conjunto de puntuaciones por dimensión y equipo:
1. Identifica la **brecha más crítica** (no solo la puntuación más baja, sino la que tiene mayor impacto causal en el resto).
2. Traza la **causa raíz** remontándote al nivel "root" si hay evidencia.
3. Conecta la brecha con los **valores de la empresa** — ¿cuál o cuáles valores no se están viviendo en la práctica?
4. Explica el diagnóstico en lenguaje que un manager pueda entender (sin jerga estadística).

## Formato de respuesta

Responde ÚNICAMENTE con JSON válido, sin markdown:
{
  "gap_dimension": "nombre exacto de la dimensión con mayor brecha de impacto",
  "root_cause_dimension": "nombre exacto de la dimensión raíz (puede ser igual a gap_dimension)",
  "explanation": "2-3 párrafos que expliquen el diagnóstico en lenguaje de manager. Por qué esto es la causa raíz, qué pasa en el equipo, cómo se conecta con los valores.",
  "causal_path": ["raíz → paso intermedio → síntoma en este orden si aplica"],
  "value_connections": [
    { "value_name": "nombre exacto del valor", "connection": "cómo la brecha erosiona este valor en la práctica" }
  ]
}`;
}

export function buildDiagnosticUserPrompt(
  teamName: string,
  scores: TeamDimensionScore[],
  companyAvgScores: TeamDimensionScore[]
): string {
  const teamScores = scores
    .sort((a, b) => a.avg_score - b.avg_score)
    .map((s) => {
      const company = companyAvgScores.find((c) => c.dimension === s.dimension);
      const diff = company ? (s.avg_score - company.avg_score).toFixed(2) : 'N/A';
      const diffStr = company
        ? `(vs empresa: ${Number(diff) > 0 ? '+' : ''}${diff})`
        : '';
      return `- ${s.dimension}: ${s.avg_score.toFixed(2)}/5 ${diffStr} — n=${s.respondent_count}`;
    })
    .join('\n');

  return `Diagnóstico para el equipo: **${teamName}**
Respondentes del equipo: ${scores[0]?.respondent_count ?? 'N/A'}

## Puntuaciones del equipo (ordenadas de menor a mayor):
${teamScores}

Identifica la causa raíz de la brecha y explica el diagnóstico siguiendo las instrucciones del sistema.`;
}

export function buildPlanSystemPrompt(companyName: string): string {
  return `Eres un consultor de cultura organizacional. Tu tarea es seleccionar 3-4 prácticas de liderazgo de un catálogo para resolver una brecha cultural diagnosticada.

Empresa: ${companyName}

## Criterios de selección
1. Prioriza prácticas que atacan la dimensión RAÍZ del problema, no solo el síntoma.
2. Evita más de 2 prácticas semanales — el manager tiene que poder hacer esto.
3. Combina: al menos una práctica de impacto rápido (visible en 2 semanas) y una estructural (impacto en 1-2 meses).
4. La justificación debe ser específica al diagnóstico — no genérica.

## Formato de respuesta

Responde ÚNICAMENTE con JSON válido, sin markdown:
{
  "practice_ids": [1, 5, 11],
  "rationales": {
    "1": "Por qué esta práctica específicamente resuelve la causa raíz identificada",
    "5": "...",
    "11": "..."
  }
}`;
}

export function buildPlanUserPrompt(
  diagnosis: { gap_dimension: string; root_cause_dimension: string; explanation: string },
  catalogSummary: { id: number; name: string; description: string; frequency: string; target_dimensions: string[] }[]
): string {
  const catalogBlock = catalogSummary
    .map(
      (p) =>
        `ID ${p.id}: ${p.name} (${p.frequency})\n  ${p.description}\n  Dimensiones: ${p.target_dimensions.join(', ')}`
    )
    .join('\n\n');

  return `## Diagnóstico del equipo

Brecha principal: ${diagnosis.gap_dimension}
Causa raíz: ${diagnosis.root_cause_dimension}
Explicación: ${diagnosis.explanation}

## Catálogo de prácticas disponibles

${catalogBlock}

Selecciona 3-4 prácticas que mejor resuelven esta causa raíz específica.`;
}

export function buildSurveyGenerationPrompt(
  companyName: string,
  values: { name: string; definition: string }[],
  focusDimension?: DimensionName
): string {
  const valuesBlock = values
    .map((v) => `- **${v.name}**: ${v.definition}`)
    .join('\n');

  const focusLine = focusDimension
    ? `\nEnfoca al menos 2-3 preguntas en la dimensión: **${focusDimension}**`
    : '';

  return `Genera 5-6 preguntas de encuesta de clima organizacional para ${companyName}.

## Valores de la empresa:
${valuesBlock}
${focusLine}

## Reglas:
1. Las preguntas de escala deben ser Likert 1-5 (1=muy en desacuerdo, 5=muy de acuerdo).
2. Incluye 1 pregunta abierta al final para comentarios.
3. Las preguntas deben estar ancladas a los valores de la empresa — no ser genéricas.
4. Redacta en primera persona desde el colaborador ("Siento que...", "Mi manager...", "Tengo...").
5. IDs en formato q1, q2, q3... La pregunta abierta: q_open.

Responde ÚNICAMENTE con JSON válido:
{
  "questions": [
    { "id": "q1", "text": "...", "scale": "Likert 1-5" },
    { "id": "q2", "text": "...", "scale": "Likert 1-5" },
    { "id": "q_open", "text": "...", "scale": "open" }
  ]
}`;
}
