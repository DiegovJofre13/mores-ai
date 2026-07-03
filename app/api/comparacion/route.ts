import { NextRequest, NextResponse } from 'next/server';
import {
  getCompanyBySlug, getTeamScores, createComparisons, getComparisons,
} from '@/lib/db';
import type { DimensionName } from '@/lib/diagnosticMapping';

export async function POST(req: NextRequest) {
  try {
    const { empresa, import1Id, import2Id, teamName } = await req.json() as {
      empresa: string;
      import1Id: number;
      import2Id: number;
      teamName: string;
    };

    if (!empresa || !import1Id || !import2Id || !teamName) {
      return NextResponse.json({ error: 'Faltan parámetros: empresa, import1Id, import2Id, teamName' }, { status: 400 });
    }

    const company = getCompanyBySlug(empresa);
    if (!company) {
      return NextResponse.json({ error: 'Empresa no encontrada' }, { status: 404 });
    }

    const scores1 = getTeamScores(import1Id, teamName);
    const scores2 = getTeamScores(import2Id, teamName);

    if (scores1.length === 0 || scores2.length === 0) {
      return NextResponse.json({ error: 'No hay datos para este equipo en una o ambas mediciones' }, { status: 404 });
    }

    const scoreMap1 = Object.fromEntries(scores1.map((s) => [s.dimension, s.avg_score]));
    const scoreMap2 = Object.fromEntries(scores2.map((s) => [s.dimension, s.avg_score]));

    const allDimensions = [...new Set([...Object.keys(scoreMap1), ...Object.keys(scoreMap2)])] as DimensionName[];

    const comparisons = allDimensions
      .filter((d) => scoreMap1[d] !== undefined && scoreMap2[d] !== undefined)
      .map((d) => ({
        dimension: d,
        score1: scoreMap1[d],
        score2: scoreMap2[d],
        delta: Math.round((scoreMap2[d] - scoreMap1[d]) * 100) / 100,
      }));

    createComparisons({
      companyId: company.id,
      import1Id,
      import2Id,
      teamName,
      comparisons,
    });

    const improved = comparisons.filter((c) => c.delta > 0).sort((a, b) => b.delta - a.delta);
    const declined = comparisons.filter((c) => c.delta < 0).sort((a, b) => a.delta - b.delta);
    const unchanged = comparisons.filter((c) => c.delta === 0);

    return NextResponse.json({ comparisons, improved, declined, unchanged, teamName });
  } catch (err) {
    console.error('comparacion error:', err);
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}
