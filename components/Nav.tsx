'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

interface NavProps {
  empresa: string;
}

const steps = [
  { label: 'Marco Cultural', href: (e: string) => `/${e}/marco-cultural`, key: 'marco-cultural' },
  { label: '1. Encuesta', href: (e: string) => `/${e}/survey`, key: 'survey' },
  { label: '2. Diagnóstico', href: (e: string) => `/${e}/diagnostico`, key: 'diagnostico' },
  { label: '3. Plan', href: (e: string) => `/${e}/plan`, key: 'plan' },
  { label: '4. Copiloto', href: (e: string) => `/${e}/copiloto`, key: 'copiloto' },
  { label: '5. Seguimiento', href: (e: string) => `/${e}/seguimiento`, key: 'seguimiento' },
];

export default function Nav({ empresa }: NavProps) {
  const pathname = usePathname();

  return (
    <nav className="bg-white border-b border-slate-200 sticky top-0 z-50">
      <div className="max-w-5xl mx-auto px-4 py-3 flex items-center gap-2 flex-wrap">
        <span className="text-indigo-700 font-bold text-lg mr-4">Mores</span>
        {steps.map((step) => {
          const href = step.href(empresa);
          const isActive = pathname.includes(`/${step.key}`);
          return (
            <Link
              key={step.key}
              href={href}
              className={`px-3 py-1.5 rounded-full text-sm font-medium transition-colors ${
                isActive
                  ? 'bg-indigo-600 text-white'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              {step.label}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
