// Causal model of culture dimensions — the diagnostic intelligence of Mores

export type DimensionName =
  | 'Liderazgo y confianza'
  | 'Comunicación'
  | 'Seguridad psicológica'
  | 'Reconocimiento'
  | 'Feedback'
  | 'Desarrollo y carrera'
  | 'Pertenencia e inclusión'
  | 'Alineación con la misión'
  | 'Alineación con valores'
  | 'Autonomía'
  | 'Carga de trabajo'
  | 'Intención de recomendar';

export type CausalLevel = 'root' | 'process' | 'outcome';

export interface DimensionNode {
  name: DimensionName;
  level: CausalLevel;
  description: string;
}

export interface CausalEdge {
  from: DimensionName;
  to: DimensionName;
  strength: 'strong' | 'moderate' | 'weak';
  mechanism: string;
}

// Question → Dimension mapping (matches quipu_encuesta_diccionario.csv)
export const QUESTION_DIMENSION_MAP: Record<string, DimensionName> = {
  q1_lead_trust: 'Liderazgo y confianza',
  q2_lead_comm: 'Comunicación',
  q3_psafety_speak: 'Seguridad psicológica',
  q4_psafety_mistake: 'Seguridad psicológica',
  q5_recog_freq: 'Reconocimiento',
  q6_recog_fair: 'Reconocimiento',
  q7_feedback: 'Feedback',
  q8_growth: 'Desarrollo y carrera',
  q9_belong: 'Pertenencia e inclusión',
  q10_mission: 'Alineación con la misión',
  q11_values_understand: 'Alineación con valores',
  q12_values_lived: 'Alineación con valores',
  q13_autonomy: 'Autonomía',
  q14_workload: 'Carga de trabajo',
  q15_enps: 'Intención de recomendar',
};

export const QUESTION_TEXTS: Record<string, string> = {
  q1_lead_trust: 'Confío en las decisiones del equipo de liderazgo',
  q2_lead_comm: 'El liderazgo comunica de forma clara y transparente',
  q3_psafety_speak: 'Puedo expresar desacuerdo sin miedo a consecuencias',
  q4_psafety_mistake: 'Puedo admitir un error sin que se use en mi contra',
  q5_recog_freq: 'Recibo reconocimiento cuando hago un buen trabajo',
  q6_recog_fair: 'El reconocimiento en mi equipo es justo',
  q7_feedback: 'Recibo feedback útil para mejorar mi desempeño',
  q8_growth: 'Veo oportunidades de crecimiento en la empresa',
  q9_belong: 'Siento que pertenezco y puedo ser yo mismo/a',
  q10_mission: 'Entiendo cómo mi trabajo conecta con la misión',
  q11_values_understand: 'Entiendo los valores de la empresa',
  q12_values_lived: 'Los líderes modelan los valores en la práctica',
  q13_autonomy: 'Tengo autonomía para tomar decisiones en mi trabajo',
  q14_workload: 'Mi carga de trabajo es sostenible',
  q15_enps: 'Recomendaría este lugar como un buen lugar para trabajar',
};

// Keyword-based fallback for non-standard column names
export function inferDimension(columnName: string): DimensionName | null {
  const col = columnName.toLowerCase();
  if (col.includes('psafety') || (col.includes('safety') && !col.includes('un'))) return 'Seguridad psicológica';
  if (col.includes('speak') || col.includes('mistake') || col.includes('fear')) return 'Seguridad psicológica';
  if (col.includes('lead') || col.includes('trust') || col.includes('confian')) return 'Liderazgo y confianza';
  if (col.includes('comm') || col.includes('transparenc') || col.includes('comunic')) return 'Comunicación';
  if (col.includes('recog') || col.includes('reconoc')) return 'Reconocimiento';
  if (col.includes('feedback') || col.includes('feed')) return 'Feedback';
  if (col.includes('growth') || col.includes('develop') || col.includes('career') || col.includes('carrer')) return 'Desarrollo y carrera';
  if (col.includes('belong') || col.includes('inclus') || col.includes('pertenen')) return 'Pertenencia e inclusión';
  if (col.includes('mission') || col.includes('purpose') || col.includes('mision')) return 'Alineación con la misión';
  if (col.includes('value') || col.includes('valor')) return 'Alineación con valores';
  if (col.includes('autonom')) return 'Autonomía';
  if (col.includes('workload') || col.includes('work_life') || col.includes('carga') || col.includes('sustain')) return 'Carga de trabajo';
  if (col.includes('enps') || col.includes('recommend') || col.includes('recomiend')) return 'Intención de recomendar';
  return null;
}

