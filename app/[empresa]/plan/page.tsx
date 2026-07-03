'use client';

import { useState } from 'react';
import { useParams, useSearchParams, useRouter } from 'next/navigation';
import Nav from '@/components/Nav';
import type { PlannedActionFull } from '@/lib/types';

const frequencyLabel: Record<string, string> = {
  weekly: 'Semanal',
  biweekly: 'Quincenal',
  monthly: 'Mensual',
  quarterly: 'Trimestral',
  per_event: 'Por evento',
};

export default function PlanPage() {
  const params = useParams();
  const empresa = params.empresa as string;
  const searchParams = useSearchParams();
  const router = useRouter();

  const diagnosisId = searchParams.get('diagnosisId') ?? '';
  const leaderId = searchParams.get('leaderId') ?? '';
  const teamName = searchParams.get('teamName') ?? '';

  const [generating, setGenerating] = useState(false);
  const [planId, setPlanId] = useState<number | null>(null);
  const [actions, setActions] = useState<PlannedActionFull[]>([]);
  const [error, setError] = useState('');
  const [emailSent, setEmailSent] = useState(false);

  async function handleGeneratePlan() {
    if (!diagnosisId || !leaderId || !teamName) return;
    setGenerating(true);
    setError('');

    try {
      const res = await fetch('/api/plan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          empresa,
          diagnosisId: parseInt(diagnosisId),
          leaderId: parseInt(leaderId),
          teamName,
          baseUrl: window.location.origin,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setPlanId(data.planId);
      setActions(data.actions);
      setEmailSent(true);
    } catch (err) {
      setError(String(err));
    } finally {
      setGenerating(false);
    }
  }

  if (!diagnosisId || !leaderId || !teamName) {
    return (
      <div className="min-h-screen bg-slate-50">
        <Nav empresa={empresa} />
        <main className="max-w-3xl mx-auto px-4 py-10">
          <div className="bg-amber-50 border border-amber-200 rounded-xl p-6">
            <p className="text-amber-800">Primero completa el diagnóstico.</p>
            <button
              onClick={() => router.push(`/${empresa}/diagnostico`)}
              className="mt-3 text-indigo-600 font-medium text-sm hover:underline"
            >
              Ir al diagnóstico →
            </button>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <Nav empresa={empresa} />

      <main className="max-w-3xl mx-auto px-4 py-10 space-y-8">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Fase 3 — Plan de acción</h1>
          <p className="text-slate-500 mt-1">Equipo: <strong>{teamName}</strong></p>
        </div>

        {!planId ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center space-y-4">
            <div className="text-4xl">🎯</div>
            <h2 className="text-lg font-semibold text-slate-800">Generar plan con IA</h2>
            <p className="text-sm text-slate-500">La IA seleccionará 3-4 prácticas del catálogo de evidencia para resolver la brecha diagnosticada.</p>

            {error && (
              <div className="bg-red-50 border border-red-200 rounded-lg px-4 py-3 text-red-700 text-sm text-left">{error}</div>
            )}

            <button
              onClick={handleGeneratePlan}
              disabled={generating}
              className="bg-indigo-600 text-white px-6 py-3 rounded-xl font-semibold disabled:opacity-50 hover:bg-indigo-700 transition-colors"
            >
              {generating ? 'Generando plan...' : 'Generar plan de acción'}
            </button>
          </div>
        ) : (
          <div className="space-y-6">
            {emailSent && (
              <div className="bg-green-50 border border-green-200 rounded-xl px-4 py-3 text-green-800 text-sm">
                Plan creado. Se enviará un resumen por correo si el email está configurado.
              </div>
            )}

            <div className="space-y-4">
              {actions.map((action, i) => (
                <div key={action.id} className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wider text-indigo-600">Práctica {i + 1}</p>
                      <h3 className="text-lg font-bold text-slate-900 mt-0.5">{action.practice_name}</h3>
                    </div>
                    <span className="shrink-0 bg-slate-100 text-slate-600 text-xs px-2 py-1 rounded-full">
                      {frequencyLabel[action.practice_frequency] ?? action.practice_frequency}
                    </span>
                  </div>

                  <p className="text-sm text-slate-600">{action.practice_description}</p>

                  <div className="bg-indigo-50 rounded-lg px-4 py-3">
                    <p className="text-xs font-semibold text-indigo-700 mb-1">Por qué esta práctica ahora</p>
                    <p className="text-sm text-indigo-800">{action.rationale}</p>
                  </div>

                  <div className="bg-slate-50 rounded-lg px-4 py-3">
                    <p className="text-xs font-semibold text-slate-600 mb-1">Cómo implementar</p>
                    <p className="text-sm text-slate-600">{action.practice_implementation_notes}</p>
                  </div>

                  <p className="text-xs text-slate-400">Duración estimada: {action.practice_duration_minutes} min</p>
                </div>
              ))}
            </div>

            <button
              onClick={() => router.push(`/${empresa}/seguimiento?plan=${planId}`)}
              className="w-full bg-indigo-600 text-white py-3 rounded-xl font-semibold hover:bg-indigo-700 transition-colors"
            >
              Comenzar seguimiento →
            </button>
          </div>
        )}
      </main>
    </div>
  );
}
