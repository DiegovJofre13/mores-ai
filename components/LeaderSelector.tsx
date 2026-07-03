'use client';
import { useState, useEffect } from 'react';

interface Leader {
  id: number;
  name: string;
  voice_notes: string;
}

interface Props {
  empresaSlug: string;
  onSelect: (leader: Leader) => void;
}

export default function LeaderSelector({ empresaSlug, onSelect }: Props) {
  const [leaders, setLeaders] = useState<Leader[]>([]);
  const [selected, setSelected] = useState<string>('');
  const [newName, setNewName] = useState('');
  const [creating, setCreating] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch(`/api/lideres?slug=${empresaSlug}`)
      .then((r) => r.json())
      .then((d) => setLeaders(d.data ?? []))
      .finally(() => setLoading(false));
  }, [empresaSlug]);

  const handleSelect = (value: string) => {
    setSelected(value);
    if (value === '__nuevo__') return;
    const leader = leaders.find((l) => String(l.id) === value);
    if (leader) onSelect(leader);
  };

  const handleCreate = async () => {
    if (!newName.trim()) return;
    setCreating(true);
    try {
      const res = await fetch('/api/lideres', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ empresaSlug, name: newName.trim() }),
      });
      const data = await res.json();
      if (res.ok) {
        setLeaders((prev) => [...prev, data.data]);
        onSelect(data.data);
      }
    } finally {
      setCreating(false);
    }
  };

  if (loading) return <p className="text-sm text-slate-500">Cargando líderes...</p>;

  return (
    <div className="space-y-3">
      <div>
        <label className="block text-sm font-medium text-slate-700 mb-1">
          {leaders.length === 0 ? 'Crea tu perfil para empezar' : '¿Quién eres?'}
        </label>
        {leaders.length > 0 && (
          <select
            value={selected}
            onChange={(e) => handleSelect(e.target.value)}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-white"
          >
            <option value="">Seleccionar líder</option>
            {leaders.map((l) => (
              <option key={l.id} value={String(l.id)}>
                {l.name}
              </option>
            ))}
            <option value="__nuevo__">+ Nuevo líder</option>
          </select>
        )}
      </div>

      {(selected === '__nuevo__' || leaders.length === 0) && (
        <div className="flex gap-2">
          <input
            type="text"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleCreate()}
            placeholder="Tu nombre"
            className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
          <button
            onClick={handleCreate}
            disabled={creating || !newName.trim()}
            className="rounded-lg bg-indigo-600 text-white px-4 py-2 text-sm font-medium hover:bg-indigo-700 disabled:opacity-50 transition-colors"
          >
            {creating ? 'Creando...' : 'Confirmar'}
          </button>
        </div>
      )}
    </div>
  );
}
