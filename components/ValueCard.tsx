'use client';

export interface FormValue {
  id?: number;
  name: string;
  definition: string;
  examples: string[];
}

interface Props {
  value: FormValue;
  index: number;
  onChange: (v: FormValue) => void;
  onRemove: () => void;
}

export default function ValueCard({ value, index, onChange, onRemove }: Props) {
  const addExample = () => onChange({ ...value, examples: [...value.examples, ''] });

  const updateExample = (i: number, text: string) => {
    const examples = [...value.examples];
    examples[i] = text;
    onChange({ ...value, examples });
  };

  const removeExample = (i: number) => {
    onChange({ ...value, examples: value.examples.filter((_, idx) => idx !== i) });
  };

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-4">
      <div className="flex items-start justify-between gap-2">
        <span className="text-xs font-semibold text-slate-400 uppercase tracking-wide pt-1">
          Valor {index + 1}
        </span>
        <button
          onClick={onRemove}
          className="text-xs text-slate-400 hover:text-red-500 transition-colors"
        >
          Eliminar
        </button>
      </div>

      <div>
        <label className="block text-sm font-medium text-slate-700 mb-1">Nombre del valor</label>
        <input
          type="text"
          value={value.name}
          onChange={(e) => onChange({ ...value, name: e.target.value })}
          placeholder="Ej: Candor con cuidado"
          className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-slate-700 mb-1">Definición</label>
        <textarea
          value={value.definition}
          onChange={(e) => onChange({ ...value, definition: e.target.value })}
          placeholder="Qué significa este valor para tu empresa, en concreto"
          rows={2}
          className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 resize-none"
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-slate-700 mb-2">
          Ejemplos en acción{' '}
          <span className="text-slate-400 font-normal">(mínimo 2 — qué hace alguien cuando vive este valor)</span>
        </label>
        <div className="space-y-2">
          {value.examples.map((ex, i) => (
            <div key={i} className="flex gap-2">
              <input
                type="text"
                value={ex}
                onChange={(e) => updateExample(i, e.target.value)}
                placeholder={`Ejemplo ${i + 1}`}
                className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
              <button
                onClick={() => removeExample(i)}
                className="text-slate-400 hover:text-red-500 px-2 transition-colors"
              >
                ×
              </button>
            </div>
          ))}
        </div>
        <button
          onClick={addExample}
          className="mt-2 text-sm text-indigo-600 hover:text-indigo-700 font-medium"
        >
          + Agregar ejemplo
        </button>
      </div>
    </div>
  );
}
