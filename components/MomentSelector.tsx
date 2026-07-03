'use client';
import type { MomentType } from '@/lib/types';

interface Option {
  type: MomentType;
  label: string;
  description: string;
}

const OPTIONS: Option[] = [
  {
    type: 'reconocimiento',
    label: 'Reconocimiento',
    description: 'Conecta un logro concreto con un valor de la empresa',
  },
  {
    type: 'feedback',
    label: 'Feedback',
    description: 'Estructura una conversación difícil con candor y cuidado',
  },
  {
    type: 'cambio',
    label: 'Comunicar un cambio',
    description: 'Adapta un cambio al impacto real de tu equipo',
  },
];

interface Props {
  selected: MomentType | null;
  onChange: (type: MomentType) => void;
}

export default function MomentSelector({ selected, onChange }: Props) {
  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
      {OPTIONS.map((opt) => (
        <button
          key={opt.type}
          onClick={() => onChange(opt.type)}
          className={`rounded-xl border-2 p-4 text-left transition-colors ${
            selected === opt.type
              ? 'border-indigo-600 bg-indigo-50'
              : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50'
          }`}
        >
          <p className={`font-semibold text-sm ${selected === opt.type ? 'text-indigo-700' : 'text-slate-800'}`}>
            {opt.label}
          </p>
          <p className="mt-1 text-xs text-slate-500">{opt.description}</p>
        </button>
      ))}
    </div>
  );
}
