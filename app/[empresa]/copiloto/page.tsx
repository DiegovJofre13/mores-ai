'use client';
import { useState, useEffect } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import Nav from '@/components/Nav';
import LeaderSelector from '@/components/LeaderSelector';
import MomentSelector from '@/components/MomentSelector';
import DraftEditor from '@/components/DraftEditor';
import type { MomentType } from '@/lib/types';

interface Leader {
  id: number;
  name: string;
  voice_notes: string;
}

interface DraftData {
  draft: string;
  valueAnchored: string;
  valueReasoning: string;
  interactionId: number;
}

type Step = 'lider' | 'momento' | 'contexto' | 'draft';

export default function Copiloto() {
  const params = useParams();
  const slug = params.empresa as string;

  const [hasFramework, setHasFramework] = useState<boolean | null>(null);
  const [leader, setLeader] = useState<Leader | null>(null);
  const [momentType, setMomentType] = useState<MomentType | null>(null);
  const [context, setContext] = useState('');
  const [draftData, setDraftData] = useState<DraftData | null>(null);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState('');
  const [step, setStep] = useState<Step>('lider');

  useEffect(() => {
    fetch(`/api/empresa/${slug}`)
      .then((r) => r.json())
      .then((d) => setHasFramework(!!d?.data?.values?.length));
  }, [slug]);

  const handleGenerate = async () => {
    if (!leader || !momentType || context.trim().length < 20) {
      setError('Describe la situación con más detalle (mínimo 20 caracteres)');
      return;
    }
    setGenerating(true);
    setError('');
    try {
      const res = await fetch('/api/copiloto', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          empresaSlug: slug,
          leaderId: leader.id,
          momentType,
          context,
        }),
      });
      const data = await res.json();
      if (!res.ok) { setError(data.error || 'Error al generar'); return; }
      setDraftData(data.data);
      setStep('draft');
    } catch {
      setError('Error de conexión');
    } finally {
      setGenerating(false);
    }
  };

  const reset = () => {
    setDraftData(null);
    setMomentType(null);
    setContext('');
    setError('');
    setStep('momento');
  };

  // Framework check loading
  if (hasFramework === null) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p className="text-slate-500 text-sm">Cargando...</p>
      </div>
    );
  }

  // No framework configured
  if (hasFramework === false) {
    return (
      <main className="min-h-screen flex items-center justify-center px-4">
        <div className="max-w-md text-center space-y-4">
          <h1 className="text-xl font-semibold text-slate-900">Marco Cultural no configurado</h1>
          <p className="text-sm text-slate-500">
            Esta empresa todavía no tiene valores cargados. Pide a RR.HH. que configure el Marco Cultural antes de usar el copiloto.
          </p>
          <Link
            href={`/${slug}/marco-cultural`}
            className="inline-block rounded-lg bg-indigo-600 text-white px-5 py-2.5 text-sm font-medium hover:bg-indigo-700 transition-colors"
          >
            Configurar Marco Cultural
          </Link>
        </div>
      </main>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <Nav empresa={slug} />
    <main className="py-10 px-4">
      <div className="max-w-2xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex items-start justify-between">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Copiloto</h1>
            <p className="text-sm text-slate-400 mt-0.5">/{slug}</p>
          </div>
          <Link
            href={`/${slug}/marco-cultural`}
            className="text-sm text-slate-400 hover:text-slate-600"
          >
            Marco Cultural
          </Link>
        </div>

        {/* Step: Lider */}
        {!leader ? (
          <section className="bg-white rounded-2xl border border-slate-200 p-6">
            <h2 className="text-base font-semibold text-slate-800 mb-4">¿Quién eres?</h2>
            <LeaderSelector empresaSlug={slug} onSelect={(l) => { setLeader(l); setStep('momento'); }} />
          </section>
        ) : (
          <div className="flex items-center gap-2 text-sm text-slate-600">
            <span className="font-medium">{leader.name}</span>
            <button
              onClick={() => { setLeader(null); setStep('lider'); }}
              className="text-slate-400 hover:text-slate-600 text-xs"
            >
              (cambiar)
            </button>
          </div>
        )}

        {/* Steps after leader selected */}
        {leader && step !== 'draft' && (
          <>
            {/* Step: Momento */}
            <section className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
              <h2 className="text-base font-semibold text-slate-800">Tipo de momento</h2>
              <MomentSelector
                selected={momentType}
                onChange={(t) => { setMomentType(t); setStep('contexto'); }}
              />
            </section>

            {/* Step: Contexto */}
            {(step === 'contexto' || momentType) && (
              <section className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
                <div>
                  <h2 className="text-base font-semibold text-slate-800">Describe la situación</h2>
                  <p className="text-xs text-slate-500 mt-1">
                    Sé específico: qué pasó, quién, en qué contexto. Cuanto más concreto, mejor será el borrador.
                  </p>
                </div>
                <textarea
                  value={context}
                  onChange={(e) => { setContext(e.target.value); setError(''); }}
                  placeholder={
                    momentType === 'reconocimiento'
                      ? 'Ej: Ana finalizó el análisis de precios dos días antes del plazo y lo presentó al cliente sin que yo lo pidiera. El cliente nos agradeció explícitamente por la iniciativa.'
                      : momentType === 'feedback'
                      ? 'Ej: En la reunión del martes, Pedro interrumpió a dos compañeros mientras presentaban. No es la primera vez y está afectando la dinámica del equipo.'
                      : 'Ej: Vamos a reorganizar los equipos de producto y algunos roles van a cambiar. Quiero comunicarlo de forma que la gente entienda el "por qué" y no solo el "qué".'
                  }
                  rows={5}
                  className="w-full rounded-xl border border-slate-300 px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 resize-none"
                />
                {error && <p className="text-sm text-red-600">{error}</p>}
                <button
                  onClick={handleGenerate}
                  disabled={generating || !momentType || context.trim().length < 20}
                  className="rounded-lg bg-indigo-600 text-white px-6 py-2.5 text-sm font-medium hover:bg-indigo-700 disabled:opacity-50 transition-colors"
                >
                  {generating ? 'Generando borrador...' : 'Generar borrador'}
                </button>
              </section>
            )}
          </>
        )}

        {/* Draft */}
        {step === 'draft' && draftData && (
          <section className="bg-white rounded-2xl border border-slate-200 p-6">
            <h2 className="text-base font-semibold text-slate-800 mb-4">Borrador</h2>
            <DraftEditor
              draft={draftData.draft}
              valueAnchored={draftData.valueAnchored}
              valueReasoning={draftData.valueReasoning}
              interactionId={draftData.interactionId}
              leaderVoiceNotes={leader?.voice_notes ?? ''}
              onReset={reset}
            />
          </section>
        )}

        <p className="text-center text-xs text-slate-400 pb-4">
          Todo borrador es editable. Nada se envía automáticamente.
        </p>
      </div>
    </main>
    </div>
  );
}
