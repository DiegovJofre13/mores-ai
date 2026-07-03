'use client';

import { useState, useEffect } from 'react';
import { useParams, useSearchParams, useRouter } from 'next/navigation';
import Nav from '@/components/Nav';
import { GAP_THRESHOLD, CRITICAL_THRESHOLD } from '@/lib/diagnosticMapping';
import type { TeamDimensionScore } from '@/lib/types';

interface DiagnosisResult {
  diagnosisId: number;
  leaderId: number;
  teamName: string;
  gapDimension: string;
  rootCauseDimension: string;
  explanation: string;
  causalPath: string[];
  valueConnections: { value_name: string; connection: string }[];
  teamScores: TeamDimensionScore[];
  companyAvgScores: TeamDimensionScore[];
  noGap?: boolean;
}

function ScoreBar({ score, companyAvg }: { score: number; companyAvg?: number }) {
  const pct = (score / 5) * 100;
  const isCritical = score < CRITICAL_THRESHOLD;
  const isGap = score < GAP_THRESHOLD;
  const color = isCritical ? 'bg-red-500' : isGap ? 'bg-amber-400' : 'bg-emerald-400';

  return (
    <div className="flex items-center gap-3">
      <div className="flex-1 bg-slate-100 rounded-full h-2.5 relative">
        <div className={`${color} h-2.5 rounded-full`} style={{ width: `${pct}%` }} />
        {companyAvg !== undefined && (
          <div
            className="absolute top-1/2 -translate-y-1/2 w-0.5 h-4 bg-slate-400"
            style={{ left: `${(companyAvg / 5) * 100}%` }}
            title={`Promedio empresa: ${companyAvg.toFixed(1)}`}
          />
        )}
      </div>
      <span className={`text-sm font-semibold w-8 text-right ${isCritical ? 'text-red-600' : isGap ? 'text-amber-600' : 'text-emerald-600'}`}>
        {score.toFixed(1)}
      </span>
    </div>
  );
}

