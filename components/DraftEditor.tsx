'use client';
import { useState } from 'react';

interface Props {
  draft: string;
  valueAnchored: string;
  valueReasoning: string;
  interactionId: number;
  leaderVoiceNotes: string;
  onReset: () => void;
}

export default function DraftEditor({
  draft,
  valueAnchored,
  valueReasoning,
  interactionId,
  leaderVoiceNotes,
  onReset,
}: Props) {
  const [text, setText] = useState(draft);
  const [saving, setSaving] = useState(false);
  const [done, setDone] = useState(false);
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    await navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      await fetch('/api/interacciones', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ interactionId, finalText: text, leaderVoiceNotes }),
      });
      setDone(true);
    } finally {
      setSaving(false);
    }
  };

  if (done) {
    return (
      <div className="rounded-xl border border-green-200 bg-green-50 p-6 text-center space-y-3">
        <p className="font-semibold text-green-800">Borrador guardado</p>
        <p className="text-sm text-green-700">
          Tu estilo fue registrado para mejorar futuros borradores.
        </p>
        <button
          onClick={onReset}
          className="mt-2 text-sm text-indigo-600 hover:text-indigo-700 font-medium"
        >
          Generar nuevo borrador
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <span className="inline-flex items-center rounded-full bg-indigo-100 px-3 py-1 text-xs font-semibold text-indigo-700">
          Anclado en: {valueAnchored}
        </span>
        <span className="text-xs text-slate-500">{valueReasoning}</span>
      </div>

      <div>
        <label className="block text-sm font-medium text-slate-700 mb-1">
          Borrador — edítalo a tu voz
        </label>
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          rows={8}
          className="w-full rounded-xl border border-slate-300 px-4 py-3 text-sm leading-relaxed focus:outline-none focus:ring-2 focus:ring-indigo-500"
        />
      </div>

      <div className="flex flex-wrap gap-3">
        <button
          onClick={handleCopy}
          className="rounded-lg border border-slate-300 px-4 py-2 text-sm text-slate-700 hover:bg-slate-50 transition-colors"
        >
          {copied ? 'Copiado' : 'Copiar texto'}
        </button>
        <button
          onClick={handleSave}
          disabled={saving}
          className="rounded-lg bg-indigo-600 text-white px-5 py-2 text-sm font-medium hover:bg-indigo-700 disabled:opacity-50 transition-colors"
        >
          {saving ? 'Guardando...' : 'Guardar y aprender de mi edición'}
        </button>
        <button
          onClick={onReset}
          className="text-sm text-slate-500 hover:text-slate-700 transition-colors"
        >
          Empezar de nuevo
        </button>
      </div>
    </div>
  );
}