export const DIMENSION_NODES: DimensionNode[] = [
  {
    name: 'Seguridad psicológica',
    level: 'root',
    description: 'La percepción de que es seguro expresar opiniones, cometer errores y hablar con franqueza sin consecuencias negativas.',
  },
  {
    name: 'Liderazgo y confianza',
    level: 'root',
    description: 'El grado de confianza en las decisiones y la transparencia del liderazgo.',
  },
  {
    name: 'Alineación con la misión',
    level: 'root',
    description: 'La claridad de cómo el trabajo de cada persona conecta con el propósito mayor de la organización.',
  },
  {
    name: 'Comunicación',
    level: 'process',
    description: 'La efectividad y transparencia con que fluye la información en el equipo y desde el liderazgo.',
  },
  {
    name: 'Feedback',
    level: 'process',
    description: 'La calidad y frecuencia del feedback que reciben las personas para mejorar su desempeño.',
  },
  {
    name: 'Reconocimiento',
    level: 'process',
    description: 'La frecuencia y calidad del reconocimiento por el trabajo realizado.',
  },
  {
    name: 'Desarrollo y carrera',
    level: 'process',
    description: 'Las oportunidades de crecimiento profesional disponibles.',
  },
  {
    name: 'Carga de trabajo',
    level: 'process',
    description: 'La percepción de sostenibilidad de la carga de trabajo.',
  },
  {
    name: 'Autonomía',
    level: 'process',
    description: 'El grado de control sobre el propio trabajo y las decisiones.',
  },
  {
    name: 'Pertenencia e inclusión',
    level: 'outcome',
    description: 'La sensación de ser aceptado, valorado y poder ser auténtico en el equipo.',
  },
  {
    name: 'Alineación con valores',
    level: 'outcome',
    description: 'El grado en que las personas entienden los valores y los ven modelados en la práctica.',
  },
  {
    name: 'Intención de recomendar',
    level: 'outcome',
    description: 'La probabilidad de recomendar la empresa como un buen lugar para trabajar (eNPS).',
  },
];

// Causal relationships: if A is low, it tends to cause B to suffer
export const CAUSAL_EDGES: CausalEdge[] = [
  {
    from: 'Seguridad psicológica',
    to: 'Feedback',
    strength: 'strong',
    mechanism: 'Sin seguridad psicológica, las personas no dan ni reciben feedback honesto por miedo a consecuencias negativas.',
  },
  {
    from: 'Seguridad psicológica',
    to: 'Alineación con valores',
    strength: 'strong',
    mechanism: 'Los valores que requieren candor o franqueza no pueden vivirse si el entorno no se siente seguro para hablar.',
  },
  {
    from: 'Seguridad psicológica',
    to: 'Pertenencia e inclusión',
    strength: 'moderate',
    mechanism: 'La pertenencia requiere poder ser auténtico; sin seguridad psicológica esto no es posible.',
  },
  {
    from: 'Liderazgo y confianza',
    to: 'Seguridad psicológica',
    strength: 'strong',
    mechanism: 'Los líderes modelan qué es seguro decir y hacer; sin confianza en el liderazgo, el equipo no se siente seguro.',
  },
  {
    from: 'Liderazgo y confianza',
    to: 'Comunicación',
    strength: 'strong',
    mechanism: 'Si el liderazgo no es confiable, la comunicación pierde credibilidad y efectividad.',
  },
  {
    from: 'Liderazgo y confianza',
    to: 'Alineación con la misión',
    strength: 'moderate',
    mechanism: 'La confianza en el liderazgo es prerequisito para creer en la dirección estratégica que propone.',
  },
  {
    from: 'Comunicación',
    to: 'Alineación con valores',
    strength: 'moderate',
    mechanism: 'Los valores se refuerzan o erosionan según cómo comunica el liderazgo en la práctica.',
  },
  {
    from: 'Comunicación',
    to: 'Autonomía',
    strength: 'moderate',
    mechanism: 'La falta de comunicación de contexto y prioridades reduce la capacidad de tomar decisiones autónomas.',
  },
  {
    from: 'Reconocimiento',
    to: 'Intención de recomendar',
    strength: 'strong',
    mechanism: 'El reconocimiento es uno de los predictores más fuertes de satisfacción y retención.',
  },
  {
    from: 'Reconocimiento',
    to: 'Pertenencia e inclusión',
    strength: 'moderate',
    mechanism: 'Sentirse reconocido es un componente central de sentirse valorado y perteneciente.',
  },
  {
    from: 'Carga de trabajo',
    to: 'Intención de recomendar',
    strength: 'strong',
    mechanism: 'Una carga insostenible es un predictor directo de burnout e intención de abandonar la empresa.',
  },
  {
    from: 'Carga de trabajo',
    to: 'Reconocimiento',
    strength: 'moderate',
    mechanism: 'Con alta carga, los managers tienen menos espacio para reconocer el trabajo bien hecho.',
  },
  {
    from: 'Carga de trabajo',
    to: 'Pertenencia e inclusión',
    strength: 'weak',
    mechanism: 'La sobrecarga crónica impide la conexión humana y los rituales de pertenencia.',
  },
  {
    from: 'Desarrollo y carrera',
    to: 'Intención de recomendar',
    strength: 'strong',
    mechanism: 'La falta de camino de crecimiento es una de las razones más comunes de renuncia voluntaria.',
  },
  {
    from: 'Feedback',
    to: 'Desarrollo y carrera',
    strength: 'moderate',
    mechanism: 'Sin feedback de calidad, el crecimiento profesional se estanca.',
  },
];

// Compute the causal priority score for a dimension to help the AI prioritize
export function computeCausalReach(
  dimension: DimensionName,
  edges: CausalEdge[]
): number {
  const weights = { strong: 3, moderate: 2, weak: 1 };
  return edges
    .filter((e) => e.from === dimension)
    .reduce((sum, e) => sum + weights[e.strength], 0);
}

export const GAP_THRESHOLD = 3.2; // below this is a notable gap
export const CRITICAL_THRESHOLD = 2.5; // below this is critical
