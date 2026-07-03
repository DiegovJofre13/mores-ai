import { DatabaseSync, type StatementResultingChanges } from 'node:sqlite';
import path from 'node:path';
import fs from 'node:fs';
import type {
  Company, CompanyValue, FullCompany, FullValue, Leader,
  SurveyImport, SurveyResult, SurveyComment, Diagnosis,
  ActionPlan, PlannedAction, PlannedActionFull, MeasurementComparison,
  SurveyTemplate, InAppResponse, TeamDimensionScore, ActionStatus,
} from './types';
import { PRACTICES_CATALOG } from './practicesCatalog';

function rowid(res: StatementResultingChanges): number {
  return Number(res.lastInsertRowid);
}

function asRow<T>(raw: unknown): T | undefined { return raw as unknown as T | undefined; }
function asRows<T>(raw: unknown[]): T[] { return raw as unknown as T[]; }

const dataDir = path.join(process.cwd(), 'data');
if (!fs.existsSync(dataDir)) fs.mkdirSync(dataDir, { recursive: true });

const DB_PATH = path.join(dataDir, 'mores.sqlite');

declare global {
  // eslint-disable-next-line no-var
  var __db: DatabaseSync | undefined;
}

function openDb(): DatabaseSync {
  const db = new DatabaseSync(DB_PATH);

  db.exec(`
    PRAGMA journal_mode = WAL;
    PRAGMA foreign_keys = ON;

    CREATE TABLE IF NOT EXISTS companies (
      id         INTEGER PRIMARY KEY AUTOINCREMENT,
      slug       TEXT UNIQUE NOT NULL,
      name       TEXT NOT NULL,
      tone       TEXT NOT NULL DEFAULT '',
      do_nots    TEXT NOT NULL DEFAULT '',
      created_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS company_values (
      id         INTEGER PRIMARY KEY AUTOINCREMENT,
      company_id INTEGER NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
      name       TEXT NOT NULL,
      definition TEXT NOT NULL DEFAULT '',
      sort_order INTEGER DEFAULT 0,
      created_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS value_examples (
      id         INTEGER PRIMARY KEY AUTOINCREMENT,
      value_id   INTEGER NOT NULL REFERENCES company_values(id) ON DELETE CASCADE,
      example    TEXT NOT NULL,
      sort_order INTEGER DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS leaders (
      id          INTEGER PRIMARY KEY AUTOINCREMENT,
      company_id  INTEGER NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
      name        TEXT NOT NULL,
      voice_notes TEXT DEFAULT '',
      created_at  TEXT DEFAULT (datetime('now')),
      updated_at  TEXT DEFAULT (datetime('now')),
      UNIQUE(company_id, name)
    );

    CREATE TABLE IF NOT EXISTS interactions (
      id             INTEGER PRIMARY KEY AUTOINCREMENT,
      leader_id      INTEGER NOT NULL REFERENCES leaders(id),
      company_id     INTEGER NOT NULL REFERENCES companies(id),
      moment_type    TEXT NOT NULL CHECK(moment_type IN ('reconocimiento','feedback','cambio')),
      context_text   TEXT NOT NULL,
      ai_draft       TEXT NOT NULL,
      final_text     TEXT,
      value_anchored TEXT,
      created_at     TEXT DEFAULT (datetime('now'))
    );

    -- Phase 2 tables ──────────────────────────────────────────────────────────

    CREATE TABLE IF NOT EXISTS survey_imports (
      id                INTEGER PRIMARY KEY AUTOINCREMENT,
      company_id        INTEGER NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
      import_label      TEXT NOT NULL,
      period_label      TEXT NOT NULL DEFAULT '',
      total_respondents INTEGER NOT NULL DEFAULT 0,
      team_column       TEXT NOT NULL DEFAULT 'team_name',
      created_at        TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS survey_results (
      id               INTEGER PRIMARY KEY AUTOINCREMENT,
      import_id        INTEGER NOT NULL REFERENCES survey_imports(id) ON DELETE CASCADE,
      company_id       INTEGER NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
      team_name        TEXT NOT NULL,
      dimension        TEXT NOT NULL,
      avg_score        REAL NOT NULL,
      respondent_count INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS survey_comments (
      id           INTEGER PRIMARY KEY AUTOINCREMENT,
      import_id    INTEGER NOT NULL REFERENCES survey_imports(id) ON DELETE CASCADE,
      team_name    TEXT NOT NULL DEFAULT '',
      question_id  TEXT NOT NULL DEFAULT 'q_open',
      comment_text TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS diagnoses (
      id                   INTEGER PRIMARY KEY AUTOINCREMENT,
      import_id            INTEGER NOT NULL REFERENCES survey_imports(id),
      company_id           INTEGER NOT NULL REFERENCES companies(id),
      leader_id            INTEGER NOT NULL REFERENCES leaders(id),
      team_name            TEXT NOT NULL,
      gap_dimension        TEXT NOT NULL,
      root_cause_dimension TEXT NOT NULL,
      explanation          TEXT NOT NULL,
      causal_path          TEXT NOT NULL DEFAULT '[]',
      value_connections    TEXT NOT NULL DEFAULT '[]',
      created_at           TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS practices_catalog (
      id                   INTEGER PRIMARY KEY,
      name                 TEXT NOT NULL,
      description          TEXT NOT NULL,
      frequency            TEXT NOT NULL,
      duration_minutes     INTEGER NOT NULL DEFAULT 30,
      evidence_source      TEXT NOT NULL DEFAULT '',
      target_dimensions    TEXT NOT NULL DEFAULT '[]',
      implementation_notes TEXT NOT NULL DEFAULT ''
    );

    CREATE TABLE IF NOT EXISTS action_plans (
      id           INTEGER PRIMARY KEY AUTOINCREMENT,
      diagnosis_id INTEGER NOT NULL REFERENCES diagnoses(id),
      company_id   INTEGER NOT NULL REFERENCES companies(id),
      leader_id    INTEGER NOT NULL REFERENCES leaders(id),
      team_name    TEXT NOT NULL,
      created_at   TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS planned_actions (
      id           INTEGER PRIMARY KEY AUTOINCREMENT,
      plan_id      INTEGER NOT NULL REFERENCES action_plans(id) ON DELETE CASCADE,
      practice_id  INTEGER NOT NULL REFERENCES practices_catalog(id),
      rationale    TEXT NOT NULL DEFAULT '',
      status       TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','done','skipped')),
      completed_at TEXT
    );

    CREATE TABLE IF NOT EXISTS measurement_comparisons (
      id         INTEGER PRIMARY KEY AUTOINCREMENT,
      company_id INTEGER NOT NULL REFERENCES companies(id),
      import1_id INTEGER NOT NULL REFERENCES survey_imports(id),
      import2_id INTEGER NOT NULL REFERENCES survey_imports(id),
      team_name  TEXT NOT NULL,
      dimension  TEXT NOT NULL,
      score1     REAL NOT NULL,
      score2     REAL NOT NULL,
      delta      REAL NOT NULL,
      created_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS survey_templates (
      id         INTEGER PRIMARY KEY AUTOINCREMENT,
      company_id INTEGER NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
      title      TEXT NOT NULL,
      questions  TEXT NOT NULL DEFAULT '[]',
      token      TEXT UNIQUE NOT NULL,
      created_at TEXT DEFAULT (datetime('now')),
      expires_at TEXT
    );

    CREATE TABLE IF NOT EXISTS survey_in_app_responses (
      id               INTEGER PRIMARY KEY AUTOINCREMENT,
      template_id      INTEGER NOT NULL REFERENCES survey_templates(id) ON DELETE CASCADE,
      respondent_token TEXT NOT NULL,
      answers          TEXT NOT NULL DEFAULT '{}',
      created_at       TEXT DEFAULT (datetime('now'))
    );
  `);

  // Seed practices_catalog on first run
  const count = (db.prepare('SELECT COUNT(*) as c FROM practices_catalog').get() as unknown as { c: number }).c;
  if (count === 0) {
    const insert = db.prepare(`
      INSERT INTO practices_catalog (id, name, description, frequency, duration_minutes, evidence_source, target_dimensions, implementation_notes)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `);
    db.exec('BEGIN');
    for (const p of PRACTICES_CATALOG) {
      insert.run(
        p.id, p.name, p.description, p.frequency, p.duration_minutes,
        p.evidence_source, JSON.stringify(p.target_dimensions), p.implementation_notes
      );
    }
    db.exec('COMMIT');
  }

  return db;
}

