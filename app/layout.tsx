import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Mores — Copiloto Cultural',
  description: 'Ayuda a líderes a comunicar momentos clave anclados en los valores reales de su empresa',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es">
      <body className="bg-slate-50 text-slate-900 antialiased">
        {children}
      </body>
    </html>
  );
}
