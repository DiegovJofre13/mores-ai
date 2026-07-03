import { NextRequest, NextResponse } from 'next/server';
import { updateActionStatus } from '@/lib/db';
import type { ActionStatus } from '@/lib/types';

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const actionId = parseInt(id, 10);
    if (isNaN(actionId)) {
      return NextResponse.json({ error: 'ID inválido' }, { status: 400 });
    }

    const { status } = await req.json() as { status: ActionStatus };
    if (!['pending', 'done', 'skipped'].includes(status)) {
      return NextResponse.json({ error: 'Estado inválido. Usa: pending, done, skipped' }, { status: 400 });
    }

    updateActionStatus(actionId, status);
    return NextResponse.json({ ok: true, actionId, status });
  } catch (err) {
    console.error('acciones PATCH error:', err);
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}
