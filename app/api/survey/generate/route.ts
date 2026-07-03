import { NextRequest, NextResponse } from 'next/server';
import { randomUUID } from 'node:crypto';
import { getCompanyWithValues, createSurveyTemplate } from '@/lib/db';
import { generateSurveyQuestions } from '@/lib/ai';
import type { DimensionName } from '@/lib/diagnosticMapping';

export async function POST(req: NextRequest) {
  try {
    const { empresa, title, focusDimension } = await req.json() as {
      empresa: string;
      title?: string;
      focusDimension?: DimensionName;
    };

    if (!empresa) {
      return NextResponse.json({ error: 'Falta empresa' }, { status: 400 });
    }

    const company = getCompanyWithValues(empresa);
    if (!company) {
      return NextResponse.json({ error: 'Empresa no encontrada' }, { status: 404 });
    }

    const values = company.values.map((v) => ({ name: v.name, definition: v.definition }));
    const questions = await generateSurveyQuestions(company.name, values, focusDimension);

    const token = randomUUID();
    const surveyTitle = title || `Encuesta ${company.name} — ${new Date().toLocaleDateString('es-CL')}`;

    // Expires in 30 days
    const expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString();

    const templateId = createSurveyTemplate({
      companyId: company.id,
      title: surveyTitle,
      questions,
      token,
      expiresAt,
    });

    return NextResponse.json({ templateId, token, title: surveyTitle, questions, expiresAt });
  } catch (err) {
    console.error('survey/generate error:', err);
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}
