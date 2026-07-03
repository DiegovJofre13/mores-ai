import { NextRequest, NextResponse } from 'next/server';
import {
  getCompanyBySlug, getCompanyWithValues, createOrGetLeader,
  getTeamScores, getCompanyAvgScores, createDiagnosis,
} from '@/lib/db';
import { generateDiagnosis } from '@/lib/ai';
import { GAP_THRESHOLD } from '@/lib/diagnosticMapping';

export async function POST(req: NextRequest) {
  try {
    const { empresa, importId, teamName, leaderName } = await req.json() as {
      empresa: string;
      importId: number;
      teamName: string;
      leaderName: string;
    };

    if (!empresa || !importId || !teamName || !leaderName) {
      return NextResponse.json({ error: 'Faltan parámetros: empresa, importId, teamName, leaderName' }, { status: 400 });
    }

    const company = getCompanyWithValues(empresa);
    if (!company) {
      return NextResponse.json({ error: 'Empresa no encontrada' }, { status: 404 });
    }

    const leader = createOrGetLeader(company.id, leaderName);

    const teamScores = getTeamScores(importId, teamName);
    if (teamScores.length === 0) {
      return NextResponse.json({ error: 'No hay datos para este equipo en esta medición' }, { status: 404 });
    }

    const companyAvgScores = getCompanyAvgScores(importId);

    // Check there's at least one gap worth diagnosing
    const hasGap = teamScores.some((s) => s.avg_score < GAP_THRESHOLD);
    if (!hasGap) {
      return NextResponse.json({
        message: 'No se detectaron brechas significativas (todas las dimensiones ≥ 3.2)',
        teamScores,
        noGap: true,
      });
    }

    const values = company.values.map((v) => ({ name: v.name, definition: v.definition }));
    const aiOutput = await generateDiagnosis(company.name, values, teamName, teamScores, companyAvgScores);

    const diagnosisId = createDiagnosis({
      importId,
      companyId: company.id,
      leaderId: leader.id,
      teamName,
      gapDimension: aiOutput.gap_dimension,
      rootCauseDimension: aiOutput.root_cause_dimension,
      explanation: aiOutput.explanation,
      causalPath: aiOutput.causal_path,
      valueConnections: aiOutput.value_connections,
    });

    return NextResponse.json({
      diagnosisId,
      leaderId: leader.id,
      teamName,
      gapDimension: aiOutput.gap_dimension,
      rootCauseDimension: aiOutput.root_cause_dimension,
      explanation: aiOutput.explanation,
      causalPath: aiOutput.causal_path,
      valueConnections: aiOutput.value_connections,
      teamScores,
      companyAvgScores,
    });
  } catch (err) {
    console.error('diagnostico error:', err);
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}
