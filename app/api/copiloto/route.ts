import { NextResponse } from 'next/server';
import { getCompanyWithValues, getLeadersByCompany, createInteraction } from '@/lib/db';
import { generateDraft } from '@/lib/ai';
import type { MomentType } from '@/lib/types';

export async function POST(req: Request) {
  const { empresaSlug, leaderId, momentType, context } = await req.json();

  if (!empresaSlug || !leaderId || !momentType || !context?.trim()) {
    return NextResponse.json({ error: 'Faltan campos requeridos' }, { status: 400 });
  }
  if (!['reconocimiento', 'feedback', 'cambio'].includes(momentType)) {
    return NextResponse.json({ error: 'Tipo de momento inválido' }, { status: 400 });
  }
  if (context.trim().length < 20) {
    return NextResponse.json(
      { error: 'Describe la situación con más detalle (mínimo 20 caracteres)' },
      { status: 400 }
    );
  }

  const company = getCompanyWithValues(empresaSlug);
  if (!company) {
    return NextResponse.json({ error: 'Empresa no encontrada' }, { status: 404 });
  }
  if (!company.values.length) {
    return NextResponse.json(
      { error: 'Esta empresa no tiene valores configurados en su Marco Cultural' },
      { status: 422 }
    );
  }

  const leaders = getLeadersByCompany(company.id);
  const leader = leaders.find((l) => l.id === Number(leaderId));
  if (!leader) {
    return NextResponse.json({ error: 'Líder no encontrado' }, { status: 404 });
  }

  try {
    const framework = {
      name: company.name,
      tone: company.tone,
      do_nots: company.do_nots,
      values: company.values,
    };

    const result = await generateDraft(
      momentType as MomentType,
      context.trim(),
      framework,
      leader.voice_notes || undefined
    );

    const interactionId = createInteraction({
      leaderId: leader.id,
      companyId: company.id,
      momentType,
      contextText: context.trim(),
      aiDraft: result.draft,
      valueAnchored: result.valueAnchored,
    });

    return NextResponse.json({
      data: {
        draft: result.draft,
        valueAnchored: result.valueAnchored,
        valueReasoning: result.valueReasoning,
        interactionId,
      },
    });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: 'Error al generar el borrador' }, { status: 500 });
  }
}
