'use client';

import { useState, useEffect } from 'react';
import { useParams, useSearchParams, useRouter } from 'next/navigation';
import Nav from '@/components/Nav';
import type { PlannedActionFull, ActionStatus } from '@/lib/types';

const frequencyLabel: Record<string, string> = {
  weekly: 'Semanal',
  biweekly: 'Quincenal',
  monthly: 'Mensual',
  quarterly: 'Trimestral',
  per_event: 'Por evento',
};

function StatusBadge({ status }: { status: ActionStatus }) {
  if (status === 'done') return <span className="bg-green-100 text-green-700 text-xs px-2 py-0.5 rounded-full font-medium">Completada</span>;
  if (status === 'skipped') return <span className="bg-slate-100 text-slate-500 text-xs px-2 py-0.5 rounded-full font-medium">Omitida</span>;
  return <span className="bg-amber-100 text-amber-700 text-xs px-2 py-0.5 rounded-full font-medium">Pendiente</span>;
}

export default function SeguimientoPage() {
  const params = useParams();
  const empresa = params.empresa as string;
  const searchParams = useSearchParams();
  const router = useRouter();

  const planIdParam = searchParams.get('plan');

  const [planId, setPlanId] = useState(planIdParam ?? '');
  const [actions, setActions] = useState<PlannedActionFull[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [updating, setUpdating] = useState<number | null>(null);

  // Second measurement comparison state
  const [showComparison, setShowComparison] = useState(false);
  const [import1Id, setImport1Id] = useState('');
  const [import2Id, setImport2Id] = useState('');
  const [teamNameComp, setTeamNameComp] = useState('');
  const [comparing, setComparing] = useState(false);
  const [comparison, setComparison] = useState<{
    improved: { dimension: string; score1: number; score2: number; delta: number }[];
    declined: { dimension: string; score1: number; score2: number; delta: number }[];
    unchanged: { dimension: string; score1: number; score2: number; delta: number }[];
  } | null>(null);

  useEffect(() => {
    if (planId) loadActions(parseInt(planId));
  }, [planId]);

  async function loadActions(id: number) {
    setLoading(true);
    try {
      const res = await fetch(`/api/plan?planId=${id}`);
      if (!res.ok) {
        setError('Plan no encontrado');
        return;
      }
      const data = await res.json();
      setActions(data.actions ?? []);
    } catch (err) {
      setError(String(err));
    } finally {
      setLoading(false);
    }
  }

  async function updateStatus(actionId: number, status: ActionStatus) {
    setUpdating(actionId);
    try {
      await fetch(`/api/acciones/${actionId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status }),
      });
      setActions((prev) => prev.map((a) => (a.id === actionId ? { ...a, status } : a)));
    } catch (err) {
      console.error(err);
    } finally {
      setUpdating(null);
    }
  }

  async function handleCompare(e: React.FormEvent) {
    e.preventDefault();
    if (!import1Id || !import2Id || !teamNameComp) return;
    setComparing(true);
    try {
      const res = await fetch('/api/comparacion', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          empresa,
          import1Id: parseInt(import1Id),
          import2Id: parseInt(import2Id),
          teamName: teamNameComp,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setComparison(data);
    } catch (err) {
      alert('Error: ' + String(err));
    } finally {
      setComparing(false);
    }
  }

  const done = actions.filter((a) => a.status === 'done').length;
  const total = actions.length;

  return (
    <div className="min-h-screen bg-slate-50">
      <Nav empresa={empresa} />

      <main className="max-w-3xl mx-auto px-4 py-10 space-y-8">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Fase 5 — Seguimiento</h1>
          <p className="text-slate-500 mt-1">Marca el progreso de tu plan y carga una segunda medición.</p>
        </div>

        {!planId ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-3">
            <label className="block text-sm font-medium text-slate-700">ID del plan</label>
            <div className="flex gap-2">
              <input
                value={planId}
                onChange={(e) => setPlanId(e.target.value)}
                placeholder="Ej: 1"
                className="flex-1 border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
              <button
                onClick={() => loadActions(parseInt(planId))}
                disabled={!planId}
                className="bg-indigo-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-indigo-700 disabled:opacity-50"
              >
                Cargar
              </button>
            </div>
          </div>
        ) : null}

        {loading && <p className="text-slate-500 text-sm">Cargando plan...</p>}
        {error && <div className="bg-red-50 border border-red-200 rounded-xl p-4 text-red-700 text-sm">{error}</div>}

        {actions.length > 0 && (
          <div className="space-y-6">
            {/* Progress bar */}
            <div className="bg-white rounded-2xl border border-slate-200 p-5">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-medium text-slate-700">Progreso del plan</span>
                <span className="text-sm font-bold text-indigo-600">{done}/{total} completadas</span>
              </div>
              <div className="bg-slate-100 rounded-full h-3">
                <div
                  className="bg-indigo-500 h-3 rounded-full transition-all duration-500"
                  style={{ width: total > 0 ? `${(done / total) * 100}%` : '0%' }}
                />
              </div>
            </div>

            {/* Action cards */}
            <div className="space-y-4">
              {actions.map((action) => (
                <div
                  key={action.id}
                  className={`bg-white rounded-2xl border p-5 space-y-3 transition-all ${
                    action.status === 'done'
                      ? 'border-green-200 opacity-80'
                      : action.status === 'skipped'
                      ? 'border-slate-200 opacity-60'
                      : 'border-slate-200'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h3 className="font-bold text-slate-900">{action.practice_name}</h3>
                      <p className="text-xs text-slate-400 mt-0.5">
                        {frequencyLabel[action.practice_frequency] ?? action.practice_frequency} · {action.practice_duration_minutes} min
                      </p>
                    </div>
                    <StatusBadge status={action.status} />
                  </div>

                  <p className="text-sm text-slate-600">{action.practice_description}</p>

                  {action.rationale && (
                    <p className="text-xs text-indigo-700 bg-indigo-50 rounded-lg px-3 py-2">{action.rationale}</p>
                  )}

                  {action.status === 'pending' && (
                    <div className="flex gap-2 pt-1">
                      <button
                        onClick={() => updateStatus(action.id, 'done')}
                        disabled={updating === action.id}
                        className="bg-green-600 text-white px-3 py-1.5 rounded-lg text-sm font-medium hover:bg-green-700 disabled:opacity-50 transition-colors"
                      >
                        Marcar completada
                      </button>
                      <button
                        onClick={() => updateStatus(action.id, 'skipped')}
                        disabled={updating === action.id}
                        className="bg-slate-100 text-slate-600 px-3 py-1.5 rounded-lg text-sm font-medium hover:bg-slate-200 disabled:opacity-50 transition-colors"
                      >
                        Omitir
                      </button>
                    </div>
                  )}
                  {action.status !== 'pending' && (
                    <button
                      onClick={() => updateStatus(action.id, 'pending')}
                      className="text-xs text-slate-400 hover:text-slate-600 transition-colors"
                    >
                      Revertir a pendiente
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Second measurement comparison */}
        <section className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold text-slate-800">Comparar dos mediciones</h2>
            <button
              onClick={() => setShowComparison(!showComparison)}
              className="text-sm text-indigo-600 hover:underline"
            >
              {showComparison ? 'Cerrar' : 'Abrir'}
            </button>
          </div>

          {showComparison && (
            <form onSubmit={handleCompare} className="space-y-4">
              <p className="text-sm text-slate-500">Compara el equipo entre dos mediciones para ver si las brechas se cerraron.</p>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">ID Medición 1 (antes)</label>
                  <input
                    value={import1Id}
                    onChange={(e) => setImport1Id(e.target.value)}
                    placeholder="Ej: 1"
                    className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">ID Medición 2 (después)</label>
                  <input
                    value={import2Id}
                    onChange={(e) => setImport2Id(e.target.value)}
                    placeholder="Ej: 2"
                    className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Equipo</label>
                <input
                  value={teamNameComp}
                  onChange={(e) => setTeamNameComp(e.target.value)}
                  placeholder="Nombre exacto del equipo"
                  className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
              <button
                type="submit"
                disabled={!import1Id || !import2Id || !teamNameComp || comparing}
                className="bg-indigo-600 text-white px-5 py-2 rounded-lg text-sm font-medium disabled:opacity-50 hover:bg-indigo-700 transition-colors"
              >
                {comparing ? 'Comparando...' : 'Comparar mediciones'}
              </button>

              {comparison && (
                <div className="mt-4 space-y-4">
                  {comparison.improved.length > 0 && (
                    <div>
                      <p className="text-sm font-semibold text-green-700 mb-2">Mejoró ({comparison.improved.length})</p>
                      {comparison.improved.map((c) => (
                        <div key={c.dimension} className="flex items-center justify-between text-sm py-1.5 border-b border-slate-100">
                          <span className="text-slate-700">{c.dimension}</span>
                          <span className="text-green-600 font-medium">
                            {c.score1.toFixed(1)} → {c.score2.toFixed(1)} (+{c.delta.toFixed(2)})
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                  {comparison.declined.length > 0 && (
                    <div>
                      <p className="text-sm font-semibold text-red-600 mb-2">Bajó ({comparison.declined.length})</p>
                      {comparison.declined.map((c) => (
                        <div key={c.dimension} className="flex items-center justify-between text-sm py-1.5 border-b border-slate-100">
                          <span className="text-slate-700">{c.dimension}</span>
                          <span className="text-red-600 font-medium">
                            {c.score1.toFixed(1)} → {c.score2.toFixed(1)} ({c.delta.toFixed(2)})
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </form>
          )}
        </section>
      </main>
    </div>
  );
}
