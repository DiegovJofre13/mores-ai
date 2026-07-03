'use client';

import { useState, useRef } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Nav from '@/components/Nav';

interface ImportResult {
  importId: number;
  totalRespondents: number;
  teams: string[];
  dimensionsFound: string[];
  commentsCollected: number;
}

export default function SurveyPage() {
  const params = useParams();
  const empresa = params.empresa as string;
  const router = useRouter();

  // CSV import state
  const [importLabel, setImportLabel] = useState('');
  const [periodLabel, setPeriodLabel] = useState('');
  const [teamColumn, setTeamColumn] = useState('team_name');
  const [file, setFile] = useState<File | null>(null);
  const [importing, setImporting] = useState(false);
  const [importResult, setImportResult] = useState<ImportResult | null>(null);
  const [importError, setImportError] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);

  // In-app survey state
  const [generatingToken, setGeneratingToken] = useState(false);
  const [surveyToken, setSurveyToken] = useState('');
  const [surveyTitle, setSurveyTitle] = useState('');
  const [generatedQuestions, setGeneratedQuestions] = useState<{ id: string; text: string; scale: string }[]>([]);

  async function handleImport(e: React.FormEvent) {
    e.preventDefault();
    if (!file) return;
    setImporting(true);
    setImportError('');
    setImportResult(null);

    const form = new FormData();
    form.append('file', file);
    form.append('empresa', empresa);
    form.append('importLabel', importLabel || `Medición ${new Date().toLocaleDateString('es-CL')}`);
    form.append('periodLabel', periodLabel);
    form.append('teamColumn', teamColumn);

    try {
      const res = await fetch('/api/survey/import', { method: 'POST', body: form });
      const data = await res.json();
      if (!res.ok) {
        setImportError(data.error ?? 'Error al importar');
      } else {
        setImportResult(data);
      }
    } catch (err) {
      setImportError(String(err));
    } finally {
      setImporting(false);
    }
  }

  async function handleGenerateSurvey() {
    setGeneratingToken(true);
    try {
      const res = await fetch('/api/survey/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ empresa }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setSurveyToken(data.token);
      setSurveyTitle(data.title);
      setGeneratedQuestions(data.questions);
    } catch (err) {
      alert('Error al generar encuesta: ' + String(err));
    } finally {
      setGeneratingToken(false);
    }
  }

  const surveyUrl = surveyToken
    ? `${window.location.origin}/${empresa}/encuesta/${surveyToken}`
    : '';

  return (
    <div className="min-h-screen bg-slate-50">
      <Nav empresa={empresa} />

      <main className="max-w-3xl mx-auto px-4 py-10 space-y-10">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Fase 1 — Encuesta</h1>
          <p className="text-slate-500 mt-1">Importa resultados de encuesta o genera una nueva encuesta personalizada.</p>
        </div>

        {/* CSV Import */}
        <section className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
          <h2 className="text-lg font-semibold text-slate-800">Importar CSV (Qualtrics / Culture Amp)</h2>
          <p className="text-sm text-slate-500">Una fila por respondente. Las columnas deben usar los IDs del diccionario (ej: q1_lead_trust, q3_psafety_speak) o nombres descriptivos.</p>

          <form onSubmit={handleImport} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Nombre de la medición</label>
                <input
                  value={importLabel}
                  onChange={(e) => setImportLabel(e.target.value)}
                  placeholder="Ej: Medición Q1 2025"
                  className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Período</label>
                <input
                  value={periodLabel}
                  onChange={(e) => setPeriodLabel(e.target.value)}
                  placeholder="Ej: Enero 2025"
                  className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Columna de equipo</label>
              <input
                value={teamColumn}
                onChange={(e) => setTeamColumn(e.target.value)}
                placeholder="team_name"
                className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
              <p className="text-xs text-slate-400 mt-1">Nombre exacto de la columna que identifica el equipo en tu CSV</p>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Archivo CSV</label>
              <input
                ref={fileRef}
                type="file"
                accept=".csv"
                onChange={(e) => setFile(e.target.files?.[0] ?? null)}
                className="w-full text-sm text-slate-500 file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:bg-indigo-50 file:text-indigo-700 file:font-medium hover:file:bg-indigo-100"
              />
            </div>

            {importError && (
              <div className="bg-red-50 border border-red-200 rounded-lg px-4 py-3 text-red-700 text-sm">{importError}</div>
            )}

            <button
              type="submit"
              disabled={!file || importing}
              className="bg-indigo-600 text-white px-5 py-2 rounded-lg text-sm font-medium disabled:opacity-50 hover:bg-indigo-700 transition-colors"
            >
              {importing ? 'Importando...' : 'Importar CSV'}
            </button>
          </form>

          {importResult && (
            <div className="mt-4 bg-green-50 border border-green-200 rounded-xl p-4 space-y-3">
              <p className="text-green-800 font-semibold">Importación exitosa</p>
              <p className="text-sm text-green-700">
                {importResult.totalRespondents} respondentes · {importResult.teams.length} equipos · {importResult.dimensionsFound.length} dimensiones · {importResult.commentsCollected} comentarios
              </p>
              <div>
                <p className="text-xs font-medium text-green-700 mb-1">Equipos detectados:</p>
                <div className="flex flex-wrap gap-1">
                  {importResult.teams.map((t) => (
                    <span key={t} className="bg-green-100 text-green-800 text-xs px-2 py-0.5 rounded-full">{t}</span>
                  ))}
                </div>
              </div>
              <button
                onClick={() => router.push(`/${empresa}/diagnostico?importId=${importResult.importId}`)}
                className="bg-indigo-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-indigo-700 transition-colors"
              >
                Ir al diagnóstico →
              </button>
            </div>
          )}
        </section>

        {/* In-app survey */}
        <section className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
          <h2 className="text-lg font-semibold text-slate-800">Generar encuesta personalizada</h2>
          <p className="text-sm text-slate-500">La IA genera preguntas ancladas a los valores de tu empresa. Se crea un enlace único para que el equipo responda.</p>

          {!surveyToken ? (
            <button
              onClick={handleGenerateSurvey}
              disabled={generatingToken}
              className="bg-indigo-600 text-white px-5 py-2 rounded-lg text-sm font-medium disabled:opacity-50 hover:bg-indigo-700 transition-colors"
            >
              {generatingToken ? 'Generando...' : 'Generar encuesta con IA'}
            </button>
          ) : (
            <div className="space-y-4">
              <div className="bg-indigo-50 border border-indigo-200 rounded-xl p-4">
                <p className="font-semibold text-indigo-900 mb-1">{surveyTitle}</p>
                <p className="text-sm text-indigo-700 mb-3">Enlace para compartir con el equipo:</p>
                <div className="flex gap-2">
                  <input
                    readOnly
                    value={surveyUrl}
                    className="flex-1 bg-white border border-indigo-200 rounded-lg px-3 py-2 text-sm font-mono text-slate-700"
                  />
                  <button
                    onClick={() => navigator.clipboard.writeText(surveyUrl)}
                    className="bg-indigo-600 text-white px-3 py-2 rounded-lg text-sm font-medium hover:bg-indigo-700"
                  >
                    Copiar
                  </button>
                </div>
              </div>

              <div>
                <p className="text-sm font-medium text-slate-700 mb-2">Preguntas generadas:</p>
                <div className="space-y-2">
                  {generatedQuestions.map((q, i) => (
                    <div key={q.id} className="flex gap-3 text-sm">
                      <span className="text-slate-400 w-5 shrink-0">{i + 1}.</span>
                      <span className="text-slate-700">{q.text}</span>
                      <span className="text-slate-400 shrink-0 ml-auto">{q.scale === 'open' ? 'Abierta' : '1-5'}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
