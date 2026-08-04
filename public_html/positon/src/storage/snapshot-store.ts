import Database from "better-sqlite3";
import { mkdirSync } from "node:fs";
import { dirname } from "node:path";
import type { LandingReport, ReportType, Top20Report } from "../extract/types.js";

export interface SnapshotRecord {
  id: number;
  reportType: ReportType;
  projectKey: string;
  reportDate: string;
  source: "api" | "html";
  payload: string;
  createdAt: string;
}

export interface SnapshotKey {
  reportType: ReportType;
  projectKey: string;
  reportDate: string;
  source: "api" | "html";
}

function ensureDir(dbPath: string): void {
  mkdirSync(dirname(dbPath), { recursive: true });
}

export class SnapshotStore {
  private readonly db: Database.Database;

  constructor(dbPath: string) {
    ensureDir(dbPath);
    this.db = new Database(dbPath);
    this.db.pragma("journal_mode = WAL");
    this.initSchema();
  }

  private initSchema(): void {
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS snapshots (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        report_type TEXT NOT NULL,
        project_key TEXT NOT NULL,
        report_date TEXT NOT NULL,
        source TEXT NOT NULL,
        payload TEXT NOT NULL,
        created_at TEXT NOT NULL DEFAULT (datetime('now')),
        UNIQUE(report_type, project_key, report_date, source)
      );
      CREATE INDEX IF NOT EXISTS idx_snapshots_lookup
        ON snapshots(report_type, project_key, report_date);
      CREATE TABLE IF NOT EXISTS alert_dedup (
        dedup_key TEXT PRIMARY KEY,
        sent_at TEXT NOT NULL
      );
    `);
  }

  saveTop20(report: Top20Report): void {
    const projectKey = String(report.projectId ?? report.projectName);
    this.savePayload({
      reportType: "top20",
      projectKey,
      reportDate: report.reportDate,
      source: "api",
      payload: JSON.stringify(report),
    });
  }

  saveLanding(report: LandingReport): void {
    this.savePayload({
      reportType: "landing",
      projectKey: report.projectName,
      reportDate: report.reportDate,
      source: "html",
      payload: JSON.stringify(report),
    });
  }

  private savePayload(input: {
    reportType: ReportType;
    projectKey: string;
    reportDate: string;
    source: "api" | "html";
    payload: string;
  }): void {
    this.db
      .prepare(
        `INSERT INTO snapshots (report_type, project_key, report_date, source, payload)
         VALUES (@reportType, @projectKey, @reportDate, @source, @payload)
         ON CONFLICT(report_type, project_key, report_date, source)
         DO UPDATE SET payload = excluded.payload, created_at = datetime('now')`,
      )
      .run(input);
  }

  getPreviousSnapshot(key: SnapshotKey): Top20Report | LandingReport | null {
    const row = this.db
      .prepare(
        `SELECT payload FROM snapshots
         WHERE report_type = @reportType AND project_key = @projectKey AND source = @source
           AND report_date < @reportDate
         ORDER BY report_date DESC
         LIMIT 1`,
      )
      .get(key) as { payload: string } | undefined;

    if (!row) {
      return null;
    }
    return JSON.parse(row.payload) as Top20Report | LandingReport;
  }

  getLatestSnapshot(key: Omit<SnapshotKey, "reportDate">): Top20Report | LandingReport | null {
    const row = this.db
      .prepare(
        `SELECT payload FROM snapshots
         WHERE report_type = @reportType AND project_key = @projectKey AND source = @source
         ORDER BY report_date DESC
         LIMIT 1`,
      )
      .get(key) as { payload: string } | undefined;

    if (!row) {
      return null;
    }
    return JSON.parse(row.payload) as Top20Report | LandingReport;
  }

  wasAlertSentRecently(dedupKey: string, withinHours: number): boolean {
    const row = this.db
      .prepare(`SELECT sent_at FROM alert_dedup WHERE dedup_key = ?`)
      .get(dedupKey) as { sent_at: string } | undefined;
    if (!row) {
      return false;
    }
    const sentAt = new Date(row.sent_at).getTime();
    const cutoff = Date.now() - withinHours * 60 * 60 * 1000;
    return sentAt >= cutoff;
  }

  markAlertSent(dedupKey: string): void {
    this.db
      .prepare(
        `INSERT INTO alert_dedup (dedup_key, sent_at) VALUES (?, datetime('now'))
         ON CONFLICT(dedup_key) DO UPDATE SET sent_at = datetime('now')`,
      )
      .run(dedupKey);
  }

  close(): void {
    this.db.close();
  }
}

export function openSnapshotStore(dbPath: string): SnapshotStore {
  return new SnapshotStore(dbPath);
}
