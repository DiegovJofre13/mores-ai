import { NextResponse } from 'next/server';
import { getCompanyBySlug, getLeadersByCompany, createOrGetLeader } from '@/lib/db';

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const slug = searchParams.get('slug');
  if (!slug) return NextResponse.json({ error: 'Slug requerido' }, { status: 400 });

  const company = getCompanyBySlug(slug);
  if (!company) return NextResponse.json({ error: 'Empresa no encontrada' }, { status: 404 });

  const leaders = getLeadersByCompany(company.id);
  return NextResponse.json({ data: leaders });
}

export async function POST(req: Request) {
  const { empresaSlug, name } = await req.json();

  if (!empresaSlug || !name?.trim()) {
    return NextResponse.json({ error: 'Slug de empresa y nombre son requeridos' }, { status: 400 });
  }

  const company = getCompanyBySlug(empresaSlug);
  if (!company) return NextResponse.json({ error: 'Empresa no encontrada' }, { status: 404 });

  const leader = createOrGetLeader(company.id, name.trim());
  return NextResponse.json({ data: leader }, { status: 201 });
}