function getDb(): DatabaseSync {
  if (!global.__db) global.__db = openDb();
  return global.__db;
}

// ── Company helpers ──────────────────────────────────────────────────────────

export function getCompanyBySlug(slug: string): Company | undefined {
  return getDb().prepare('SELECT * FROM companies WHERE slug = ?').get(slug) as unknown as Company | undefined;
}

export function getCompanyWithValues(slug: string): FullCompany | undefined {
  const db = getDb();
  const company = db.prepare('SELECT * FROM companies WHERE slug = ?').get(slug) as unknown as Company | undefined;
  if (!company) return undefined;

  const rawValues = db
    .prepare('SELECT * FROM company_values WHERE company_id = ? ORDER BY sort_order, id')
    .all(company.id) as unknown as CompanyValue[];

  const values: FullValue[] = rawValues.map((v) => {
    const examples = (
      db
        .prepare('SELECT example FROM value_examples WHERE value_id = ? ORDER BY sort_order, id')
        .all(v.id) as unknown as { example: string }[]
    ).map((e) => e.example);
    return { id: v.id, name: v.name, definition: v.definition, examples };
  });

  return { ...company, values };
}

export function upsertCompany(data: {
  slug: string;
  name: string;
  tone: string;
  do_nots: string;
  values: { name: string; definition: string; examples: string[] }[];
}): Company {
  const db = getDb();

  db.exec('BEGIN');
  try {
    db.prepare(`
      INSERT INTO companies (slug, name, tone, do_nots)
      VALUES (?, ?, ?, ?)
      ON CONFLICT(slug) DO UPDATE SET
        name       = excluded.name,
        tone       = excluded.tone,
        do_nots    = excluded.do_nots,
        updated_at = datetime('now')
    `).run(data.slug, data.name, data.tone, data.do_nots);

    const company = db.prepare('SELECT * FROM companies WHERE slug = ?').get(data.slug) as unknown as Company;

    db.prepare('DELETE FROM company_values WHERE company_id = ?').run(company.id);

    for (let i = 0; i < data.values.length; i++) {
      const v = data.values[i];
      const valueId = rowid(
        db.prepare(
          'INSERT INTO company_values (company_id, name, definition, sort_order) VALUES (?, ?, ?, ?)'
        ).run(company.id, v.name, v.definition, i)
      );

      for (let j = 0; j < v.examples.length; j++) {
        db.prepare(
          'INSERT INTO value_examples (value_id, example, sort_order) VALUES (?, ?, ?)'
        ).run(valueId, v.examples[j], j);
      }
    }

    db.exec('COMMIT');
    return company;
  } catch (e) {
    db.exec('ROLLBACK');
    throw e;
  }
}

