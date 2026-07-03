'use client';

import { useState } from 'react';
import { useParams } from 'next/navigation';

interface Question {
  id: string;
  text: string;
  scale: 'Likert 1-5' | 'open';
}

interface TemplateData {
  id: number;
  title: string;
  questions: Question[];
  expires_at: string;
}

const SCALE_LABELS = ['', 'Muy en desacuerdo', 'En desacuerdo', 'Neutro', 'De acuerdo', 'Muy de acuerdo'];

export default function EncuestaPage() {
  const params = useParams();
  const empresa = params.empresa as string;
  const token = params.token as string;

  const [template, setTemplate] = useState<TemplateData | null>(null);
  const [loading, setLoading] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [answers, setAnswers] = useState<Record<string, number | string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState('');

  // Load template on first render
  useState(() => {
    async function load() {
      setLoading(true);
      try {
        const res = await fetch(`/api/survey/${token}/template`);
        if (!res.ok) {
          setError('Encuesta no encontrada o expirada');
          return;
        }
        const data = await res.json();
        setTemplate(data);
        const parsedQuestions: Question[] = typeof data.questions === 'string'
          ? JSON.parse(data.questions)
          : data.questions;
        setTemplate({ ...data, questions: parsedQuestions });
      } catch (err) {
        setError(String(err));
      } finally {
        setLoading(false);
        setLoaded(true);
      }
    }
    load();
  });

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!template) return;

    const questions: Question[] = template.questions;
    const missing = questions.filter((q) => q.scale !== 'open' && !answers[q.id]);
    if (missing.length > 0) {
      alert(`Por favor responde todas las preguntas de escala.`);
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch(`/api/survey/${token}/respond`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ answers }),
      });
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error);
      }
      setSubmitted(true);
    } catch (err) {
      alert('Error al enviar: ' + String(err));
    } finally {
      setSubmitting(false);
    }
  }

  if (submitted) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center px-4">
        <div className="max-w-md w-full bg-white rounded-2xl border border-slate-200 p-8 text-center space-y-4">
          <div className="text-5xl">Gracias</div>
          <h1 className="text-xl font-bold text-slate-900">Respuesta enviada</h1>
          <p className="text-slate-500 text-sm">Tu respuesta es anónima y ayudará a mejorar la cultura del equipo.</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center px-4">
        <div className="max-w-md w-full bg-red-50 border border-red-200 rounded-2xl p-8 text-center">
          <p className="text-red-700 font-medium">{error}</p>
        </div>
      </div>
    );
  }

  if (loading || !template) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <p className="text-slate-400">Cargando encuesta...</p>
      </div>
    );
  }

  const questions: Question[] = template.questions;

  return (
    <div className="min-h-screen bg-slate-50 py-10 px-4">
      <div className="max-w-2xl mx-auto space-y-8">
        <div className="text-center space-y-2">
          <p className="text-indigo-600 font-semibold text-sm uppercase tracking-wider">Encuesta anónima</p>
          <h1 className="text-2xl font-bold text-slate-900">{template.title}</h1>
          <p className="text-slate-500 text-sm">Tus respuestas son completamente anónimas.</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          {questions.map((q, i) => (
            <div key={q.id} className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
              <p className="font-medium text-slate-800">
                <span className="text-slate-400 mr-2">{i + 1}.</span>
                {q.text}
              </p>

              {q.scale === 'open' ? (
                <textarea
                  value={(answers[q.id] as string) ?? ''}
                  onChange={(e) => setAnswers((prev) => ({ ...prev, [q.id]: e.target.value }))}
                  placeholder="Escribe tu respuesta aquí (opcional)"
                  rows={3}
                  className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm resize-none focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              ) : (
                <div className="flex gap-2 flex-wrap">
                  {[1, 2, 3, 4, 5].map((v) => (
                    <button
                      key={v}
                      type="button"
                      onClick={() => setAnswers((prev) => ({ ...prev, [q.id]: v }))}
                      className={`flex-1 min-w-[52px] py-3 rounded-xl border-2 text-sm font-bold transition-all ${
                        answers[q.id] === v
                          ? 'bg-indigo-600 border-indigo-600 text-white'
                          : 'bg-white border-slate-200 text-slate-600 hover:border-indigo-300'
                      }`}
                      title={SCALE_LABELS[v]}
                    >
                      {v}
                    </button>
                  ))}
                </div>
              )}
              {q.scale !== 'open' && answers[q.id] && (
                <p className="text-xs text-slate-400">{SCALE_LABELS[answers[q.id] as number]}</p>
              )}
            </div>
          ))}

          <button
            type="submit"
            disabled={submitting}
            className="w-full bg-indigo-600 text-white py-3 rounded-xl font-semibold disabled:opacity-50 hover:bg-indigo-700 transition-colors"
          >
            {submitting ? 'Enviando...' : 'Enviar respuestas'}
          </button>

          <p className="text-center text-xs text-slate-400">
            Esta encuesta expira el {new Date(template.expires_at).toLocaleDateString('es-CL')}
          </p>
        </form>
      </div>
    </div>
  );
}
