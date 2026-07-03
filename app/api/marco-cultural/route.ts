import { NextResponse } from 'next/server';
import { upsertCompany } from '@/lib/db';

export async function POST(req: Request) {
  const body = await req.json();
  const { slug, name, tone, do_nots, values } = body;

  if (!slug || !name?.trim()) {
    return NextResponse.json({ error: 'Slug y nombre son requeridos' }, { status: 400 });
  }
  if (!tone?.trim()) {
    return NextResponse.json({ error: 'El tono de comunicación es requerido' }, { status: 400 });
  }
  if (!Array.isArray(values) || values.length === 0) {
    return NextResponse.json({ error: 'Debes agregar al menos un valor' }, { status: 400 });
  }
  for (const v of values) {
    if (!v.name?.trim()) {
      return NextResponse.json({ error: 'Todos los valores deben tener un nombre' }, { status: 400 });
    }
    if (!Array.isArray(v.examples) || v.examples.filter((e: string) => e?.trim()).length < 2) {
      return NextResponse.json(
        { error: `El valor "${v.name}" necesita al menos 2 ejemplos concretos` },
        { status: 400 }
      );
    }
  }

  try {
    const company = upsertCompany({
      slug: slug.toLowerCase().trim(),
      name: name.trim(),
      tone: tone.trim(),
      do_nots: (do_nots ?? '').trim(),
      values: values.map((v: { name: string; definition: string; examples: string[] }) => ({
        name: v.name.trim(),
        definition: (v.definition ?? '').trim(),
        examples: v.examples.filter((e: string) => e?.trim()).map((e: string) => e.trim()),
      })),
    });
    return NextResponse.json({ data: company }, { status: 200 });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: 'Error al guardar' }, { status: 500 });
  }
}