// ── Leader helpers ───────────────────────────────────────────────────────────

export function getLeadersByCompany(companyId: number): Leader[] {
  return getDb()
    .prepare('SELECT * FROM leaders WHERE company_id = ? ORDER BY name')
    .all(companyId) as unknown as Leader[];
}

export function createOrGetLeader(companyId: number, name: string): Leader {
  const db = getDb();
  db.prepare('INSERT OR IGNORE INTO leaders (company_id, name) VALUES (?, ?)').run(companyId, name);
  return db.prepare('SELECT * FROM leaders WHERE company_id = ? AND name = ?').get(companyId, name) as unknown as Leader;
}

export function updateLeaderVoiceNotes(leaderId: number, notes: string): void {
  getDb()
    .prepare("UPDATE leaders SET voice_notes = ?, updated_at = datetime('now') WHERE id = ?")
    .run(notes, leaderId);
}

// ── Interaction helpers ──────────────────────────────────────────────────────

export function createInteraction(data: {
  leaderId: number;
  companyId: number;
  momentType: string;
  contextText: string;
  aiDraft: string;
  valueAnchored: string;
}): number {
  return rowid(
    getDb().prepare(`
      INSERT INTO interactions (leader_id, company_id, moment_type, context_text, ai_draft, value_anchored)
      VALUES (?, ?, ?, ?, ?, ?)
    `).run(
      data.leaderId,
      data.companyId,
      data.momentType,
      data.contextText,
      data.aiDraft,
      data.valueAnchored
    )
  );
}

