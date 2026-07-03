'use client';
import { useState, useEffect } from 'react';
import { useParams } from 'next/navigation';
import ValueCard, { type FormValue } from '@/components/ValueCard';
import Link from 'next/link';
import Nav from '@/components/Nav';

interface FormData {
  name: string;
  tone: string;
  do_nots: string;
  values: FormValue[];
}

const EMPTY_FORM: FormData = { name: '', tone: '', do_nots: '', values: [] };

export default function MarcoCultural() {
  const params = useParams();
  const slug = params.empresa as string;

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState('');
  const [form, setForm] = useState<FormData>(EMPTY_FORM);

  useEffect(() => {
    fetch(`/api/empresa/${slug}`)
      .then((r) => r.json())
      .then((d) => {
        if (d?.data) {
          const c = d.data;
          setForm({
            name: c.name,
            tone: c.tone,
            do_nots: c.do_nots,
            values: c.values.map((v: { id: number; name: string; definition: string; examples: string[] }) => ({
              id: v.id,
              name: v.name,
              definition: v.definition,
              examples: v.examples,
            })),
          });
        }
      })
      .finally(() => setLoading(false));
  }, [slug]);

  const addValue = () =>
    setForm((f) => ({ ...f, values: [...f.values, { name: '', definition: '', examples: [] }] }));

  const updateValue = (i: number, v: FormValue) =>
    setForm((f) => { const values = [...f.values]; values[i] = v; return { ...f, values }; });

  const removeValue = (i: number) =>
    setForm((f) => ({ ...f, values: f.values.filter((_, idx) => idx !== i) }));

  const validate = (): string => {
    if (!form.name.trim()) return 'El nombre de la empresa es requerido';
    if (!form.tone.trim()) return 'El tono de comunicación es requerido';
    if (form.values.length === 0) return 'Agrega al menos un valor';
    for (const v of form.values) {
      if (!v.name.trim()) return 'Todos los valores deben tener un nombre';
      const filled = v.examples.filter((e) => e.trim());
      if (filled.length < 2) return `"${v.name || 'Valor sin nombre'}" necesita al menos 2 ejemplos concretos`;
    }
    return '';
  };

  const handleSave = async () => {
    const err = validate();
    if (err) { setError(err); return; }
    setSaving(true);
    setError('');
    try {
      const res = await fetch('/api/marco-cultural', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ slug, ...form }),
      });
      const data = await res.json();
      if (!res.ok) { setError(data.error || 'Error al guardar'); return; }
      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
    } catch {
      setError('Error de conexión');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p className="text-slate-500 text-sm">Cargando...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <Nav empresa={slug} />
    <main className="py-10 px-4">
      <div className="max-w-2xl mx-auto space-y-8">
        {/* Header */}
        <div className="flex items-start justify-between">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Marco Cultural</h1>
            <p className="text-sm text-slate-400 mt-0.5">/{slug}</p>
          </div>
          <Link
            href={`/${slug}/copiloto`}
            className="text-sm text-indigo-600 hover:text-indigo-700 font-medium"
          >
            Ir al copiloto →
          </Link>
        </div>

        {/* Informacion general */}
        <section className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
          <h2 className="text-base font-semibold text-slate-800">Información general</h2>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Nombre de la empresa
            </label>
            <input
              type="text"
              value={form.name}
              onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
              placeholder="Ej: Acme Corp"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Tono de comunicación
            </label>
            <textarea
              value={form.tone}
              onChange={(e) => setForm((f) => ({ ...f, tone: e.target.value }))}
              placeholder="Ej: Directo pero empático, sin jerga corporativa. Usamos el tuteo. Preferimos lo concreto sobre lo abstracto."
              rows={3}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 resize-none"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Lo que NO queremos reforzar{' '}
              <span className="text-slate-400 font-normal">(opcional)</span>
            </label>
            <textarea
              value={form.do_nots}
              onChange={(e) => setForm((f) => ({ ...f, do_nots: e.target.value }))}
              placeholder='Ej: No usar "familia", no prometer bonos ni resultados que no controlamos, no usar lenguaje burocrático.'
              rows={2}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 resize-none"
            />
          </div>
        </section>

        {/* Valores */}
        <section className="space-y-4">
          <h2 className="text-base font-semibold text-slate-800">Valores</h2>

          {form.values.length === 0 && (
            <p className="text-sm text-slate-500">
              Agrega los valores de tu empresa. Cada uno necesita al menos 2 ejemplos concretos de cómo se ve ese valor en acción.
            </p>
          )}

          {form.values.map((v, i) => (
            <ValueCard
              key={i}
              index={i}
              value={v}
              onChange={(val) => updateValue(i, val)}
              onRemove={() => removeValue(i)}
            />
          ))}

          <button
            onClick={addValue}
            className="w-full rounded-xl border-2 border-dashed border-slate-300 py-4 text-sm text-slate-500 hover:border-indigo-400 hover:text-indigo-600 transition-colors"
          >
            + Agregar valor
          </button>
        </section>

        {/* Save */}
        <div className="flex items-center gap-4 pb-8">
          <button
            onClick={handleSave}
            disabled={saving}
            className="rounded-lg bg-indigo-600 text-white px-6 py-2.5 text-sm font-medium hover:bg-indigo-700 disabled:opacity-50 transition-colors"
          >
            {saving ? 'Guardando...' : 'Guardar Marco Cultural'}
          </button>
          {saved && <span className="text-sm text-green-600 font-medium">Guardado correctamente</span>}
          {error && <span className="text-sm text-red-600">{error}</span>}
        </div>
      </div>
    </main>
    </div>
  );
}
