import { NextResponse } from 'next/server';
import {
  getInteraction,
  updateInteractionFinalText,
  updateLeaderVoiceNotes,
} from '@/lib/db';
import { extractVoicePattern } from '@/lib/ai';

interface StoredInteraction {
  id: number;
  leader_id: number;
  ai_draft: string;
  voice_notes?: string;
}

export async function POST(req: Request) {
  const { interactionId, finalText, leaderVoiceNotes } = await req.json();

  if (!interactionId || !finalText?.trim()) {
    return NextResponse.json({ error: 'Faltan campos requeridos' }, { status: 400 });
  }

  const interaction = getInteraction(Number(interactionId)) as StoredInteraction | undefined;
  if (!interaction) {
    return NextResponse.json({ error: 'Interacción no encontrada' }, { status: 404 });
  }

  updateInteractionFinalText(interaction.id, finalText.trim());

  // Fire-and-forget voice learning — don't block the response
  extractVoicePattern(
    interaction.ai_draft,
    finalText.trim(),
    leaderVoiceNotes ?? ''
  )
    .then((newNotes) => {
      if (newNotes) updateLeaderVoiceNotes(interaction.leader_id, newNotes);
    })
    .catch(console.error);

  return NextResponse.json({ ok: true });
}
