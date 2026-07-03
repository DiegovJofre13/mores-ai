import { NextRequest, NextResponse } from 'next/server';
import { getSurveyTemplateByToken } from '@/lib/db';

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ token: string }> }
) {
  try {
    const { token } = await params;
    const template = getSurveyTemplateByToken(token);

    if (!template) {
      return NextResponse.json({ error: 'Encuesta no encontrada' }, { status: 404 });
    }

    if (template.expires_at && new Date(template.expires_at) < new Date()) {
      return NextResponse.json({ error: 'Esta encuesta ya expiró' }, { status: 410 });
    }

    return NextResponse.json({
      id: template.id,
      title: template.title,
      questions: JSON.parse(template.questions),
      expires_at: template.expires_at,
    });
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}
