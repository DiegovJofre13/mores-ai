import OpenAI from 'openai';
import type { CulturalFramework, MomentType, TeamDimensionScore, DiagnosisAIOutput, PlanAIOutput, SurveyQuestion } from './types';
import {
  buildSystemPrompt, buildUserPrompt, buildVoiceExtractionPrompt,
  buildDiagnosticSystemPrompt, buildDiagnosticUserPrompt,
  buildPlanSystemPrompt, buildPlanUserPrompt, buildSurveyGenerationPrompt,
} from './prompts';
import { DIMENSION_NODES, CAUSAL_EDGES, type DimensionName } from './diagnosticMapping';
import type { Practice } from './practicesCatalog';

const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

function parseJSON<T>(text: string): T {
  try {
    return JSON.parse(text) as T;
  } catch {
    const match = text.match(/\{[\s\S]*\}/);
    if (!match) throw new Error('El modelo no devolvió JSON válido');
    return JSON.parse(match[0]) as T;
  }
}

// ── Copiloto ─────────────────────────────────────────────────────────────────

interface DraftResult {
  draft: string;
  valueAnchored: string;
  valueReasoning: string;
}

export async function generateDraft(
  momentType: MomentType,
  context: string,
  framework: CulturalFramework,
  voiceNotes?: string
): Promise<DraftResult> {
  const response = await client.chat.completions.create({
    model: 'gpt-4o',
    max_tokens: 1024,
    messages: [
      { role: 'system', content: buildSystemPrompt(framework, voiceNotes) },
      { role: 'user', content: buildUserPrompt(momentType, context) },
    ],
  });

  const text = response.choices[0].message.content ?? '';
  const parsed = parseJSON<{ draft: string; value_anchored: string; value_reasoning: string }>(text);

  return {
    draft: parsed.draft,
    valueAnchored: parsed.value_anchored,
    valueReasoning: parsed.value_reasoning,
  };
}

export async function extractVoicePattern(
  aiDraft: string,
  finalText: string,
  existingNotes: string
): Promise<string> {
  if (aiDraft.trim() === finalText.trim()) return existingNotes;

  const response = await client.chat.completions.create({
    model: 'gpt-4o-mini',
    max_tokens: 256,
    messages: [
      { role: 'user', content: buildVoiceExtractionPrompt(aiDraft, finalText, existingNotes) },
    ],
  });

  return response.choices[0].message.content?.trim() ?? existingNotes;
}

// ── Diagnosis ─────────────────────────────────────────────────────────────────

export async function generateDiagnosis(
  companyName: string,
  values: { name: string; definition: string }[],
  teamName: string,
  teamScores: TeamDimensionScore[],
  companyAvgScores: TeamDimensionScore[]
): Promise<DiagnosisAIOutput> {
  const response = await client.chat.completions.create({
    model: 'gpt-4o',
    max_tokens: 1200,
    messages: [
      {
        role: 'system',
        content: buildDiagnosticSystemPrompt(companyName, values, DIMENSION_NODES, CAUSAL_EDGES),
      },
      {
        role: 'user',
        content: buildDiagnosticUserPrompt(teamName, teamScores, companyAvgScores),
      },
    ],
  });

  const text = response.choices[0].message.content ?? '';
  return parseJSON<DiagnosisAIOutput>(text);
}

// ── Action plan ───────────────────────────────────────────────────────────────

export async function generateActionPlan(
  companyName: string,
  diagnosis: { gap_dimension: string; root_cause_dimension: string; explanation: string },
  catalog: Practice[]
): Promise<PlanAIOutput> {
  const catalogSummary = catalog.map((p) => ({
    id: p.id,
    name: p.name,
    description: p.description,
    frequency: p.frequency,
    target_dimensions: p.target_dimensions as DimensionName[],
  }));

  const response = await client.chat.completions.create({
    model: 'gpt-4o',
    max_tokens: 800,
    messages: [
      { role: 'system', content: buildPlanSystemPrompt(companyName) },
      { role: 'user', content: buildPlanUserPrompt(diagnosis, catalogSummary) },
    ],
  });

  const text = response.choices[0].message.content ?? '';
  return parseJSON<PlanAIOutput>(text);
}

// ── Survey generation ─────────────────────────────────────────────────────────

export async function generateSurveyQuestions(
  companyName: string,
  values: { name: string; definition: string }[],
  focusDimension?: DimensionName
): Promise<SurveyQuestion[]> {
  const response = await client.chat.completions.create({
    model: 'gpt-4o-mini',
    max_tokens: 800,
    messages: [
      {
        role: 'user',
        content: buildSurveyGenerationPrompt(companyName, values, focusDimension),
      },
    ],
  });

  const text = response.choices[0].message.content ?? '';
  const parsed = parseJSON<{ questions: SurveyQuestion[] }>(text);
  return parsed.questions;
}
