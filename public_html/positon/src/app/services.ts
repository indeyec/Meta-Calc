import {
  evaluateDiffs,
  filterUndeliveredAlerts,
} from "../alerts/rules-engine.js";
import type { AlertEvent } from "../alerts/rules-engine.js";
import type { AppContext } from "./context.js";
import { buildLandingReportFromHtml } from "../extract/landing-report.js";
import type { LandingReport, Top20Report } from "../extract/types.js";
import {
  buildTop20CsvFilename,
  buildTop20CsvFromProjectParams,
  type Top20CsvSearcher,
} from "../extract/top20-csv-export.js";
import { fetchTop20Report } from "../extract/top20-report.js";
import {
  computeTop20Rates,
  type Top20Rates,
} from "../extract/top20-rates.js";
import { parseLandingHtml } from "../import/html-landing-parser.js";
import { sendAlertEmail } from "../notify/email.js";
import {
  diffLandingReports,
  diffTop20Reports,
} from "../storage/diff.js";
import { openSnapshotStore } from "../storage/snapshot-store.js";
import { startProjectChecks } from "../sync/check-runner.js";
import { syncProjectInventory } from "../sync/inventory.js";

export async function getInventory(ctx: AppContext) {
  return syncProjectInventory(ctx.client, ctx.config);
}

export async function getTop20CsvExport(
  ctx: AppContext,
  projectId: number,
  searcherType: Top20CsvSearcher,
  options: { date?: string } = {},
): Promise<{ csv: string; filename: string }> {
  const data = await ctx.client.getProjectParams({
    ProjectID: projectId,
    ShowProject: 1,
    ShowGroups: 1,
    ShowPhrases: 1,
    ShowLastCheck: 1,
    ShowPreviousCheck: 0,
    ...(options.date ? { DateCheck: options.date } : {}),
  });

  const csv = buildTop20CsvFromProjectParams(data, searcherType);
  if (!csv.trim()) {
    throw new Error(
      searcherType === "yandex"
        ? "Нет фраз в ТОП20 для Яндекс"
        : "Нет фраз в ТОП20 для Google",
    );
  }

  return {
    csv,
    filename: buildTop20CsvFilename(
      data.Name,
      searcherType,
      data.DateLastCheck,
    ),
  };
}

export async function getTop20Report(
  ctx: AppContext,
  projectId: number,
  options: { date?: string; save?: boolean } = {},
): Promise<Top20Report> {
  const report = await fetchTop20Report(ctx.client, projectId, options.date);
  if (options.save) {
    const store = openSnapshotStore(ctx.config.storage.snapshotDbPath);
    try {
      store.saveTop20(report);
    } finally {
      store.close();
    }
  }
  return report;
}

export function parseLandingHtmlContent(html: string) {
  return parseLandingHtml(html);
}

export function buildLandingReportContent(
  ctx: AppContext,
  html: string,
  options: { save?: boolean } = {},
): LandingReport {
  const report = buildLandingReportFromHtml(html);
  if (options.save) {
    const store = openSnapshotStore(ctx.config.storage.snapshotDbPath);
    try {
      store.saveLanding(report);
    } finally {
      store.close();
    }
  }
  return report;
}

export async function runAlerts(
  ctx: AppContext,
  options: {
    projectId?: number;
    html?: string;
    dryRun?: boolean;
  },
): Promise<{ events: AlertEvent[]; email?: Awaited<ReturnType<typeof sendAlertEmail>> }> {
  const store = openSnapshotStore(ctx.config.storage.snapshotDbPath);
  const allEvents: AlertEvent[] = [];

  try {
    if (options.projectId) {
      const report = await fetchTop20Report(ctx.client, options.projectId);
      const projectKey = String(report.projectId ?? report.projectName);
      const previous = store.getPreviousSnapshot({
        reportType: "top20",
        projectKey,
        reportDate: report.reportDate,
        source: "api",
      }) as Top20Report | null;
      allEvents.push(
        ...evaluateDiffs(diffTop20Reports(previous, report), ctx.config.alerts),
      );
      store.saveTop20(report);
    }

    if (options.html) {
      const report = buildLandingReportFromHtml(options.html);
      const previous = store.getPreviousSnapshot({
        reportType: "landing",
        projectKey: report.projectName,
        reportDate: report.reportDate,
        source: "html",
      }) as LandingReport | null;
      allEvents.push(
        ...evaluateDiffs(diffLandingReports(previous, report), ctx.config.alerts),
      );
      store.saveLanding(report);
    }

    const undelivered = filterUndeliveredAlerts(allEvents, (key) =>
      store.wasAlertSentRecently(key, ctx.config.scheduler.alertDedupHours),
    );

    if (options.dryRun) {
      return { events: undelivered };
    }

    const email = await sendAlertEmail(ctx.config, undelivered);
    if (email.sent) {
      for (const event of undelivered) {
        store.markAlertSent(event.id);
      }
    }
    return { events: undelivered, email };
  } finally {
    store.close();
  }
}

export async function startChecks(ctx: AppContext, projectIds: number[]) {
  const ids =
    projectIds.length > 0 ? projectIds : ctx.config.projectIds;
  return startProjectChecks(ctx.client, ids);
}

async function fetchProjectTop20Rates(
  ctx: AppContext,
  projectId: number,
): Promise<Top20Rates> {
  const data = await ctx.client.getProjectParams({
    ProjectID: projectId,
    ShowProject: 0,
    ShowGroups: 1,
    ShowPhrases: 1,
    ShowLastCheck: 1,
    ShowPreviousCheck: 0,
  });
  return computeTop20Rates(data);
}

export async function getTop20Rates(
  ctx: AppContext,
  projectId: number,
): Promise<Top20Rates> {
  return fetchProjectTop20Rates(ctx, projectId);
}

export async function getTop20RatesBatch(
  ctx: AppContext,
  projectIds: number[],
  concurrency = 5,
): Promise<Record<number, Top20Rates>> {
  const result: Record<number, Top20Rates> = {};
  const ids = [...projectIds];
  let index = 0;

  async function worker(): Promise<void> {
    while (index < ids.length) {
      const current = ids[index];
      index += 1;
      if (current === undefined) {
        return;
      }
      try {
        result[current] = await fetchProjectTop20Rates(ctx, current);
      } catch {
        // omit failed projects from result
      }
    }
  }

  const workers = Math.min(concurrency, ids.length);
  await Promise.all(Array.from({ length: workers }, () => worker()));
  return result;
}
