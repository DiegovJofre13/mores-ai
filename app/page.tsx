'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';

export default function Home() {
  const router = useRouter();
  const [slug, setSlug] = useState('');
  const [error, setError] = useState('');

  const toSlug = (s: string) =>
    s.toLowerCase().trim().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '');

  const navigate = (dest: 'marco-cultural' | 'copiloto') => {
    const s = toSlug(slug);
    if (!s) { setError('Ingresa el identificador de tu empresa'); return; }
    router.push(`/${s}/${dest}`);
  };

  return (
    <main className="min-h-screen flex items-center justify-center px-4">
      <div className="w-full max-w-md space-y-8">
        <div className="text-center">
          <h1 className="text-3xl font-bold text-slate-900">Mores</h1>
          <p className="mt-2 text-slate-500 text-sm">
            Copiloto para líderes que comunican cultura — no volumen.
          </p>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-5">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Identificador de tu empresa
            </label>
            <input
              type="text"
              value={slug}
              onChange={(e) => { setSlug(e.target.value); setError(''); }}
              onKeyDown={(e) => e.key === 'Enter' && navigate('copiloto')}
              placeholder="mi-empresa"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
            {error && <p className="mt-1 text-xs text-red-600">{error}</p>}
            <p className="mt-1 text-xs text-slate-400">
              Solo letras, números y guiones. Ejemplo: acme-corp
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <button
              onClick={() => navigate('marco-cultural')}
              className="rounded-xl border-2 border-slate-200 bg-white p-4 text-left hover:border-slate-300 hover:bg-slate-50 transition-colors"
            >
              <p className="font-semibold text-sm text-slate-800">Soy de RR.HH.</p>
              <p className="mt-1 text-xs text-slate-500">Marco Cultural</p>
            </button>
            <button
              onClick={() => navigate('copiloto')}
              className="rounded-xl border-2 border-indigo-200 bg-indigo-50 p-4 text-left hover:border-indigo-300 transition-colors"
            >
              <p className="font-semibold text-sm text-indigo-800">Soy líder</p>
              <p className="mt-1 text-xs text-indigo-600">Copiloto</p>
            </button>
          </div>

          <div className="pt-2 border-t border-slate-100 grid grid-cols-3 gap-2">
            <button
              onClick={() => { const s = toSlug(slug); if (!s) { setError('Ingresa el identificador'); return; } router.push(`/${s}/survey`); }}
              className="rounded-lg border border-slate-200 bg-white px-2 py-2 text-xs text-slate-600 hover:bg-slate-50 transition-colors text-center"
            >
              Encuesta
            </button>
            <button
              onClick={() => { const s = toSlug(slug); if (!s) { setError('Ingresa el identificador'); return; } router.push(`/${s}/diagnostico`); }}
              className="rounded-lg border border-slate-200 bg-white px-2 py-2 text-xs text-slate-600 hover:bg-slate-50 transition-colors text-center"
            >
              Diagnóstico
            </button>
            <button
              onClick={() => { const s = toSlug(slug); if (!s) { setError('Ingresa el identificador'); return; } router.push(`/${s}/seguimiento`); }}
              className="rounded-lg border border-slate-200 bg-white px-2 py-2 text-xs text-slate-600 hover:bg-slate-50 transition-colors text-center"
            >
              Seguimiento
            </button>
          </div>
        </div>

        <p className="text-center text-xs text-slate-400">
          Todo borrador es editable. Nada se envía automáticamente.
        </p>
      </div>
    </main>
  );
}
