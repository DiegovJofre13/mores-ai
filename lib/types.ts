import type { DimensionName } from './diagnosticMapping';

export interface Company {
  id: number;
  slug: string;
  name: string;
  tone: string;
  do_nots: string;
  created_at: string;
  updated_at: string;
}

export interface CompanyValue {
  id: number;
  company_id: number;
  name: string;
  definition: string;
  sort_order: number;
}

export interface ValueExample {
  id: number;
  value_id: number;
  example: string;
  sort_order: number;
}

export interface Leader {
  id: number;
  company_id: number;
  name: string;
  voice_notes: string;
  created_at: string;
  updated_at: string;
}

export interface Interaction {
  id: number;
  leader_id: number;
  company_id: number;
  moment_type: 'reconocimiento' | 'feedback' | 'cambio';
  context_text: string;
  ai_draft: string;
  final_text: string | null;
  value_anchored: string | null;
  created_at: string;
}

export interface FullValue {
  id: number;
  name: string;
  definition: string;
  examples: string[];
}

export interface FullCompany extends Company {
  values: FullValue[];
}

export interface CulturalFramework {
  name: string;
  tone: string;
  do_nots: string;
  values: FullValue[];
}

export type MomentType = 'reconocimiento' | 'feedback' | 'cambio';

// ── Phase 2: Survey & Diagnosis ──────────────────────────────────────────────

export interface SurveyImport {
  id: number;
  company_id: number;
  import_label: string;
  period_label: string;
  total_respondents: number;
  team_column: string;
  created_at: string;
}

export interface SurveyResult {
  id: number;
  import_id: number;
  company_id: number;
  team_name: string;
  dimension: DimensionName;
  avg_score: number;
  respondent_count: number;
}

export interface SurveyComment {
  id: number;
  import_id: number;
  team_name: string;
  question_id: string;
  comment_text: string;
}

export interface Diagnosis {
  id: number;
  import_id: number;
  company_id: number;
  leader_id: number;
  team_name: string;
  gap_dimension: DimensionName;
  root_cause_dimension: DimensionName;
  explanation: string;
  causal_path: string; // JSON string: DimensionName[]
  value_connections: string; // JSON string: { valueName: string; connection: string }[]
  created_at: string;
}

export interface PracticeCatalogRow {
  id: number;
  name: string;
  description: string;
  frequency: string;
  duration_minutes: number;
  evidence_source: string;
  target_dimensions: string; // JSON: DimensionName[]
  implementation_notes: string;
}

export interface ActionPlan {
  id: number;
  diagnosis_id: number;
  company_id: number;
  leader_id: number;
  team_name: string;
  created_at: string;
}

export type ActionStatus = 'pending' | 'done' | 'skipped';

export interface PlannedAction {
  id: number;
  plan_id: number;
  practice_id: number;
  rationale: string;
  status: ActionStatus;
  completed_at: string | null;
}

export interface PlannedActionFull extends PlannedAction {
  practice_name: string;
  practice_description: string;
  practice_frequency: string;
  practice_duration_minutes: number;
  practice_implementation_notes: string;
}

export interface MeasurementComparison {
  id: number;
  company_id: number;
  import1_id: number;
  import2_id: number;
  team_name: string;
  dimension: DimensionName;
  score1: number;
  score2: number;
  delta: number;
  created_at: string;
}

export interface SurveyTemplate {
  id: number;
  company_id: number;
  title: string;
  questions: string; // JSON: { id: string; text: string; scale: string }[]
  token: string;
  created_at: string;
  expires_at: string;
}

export interface InAppResponse {
  id: number;
  template_id: number;
  respondent_token: string;
  answers: string; // JSON: Record<string, number | string>
  created_at: string;
}

// ── Derived / view types ─────────────────────────────────────────────────────

export interface TeamDimensionScore {
  team_name: string;
  dimension: DimensionName;
  avg_score: number;
  respondent_count: number;
}

export interface DiagnosisAIOutput {
  gap_dimension: DimensionName;
  root_cause_dimension: DimensionName;
  explanation: string;
  causal_path: DimensionName[];
  value_connections: { value_name: string; connection: string }[];
}

export interface PlanAIOutput {
  practice_ids: number[];
  rationales: Record<number, string>;
}

export interface SurveyQuestion {
  id: string;
  text: string;
  scale: 'Likert 1-5' | 'open';
}
