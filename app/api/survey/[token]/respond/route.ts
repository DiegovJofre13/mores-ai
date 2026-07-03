import { NextRequest, NextResponse } from 'next/server';
import { randomUUID } from 'node:crypto';
import { getSurveyTemplateByToken, createInAppResponse } from '@/lib/db';

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ token: string }> }
) {
  try {
    const { token } = await params;
    const { answers } = await req.json() as { answers: Record<string, number | string> };

    const template = getSurveyTemplateByToken(token);
    if (!template) {
      return NextResponse.json({ error: 'Encuesta no encontrada' }, { status: 404 });
    }

    if (template.expires_at && new Date(template.expires_at) < new Date()) {
      return NextResponse.json({ error: 'Esta encuesta ya expiró' }, { status: 410 });
    }

    if (!answers || Object.keys(answers).length === 0) {
      return NextResponse.json({ error: 'Respuestas vacías' }, { status: 400 });
    }

    const respondentToken = randomUUID();
    const responseId = createInAppResponse({
      templateId: template.id,
      respondentToken,
      answers,
    });

    return NextResponse.json({ responseId, respondentToken });
  } catch (err) {
    console.error('survey/respond error:', err);
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}