export default function DiagnosticoPage() {
  const params = useParams();
  const empresa = params.empresa as string;
  const searchParams = useSearchParams();
  const router = useRouter();

  const [importId, setImportId] = useState(searchParams.get('importId') ?? '');
  const [teamName, setTeamName] = useState('');
  const [leaderName, setLeaderName] = useState('');
  const [diagnosing, setDiagnosing] = useState(false);
  const [result, setResult] = useState<DiagnosisResult | null>(null);
  const [error, setError] = useState('');

  async function handleDiagnose(e: React.FormEvent) {
    e.preventDefault();
    if (!importId || !teamName || !leaderName) return;
    setDiagnosing(true);
    setError('');
    setResult(null);

    try {
      const res = await fetch('/api/diagnostico', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ empresa, importId: parseInt(importId), teamName, leaderName }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? 'Error al diagnosticar');
      } else {
        setResult(data);
      }
    } catch (err) {
      setError(String(err));
    } finally {
      setDiagnosing(false);
    }
  }

  const companyMap = Object.fromEntries(
    (result?.companyAvgScores ?? []).map((s) => [s.dimension, s.avg_score])
  );

  return (
    <div className="min-h-screen bg-slate-50">
      <Nav empresa={empresa} />

      <main className="max-w-3xl mx-auto px-4 py-10 space-y-8">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Fase 2 — Diagnóstico</h1>
          <p className="text-slate-500 mt-1">Análisis causal de la brecha cultural del equipo.</p>
        </div>

        <section className="bg-white rounded-2xl border border-slate-200 p-6">
          <form onSubmit={handleDiagnose} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">ID de Medición</label>
                <input
                  value={importId}
                  onChange={(e) => setImportId(e.target.value)}
                  placeholder="Ej: 1"
                  className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Equipo</label>
                <input
                  value={teamName}
                  onChange={(e) => setTeamName(e.target.value)}
                  placeholder="Ej: Operaciones"
                  className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Tu nombre (líder)</label>
              <input
                value={leaderName}
                onChange={(e) => setLeaderName(e.target.value)}
                placeholder="Ej: Ana García"
                className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            {error && (
              <div className="bg-red-50 border border-red-200 rounded-lg px-4 py-3 text-red-700 text-sm">{error}</div>
            )}

            <button
              type="submit"
              disabled={!importId || !teamName || !leaderName || diagnosing}
              className="bg-indigo-600 text-white px-5 py-2 rounded-lg text-sm font-medium disabled:opacity-50 hover:bg-indigo-700 transition-colors"
            >
              {diagnosing ? 'Analizando con IA...' : 'Generar diagnóstico'}
            </button>
          </form>
        </section>

        {result && (
          <>
            {result.noGap ? (
              <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-6">
                <p className="text-emerald-800 font-semibold">Sin brechas críticas</p>
                <p className="text-emerald-700 text-sm mt-1">Todas las dimensiones de este equipo están sobre 3.2/5. ¡Bien!</p>
              </div>
            ) : (
              <div className="space-y-6">
                {/* Diagnosis header */}
                <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
                  <div className="flex items-start gap-4">
                    <div className="flex-1">
                      <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">Brecha principal</p>
                      <p className="text-xl font-bold text-red-600 mt-1">{result.gapDimension}</p>
                    </div>
                    {result.rootCauseDimension !== result.gapDimension && (
                      <div className="flex-1">
                        <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">Causa raíz</p>
                        <p className="text-xl font-bold text-amber-600 mt-1">{result.rootCauseDimension}</p>
                      </div>
                    )}
                  </div>

                  {result.causalPath.length > 1 && (
                    <div className="flex items-center gap-2 flex-wrap">
                      {result.causalPath.map((step, i) => (
                        <span key={i} className="flex items-center gap-1">
                          <span className="bg-slate-100 text-slate-700 text-xs px-2 py-1 rounded-full">{step}</span>
                          {i < result.causalPath.length - 1 && <span className="text-slate-400">→</span>}
                        </span>
                      ))}
                    </div>
                  )}

                  <div className="text-sm text-slate-600 leading-relaxed whitespace-pre-line border-t border-slate-100 pt-4">
                    {result.explanation}
                  </div>
                </div>

                {/* Value connections */}
                {result.valueConnections.length > 0 && (
                  <div className="bg-white rounded-2xl border border-slate-200 p-6">
                    <h3 className="font-semibold text-slate-800 mb-3">Conexión con los valores</h3>
                    <div className="space-y-3">
                      {result.valueConnections.map((vc, i) => (
                        <div key={i} className="flex gap-3">
                          <div className="w-1.5 h-1.5 rounded-full bg-indigo-400 mt-2 shrink-0" />
                          <div>
                            <span className="font-medium text-indigo-700">{vc.value_name}: </span>
                            <span className="text-sm text-slate-600">{vc.connection}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Score breakdown */}
                <div className="bg-white rounded-2xl border border-slate-200 p-6">
                  <h3 className="font-semibold text-slate-800 mb-1">Puntuaciones del equipo</h3>
                  <p className="text-xs text-slate-400 mb-4">La línea vertical es el promedio de la empresa. Rojo = crítico (&lt;2.5), Naranja = brecha (&lt;3.2).</p>
                  <div className="space-y-3">
                    {[...result.teamScores]
                      .sort((a, b) => a.avg_score - b.avg_score)
                      .map((s) => (
                        <div key={s.dimension} className="grid grid-cols-[1fr_auto] gap-x-4 items-center">
                          <div>
                            <p className="text-sm font-medium text-slate-700">{s.dimension}</p>
                            <ScoreBar score={s.avg_score} companyAvg={companyMap[s.dimension]} />
                          </div>
                          <span className="text-xs text-slate-400">n={s.respondent_count}</span>
                        </div>
                      ))}
                  </div>
                </div>

                {/* CTA */}
                <button
                  onClick={() =>
                    router.push(
                      `/${empresa}/plan?diagnosisId=${result.diagnosisId}&leaderId=${result.leaderId}&teamName=${encodeURIComponent(result.teamName)}`
                    )
                  }
                  className="w-full bg-indigo-600 text-white py-3 rounded-xl font-semibold hover:bg-indigo-700 transition-colors"
                >
                  Generar plan de acción →
                </button>
              </div>
            )}
          </>
        )}
      </main>
    </div>
  );
}
