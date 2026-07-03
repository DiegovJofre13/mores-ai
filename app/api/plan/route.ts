import { NextRequest, NextResponse } from 'next/server';
import {
  getCompanyBySlug, getDiagnosis, getAllPractices, createActionPlan,
  getPlannedActions, getActionPlan,
} from '@/lib/db';
import { generateActionPlan } from '@/lib/ai';
import { sendPlanCreatedEmail } from '@/lib/email';
import type { PracticeCatalogRow } from '@/lib/types';
import type { Practice } from '@/lib/practicesCatalog';

export async function GET(req: NextRequest) {
  try {
    const planId = parseInt(req.nextUrl.searchParams.get('planId') ?? '');
    if (isNaN(planId)) {
      return NextResponse.json({ error: 'planId requerido' }, { status: 400 });
    }
    const plan = getActionPlan(planId);
    if (!plan) {
      return NextResponse.json({ error: 'Plan no encontrado' }, { status: 404 });
    }
    const actions = getPlannedActions(planId);
    return NextResponse.json({ plan, actions });
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const { empresa, diagnosisId, leaderId, teamName, baseUrl } = await req.json() as {
      empresa: string;
      diagnosisId: number;
      leaderId: number;
      teamName: string;
      baseUrl?: string;
    };

    if (!empresa || !diagnosisId || !leaderId || !teamName) {
      return NextResponse.json({ error: 'Faltan parámetros: empresa, diagnosisId, leaderId, teamName' }, { status: 400 });
    }

    const company = getCompanyBySlug(empresa);
    if (!company) {
      return NextResponse.json({ error: 'Empresa no encontrada' }, { status: 404 });
    }

    const diagnosis = getDiagnosis(diagnosisId);
    if (!diagnosis) {
      return NextResponse.json({ error: 'Diagnóstico no encontrado' }, { status: 404 });
    }

    const rawCatalog = getAllPractices() as unknown as PracticeCatalogRow[];
    const catalog: Practice[] = rawCatalog.map((p) => ({
      id: p.id,
      name: p.name,
      description: p.description,
      frequency: p.frequency as Practice['frequency'],
      duration_minutes: p.duration_minutes,
      evidence_source: p.evidence_source,
      target_dimensions: JSON.parse(p.target_dimensions),
      implementation_notes: p.implementation_notes,
    }));

    const aiOutput = await generateActionPlan(
      company.name,
      {
        gap_dimension: diagnosis.gap_dimension,
        root_cause_dimension: diagnosis.root_cause_dimension,
        explanation: diagnosis.explanation,
      },
      catalog
    );

    const actions = aiOutput.practice_ids.map((id) => ({
      practiceId: id,
      rationale: aiOutput.rationales[id] ?? '',
    }));

    const planId = createActionPlan({
      diagnosisId,
      companyId: company.id,
      leaderId,
      teamName,
      actions,
    });

    const plannedActions = getPlannedActions(planId);

    // Fire-and-forget email
    const seguimientoUrl = baseUrl
      ? `${baseUrl}/${empresa}/seguimiento?plan=${planId}`
      : `http://localhost:3000/${empresa}/seguimiento?plan=${planId}`;

    sendPlanCreatedEmail({
      managerName: 'Manager',
      teamName,
      companyName: company.name,
      gapDimension: diagnosis.gap_dimension,
      rootCause: diagnosis.root_cause_dimension,
      explanation: diagnosis.explanation,
      actions: plannedActions.map((a) => ({
        title: a.practice_name,
        frequency: a.practice_frequency,
        rationale: a.rationale,
      })),
      seguimientoUrl,
    }).catch((err) => console.error('Email send failed:', err));

    return NextResponse.json({ planId, actions: plannedActions });
  } catch (err) {
    console.error('plan error:', err);
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}
