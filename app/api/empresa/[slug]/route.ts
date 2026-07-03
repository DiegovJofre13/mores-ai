import { NextResponse } from 'next/server';
import { getCompanyWithValues } from '@/lib/db';

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ slug: string }> }
) {
  const { slug } = await params;
  const company = getCompanyWithValues(slug);
  if (!company) return NextResponse.json({ data: null }, { status: 404 });
  return NextResponse.json({ data: company });
}