export function getInteraction(id: number) {
  return getDb().prepare('SELECT * FROM interactions WHERE id = ?').get(id);
}

export function updateInteractionFinalText(id: number, finalText: string): void {
  getDb().prepare('UPDATE interactions SET final_text = ? WHERE id = ?').run(finalText, id);
}

// ── Survey import helpers ────────────────────────────────────────────────────

export function createSurveyImport(data: {
  companyId: number;
  importLabel: string;
  periodLabel: string;
  totalRespondents: number;
  teamColumn: string;
}): number {
  return rowid(
    getDb().prepare(`
      INSERT INTO survey_imports (company_id, import_label, period_label, total_respondents, team_column)
      VALUES (?, ?, ?, ?, ?)
    `).run(data.companyId, data.importLabel, data.periodLabel, data.totalRespondents, data.teamColumn)
  );
}

export function getSurveyImportsByCompany(companyId: number): SurveyImport[] {
  return getDb()
    .prepare('SELECT * FROM survey_imports WHERE company_id = ? ORDER BY created_at DESC')
    .all(companyId) as unknown as SurveyImport[];
}

export function getSurveyImport(id: number): SurveyImport | undefined {
  return getDb().prepare('SELECT * FROM survey_imports WHERE id = ?').get(id) as unknown as SurveyImport | undefined;
}

export function insertSurveyResults(results: Omit<SurveyResult, 'id'>[]): void {
  const db = getDb();
  const insert = db.prepare(
    'INSERT INTO survey_results (import_id, company_id, team_name, dimension, avg_score, respondent_count) VALUES (?, ?, ?, ?, ?, ?)'
  );
  db.exec('BEGIN');
  for (const r of results) {
    insert.run(r.import_id, r.company_id, r.team_name, r.dimension, r.avg_score, r.respondent_count);
  }
  db.exec('COMMIT');
}

export function insertSurveyComments(comments: Omit<SurveyComment, 'id'>[]): void {
  if (comments.length === 0) return;
  const db = getDb();
  const insert = db.prepare(
    'INSERT INTO survey_comments (import_id, team_name, question_id, comment_text) VALUES (?, ?, ?, ?)'
  );
  db.exec('BEGIN');
  for (const c of comments) {
    insert.run(c.import_id, c.team_name, c.question_id, c.comment_text);
  }
  db.exec('COMMIT');
}

export function getTeamScores(importId: number, teamName?: string): TeamDimensionScore[] {
  const db = getDb();
  if (teamName) {
    return db.prepare(
      'SELECT team_name, dimension, avg_score, respondent_count FROM survey_results WHERE import_id = ? AND team_name = ?'
    ).all(importId, teamName) as unknown as TeamDimensionScore[];
  }
  return db.prepare(
    'SELECT team_name, dimension, avg_score, respondent_count FROM survey_results WHERE import_id = ?'
  ).all(importId) as unknown as TeamDimensionScore[];
}

