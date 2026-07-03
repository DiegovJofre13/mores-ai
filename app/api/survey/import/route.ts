import { NextRequest, NextResponse } from 'next/server';
import Papa from 'papaparse';
import {
  getCompanyBySlug, createSurveyImport, insertSurveyResults, insertSurveyComments,
} from '@/lib/db';
import { QUESTION_DIMENSION_MAP, inferDimension } from '@/lib/diagnosticMapping';
import type { DimensionName } from '@/lib/diagnosticMapping';

export async function POST(req: NextRequest) {
  try {
    const form = await req.formData();
    const file = form.get('file') as File | null;
    const slug = form.get('empresa') as string;
    const importLabel = (form.get('importLabel') as string) || 'Medición';
    const periodLabel = (form.get('periodLabel') as string) || '';
    const teamColumnHint = (form.get('teamColumn') as string) || '';

    if (!file || !slug) {
      return NextResponse.json({ error: 'Falta archivo o empresa' }, { status: 400 });
    }

    const company = getCompanyBySlug(slug);
    if (!company) {
      return NextResponse.json({ error: 'Empresa no encontrada' }, { status: 404 });
    }

    const csvText = await file.text();

    const parsed = Papa.parse<Record<string, string>>(csvText, {
      header: true,
      skipEmptyLines: true,
      dynamicTyping: false,
    });

    if (parsed.errors.length > 0 && parsed.data.length === 0) {
      return NextResponse.json({ error: 'CSV inválido', details: parsed.errors[0].message }, { status: 400 });
    }

    const rows = parsed.data;
    if (rows.length === 0) {
      return NextResponse.json({ error: 'El CSV no tiene filas de datos' }, { status: 400 });
    }

    const headers = Object.keys(rows[0]);

    // Detect team column
    const teamCol = teamColumnHint && headers.includes(teamColumnHint)
      ? teamColumnHint
      : headers.find((h) =>
          ['team_name', 'team', 'equipo', 'area', 'departamento', 'department'].includes(h.toLowerCase())
        ) ?? '';

    // Map each header to a dimension
    const dimensionCols: { col: string; dim: DimensionName }[] = [];
    const openCols: string[] = [];

    for (const h of headers) {
      if (h === teamCol) continue;

      // Try exact match first (quipu format: q1_lead_trust, etc.)
      if (QUESTION_DIMENSION_MAP[h]) {
        dimensionCols.push({ col: h, dim: QUESTION_DIMENSION_MAP[h] });
        continue;
      }

      // Try keyword inference
      const inferred = inferDimension(h);
      if (inferred) {
        dimensionCols.push({ col: h, dim: inferred });
        continue;
      }

      // Collect potential open-text columns
      const lower = h.toLowerCase();
      if (lower.includes('comment') || lower.includes('open') || lower.includes('comment') || lower.includes('texto') || lower.includes('otro')) {
        openCols.push(h);
      }
    }

    if (dimensionCols.length === 0) {
      return NextResponse.json({
        error: 'No se detectaron columnas de dimensiones en el CSV. Asegúrate de usar los IDs del diccionario (q1_lead_trust, etc.) o nombres descriptivos.',
      }, { status: 400 });
    }

    // Aggregate by team
    type TeamAgg = { scores: Record<string, number[]> };
    const teamMap: Record<string, TeamAgg> = {};

    for (const row of rows) {
      const teamName = teamCol ? (row[teamCol]?.trim() || 'Sin equipo') : 'EMPRESA';

      if (!teamMap[teamName]) teamMap[teamName] = { scores: {} };

      for (const { col, dim } of dimensionCols) {
        const val = parseFloat(row[col]);
        if (isNaN(val) || val < 1 || val > 5) continue;
        if (!teamMap[teamName].scores[dim]) teamMap[teamName].scores[dim] = [];
        teamMap[teamName].scores[dim].push(val);
      }
    }

    const importId = createSurveyImport({
      companyId: company.id,
      importLabel,
      periodLabel,
      totalRespondents: rows.length,
      teamColumn: teamCol,
    });

    // Build survey_results rows
    const results = [];
    for (const [teamName, agg] of Object.entries(teamMap)) {
      for (const [dim, scores] of Object.entries(agg.scores)) {
        if (scores.length === 0) continue;
        const avg = scores.reduce((a, b) => a + b, 0) / scores.length;
        results.push({
          import_id: importId,
          company_id: company.id,
          team_name: teamName,
          dimension: dim as DimensionName,
          avg_score: Math.round(avg * 100) / 100,
          respondent_count: scores.length,
        });
      }
    }

    insertSurveyResults(results);

    // Collect open text comments
    const comments = [];
    for (const row of rows) {
      const teamName = teamCol ? (row[teamCol]?.trim() || 'Sin equipo') : 'EMPRESA';
      for (const col of openCols) {
        const text = row[col]?.trim();
        if (text && text.length > 3) {
          comments.push({ import_id: importId, team_name: teamName, question_id: col, comment_text: text });
        }
      }
    }
    insertSurveyComments(comments);

    const teams = Object.keys(teamMap);
    const dimensionsFound = [...new Set(dimensionCols.map((d) => d.dim))];

    return NextResponse.json({
      importId,
      totalRespondents: rows.length,
      teams,
      dimensionsFound,
      commentsCollected: comments.length,
    });
  } catch (err) {
    console.error('survey/import error:', err);
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}