export function getCompanyAvgScores(importId: number): TeamDimensionScore[] {
  return getDb().prepare(`
    SELECT 'EMPRESA' as team_name, dimension,
           ROUND(AVG(avg_score), 2) as avg_score,
           SUM(respondent_count) as respondent_count
    FROM survey_results
    WHERE import_id = ?
    GROUP BY dimension
  `).all(importId) as unknown as TeamDimensionScore[];
}

export function getTeamNames(importId: number): string[] {
  const rows = getDb().prepare(
    'SELECT DISTINCT team_name FROM survey_results WHERE import_id = ? ORDER BY team_name'
  ).all(importId) as unknown as { team_name: string }[];
  return rows.map((r) => r.team_name);
}

// ── Diagnosis helpers ────────────────────────────────────────────────────────

export function createDiagnosis(data: {
  importId: number;
  companyId: number;
  leaderId: number;
  teamName: string;
  gapDimension: string;
  rootCauseDimension: string;
  explanation: string;
  causalPath: string[];
  valueConnections: { value_name: string; connection: string }[];
}): number {
  return rowid(
    getDb().prepare(`
      INSERT INTO diagnoses (import_id, company_id, leader_id, team_name, gap_dimension, root_cause_dimension, explanation, causal_path, value_connections)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      data.importId, data.companyId, data.leaderId, data.teamName,
      data.gapDimension, data.rootCauseDimension, data.explanation,
      JSON.stringify(data.causalPath), JSON.stringify(data.valueConnections)
    )
  );
}

export function getDiagnosis(id: number): Diagnosis | undefined {
  return getDb().prepare('SELECT * FROM diagnoses WHERE id = ?').get(id) as unknown as Diagnosis | undefined;
}

export function getLatestDiagnosis(companyId: number, teamName: string): Diagnosis | undefined {
  return getDb().prepare(
    'SELECT * FROM diagnoses WHERE company_id = ? AND team_name = ? ORDER BY created_at DESC LIMIT 1'
  ).get(companyId, teamName) as unknown as Diagnosis | undefined;
}

// ── Practices catalog helpers ────────────────────────────────────────────────

export function getPracticesByIds(ids: number[]) {
  if (ids.length === 0) return [];
  const placeholders = ids.map(() => '?').join(',');
  return getDb()
    .prepare(`SELECT * FROM practices_catalog WHERE id IN (${placeholders})`)
    .all(...ids);
}

export function getAllPractices() {
  return getDb().prepare('SELECT * FROM practices_catalog ORDER BY id').all();
}

// ── Action plan helpers ──────────────────────────────────────────────────────

export function createActionPlan(data: {
  diagnosisId: number;
  companyId: number;
  leaderId: number;
  teamName: string;
  actions: { practiceId: number; rationale: string }[];
}): number {
  const db = getDb();
  db.exec('BEGIN');
  try {
    const planId = rowid(
      db.prepare(`
        INSERT INTO action_plans (diagnosis_id, company_id, leader_id, team_name)
        VALUES (?, ?, ?, ?)
      `).run(data.diagnosisId, data.companyId, data.leaderId, data.teamName)
    );

    const insertAction = db.prepare(
      'INSERT INTO planned_actions (plan_id, practice_id, rationale) VALUES (?, ?, ?)'
    );
    for (const a of data.actions) {
      insertAction.run(planId, a.practiceId, a.rationale);
    }

    db.exec('COMMIT');
    return planId;
  } catch (e) {
    db.exec('ROLLBACK');
    throw e;
  }
}

export function getActionPlan(planId: number): ActionPlan | undefined {
  return getDb().prepare('SELECT * FROM action_plans WHERE id = ?').get(planId) as unknown as ActionPlan | undefined;
}

export function getLatestPlan(companyId: number, teamName: string): ActionPlan | undefined {
  return getDb().prepare(
    'SELECT * FROM action_plans WHERE company_id = ? AND team_name = ? ORDER BY created_at DESC LIMIT 1'
  ).get(companyId, teamName) as unknown as ActionPlan | undefined;
}

export function getPlannedActions(planId: number): PlannedActionFull[] {
  return getDb().prepare(`
    SELECT pa.*, pc.name as practice_name, pc.description as practice_description,
           pc.frequency as practice_frequency, pc.duration_minutes as practice_duration_minutes,
           pc.implementation_notes as practice_implementation_notes
    FROM planned_actions pa
    JOIN practices_catalog pc ON pa.practice_id = pc.id
    WHERE pa.plan_id = ?
    ORDER BY pa.id
  `).all(planId) as unknown as PlannedActionFull[];
}

export function updateActionStatus(actionId: number, status: ActionStatus): void {
  const completed_at = status === 'done' ? new Date().toISOString() : null;
  getDb().prepare(
    'UPDATE planned_actions SET status = ?, completed_at = ? WHERE id = ?'
  ).run(status, completed_at, actionId);
}

// ── Measurement comparison helpers ───────────────────────────────────────────

export function createComparisons(data: {
  companyId: number;
  import1Id: number;
  import2Id: number;
  teamName: string;
  comparisons: { dimension: string; score1: number; score2: number; delta: number }[];
}): void {
  const db = getDb();
  const insert = db.prepare(`
    INSERT INTO measurement_comparisons (company_id, import1_id, import2_id, team_name, dimension, score1, score2, delta)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `);
  db.exec('BEGIN');
  for (const c of data.comparisons) {
    insert.run(data.companyId, data.import1Id, data.import2Id, data.teamName, c.dimension, c.score1, c.score2, c.delta);
  }
  db.exec('COMMIT');
}

export function getComparisons(companyId: number, import1Id: number, import2Id: number, teamName: string): MeasurementComparison[] {
  return getDb().prepare(`
    SELECT * FROM measurement_comparisons
    WHERE company_id = ? AND import1_id = ? AND import2_id = ? AND team_name = ?
    ORDER BY delta ASC
  `).all(companyId, import1Id, import2Id, teamName) as unknown as MeasurementComparison[];
}

// ── In-app survey helpers ────────────────────────────────────────────────────

export function createSurveyTemplate(data: {
  companyId: number;
  title: string;
  questions: { id: string; text: string; scale: string }[];
  token: string;
  expiresAt?: string;
}): number {
  return rowid(
    getDb().prepare(`
      INSERT INTO survey_templates (company_id, title, questions, token, expires_at)
      VALUES (?, ?, ?, ?, ?)
    `).run(data.companyId, data.title, JSON.stringify(data.questions), data.token, data.expiresAt ?? null)
  );
}

export function getSurveyTemplateByToken(token: string): SurveyTemplate | undefined {
  return getDb().prepare('SELECT * FROM survey_templates WHERE token = ?').get(token) as unknown as SurveyTemplate | undefined;
}

export function getSurveyTemplatesByCompany(companyId: number): SurveyTemplate[] {
  return getDb().prepare(
    'SELECT * FROM survey_templates WHERE company_id = ? ORDER BY created_at DESC'
  ).all(companyId) as unknown as SurveyTemplate[];
}

export function createInAppResponse(data: {
  templateId: number;
  respondentToken: string;
  answers: Record<string, number | string>;
}): number {
  return rowid(
    getDb().prepare(`
      INSERT INTO survey_in_app_responses (template_id, respondent_token, answers)
      VALUES (?, ?, ?)
    `).run(data.templateId, data.respondentToken, JSON.stringify(data.answers))
  );
}

export function getInAppResponses(templateId: number): InAppResponse[] {
  return getDb().prepare(
    'SELECT * FROM survey_in_app_responses WHERE template_id = ? ORDER BY created_at'
  ).all(templateId) as unknown as InAppResponse[];
}

export function countInAppResponses(templateId: number): number {
  const row = getDb().prepare(
    'SELECT COUNT(*) as c FROM survey_in_app_responses WHERE template_id = ?'
  ).get(templateId) as unknown as { c: number };
  return row.c;
}
