#!/usr/bin/env node
import { Command } from "commander";
import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import dotenv from "dotenv";
import { PositonClient } from "../api/positon-client.js";
import {
  evaluateDiffs,
  filterUndeliveredAlerts,
} from "../alerts/rules-engine.js";
import { loadConfig } from "../config/load-config.js";
import { buildLandingReportFromHtml } from "../extract/landing-report.js";
import { fetchTop20Report } from "../extract/top20-report.js";
import { parseLandingHtml } from "../import/html-landing-parser.js";
import { sendAlertEmail } from "../notify/email.js";
import { startScheduler } from "../scheduler/run-cycle.js";
import {
  diffLandingReports,
  diffTop20Reports,
} from "../storage/diff.js";
import { openSnapshotStore } from "../storage/snapshot-store.js";
import { startProjectChecks } from "../sync/check-runner.js";
import { addPhrasesToProject, createProjectWithSearchers } from "../sync/provisioning.js";
import { syncProjectInventory } from "../sync/inventory.js";

dotenv.config();

function createClient(): PositonClient {
  const config = loadConfig();
  return new PositonClient({
    login: config.positon.login,
    apiKey: config.positon.apiKey,
    baseUrl: config.positon.baseUrl,
  });
}

function outputJson(data: unknown): void {
  process.stdout.write(`${JSON.stringify(data, null, 2)}\n`);
}

function resolveProjectIds(
  config: ReturnType<typeof loadConfig>,
  cliIds?: number[],
): number[] {
  if (cliIds && cliIds.length > 0) {
    return cliIds;
  }
  return config.projectIds;
}

const program = new Command();

program
  .name("positon")
  .description("Positon.ru automation CLI")
  .version("0.1.0");

program
  .command("sync")
  .description("Sync project inventory (GetProjectsList + GetDirectoryList)")
  .option("-o, --output <file>", "Write JSON to file")
  .action(async (opts: { output?: string }) => {
    const config = loadConfig();
    const client = createClient();
    const inventory = await syncProjectInventory(client, config);
    const json = JSON.stringify(inventory, null, 2);
    if (opts.output) {
      writeFileSync(resolve(opts.output), json, "utf8");
    } else {
      process.stdout.write(`${json}\n`);
    }
  });

program
  .command("extract-top20")
  .description("Extract TOP20 report via GetProjectParams")
  .requiredOption("-p, --project-id <id>", "Project ID", (v) => Number.parseInt(v, 10))
  .option("-d, --date <date>", "DateCheck (DD.MM.YYYY)")
  .option("--save", "Save snapshot to SQLite")
  .action(async (opts: { projectId: number; date?: string; save?: boolean }) => {
    const config = loadConfig();
    const client = createClient();
    const report = await fetchTop20Report(client, opts.projectId, opts.date);
    if (opts.save) {
      const store = openSnapshotStore(config.storage.snapshotDbPath);
      store.saveTop20(report);
      store.close();
    }
    outputJson(report);
  });

program
  .command("import-landing-html")
  .description("Parse landing HTML export (report type #4)")
  .requiredOption("-f, --file <path>", "Path to HTML file")
  .action(async (opts: { file: string }) => {
    const html = readFileSync(resolve(opts.file), "utf8");
    const parsed = parseLandingHtml(html);
    outputJson(parsed);
  });

program
  .command("landing-report")
  .description("Build landing report grouped by URL")
  .requiredOption("-f, --file <path>", "Path to HTML file")
  .option("--save", "Save snapshot to SQLite")
  .action(async (opts: { file: string; save?: boolean }) => {
    const config = loadConfig();
    const html = readFileSync(resolve(opts.file), "utf8");
    const report = buildLandingReportFromHtml(html);
    if (opts.save) {
      const store = openSnapshotStore(config.storage.snapshotDbPath);
      store.saveLanding(report);
      store.close();
    }
    outputJson(report);
  });

program
  .command("alert-run")
  .description("Compute diffs and send alert emails")
  .option("-p, --project-id <id>", "Project ID (top20 only)", (v) => Number.parseInt(v, 10))
  .option("-f, --file <path>", "Landing HTML file for landing diff")
  .option("--dry-run", "Print alerts without sending email")
  .action(async (opts: {
    projectId?: number;
    file?: string;
    dryRun?: boolean;
  }) => {
    const config = loadConfig();
    const client = createClient();
    const store = openSnapshotStore(config.storage.snapshotDbPath);
    const allEvents = [];

    try {
      if (opts.projectId) {
        const report = await fetchTop20Report(client, opts.projectId);
        const projectKey = String(report.projectId ?? report.projectName);
        const previous = store.getPreviousSnapshot({
          reportType: "top20",
          projectKey,
          reportDate: report.reportDate,
          source: "api",
        }) as import("../extract/types.js").Top20Report | null;
        const diffs = diffTop20Reports(previous, report);
        allEvents.push(...evaluateDiffs(diffs, config.alerts));
        store.saveTop20(report);
      }

      if (opts.file) {
        const html = readFileSync(resolve(opts.file), "utf8");
        const report = buildLandingReportFromHtml(html);
        const previous = store.getPreviousSnapshot({
          reportType: "landing",
          projectKey: report.projectName,
          reportDate: report.reportDate,
          source: "html",
        }) as import("../extract/types.js").LandingReport | null;
        const diffs = diffLandingReports(previous, report);
        allEvents.push(...evaluateDiffs(diffs, config.alerts));
        store.saveLanding(report);
      }

      const undelivered = filterUndeliveredAlerts(allEvents, (key) =>
        store.wasAlertSentRecently(key, config.scheduler.alertDedupHours),
      );

      if (opts.dryRun) {
        outputJson(undelivered);
        return;
      }

      const result = await sendAlertEmail(config, undelivered);
      if (result.sent) {
        for (const event of undelivered) {
          store.markAlertSent(event.id);
        }
      }
      outputJson({ events: undelivered.length, email: result });
    } finally {
      store.close();
    }
  });

program
  .command("start-check")
  .description("Start position checks (StartProject)")
  .option("-p, --project-id <ids...>", "Project ID(s)", (v) => Number.parseInt(v, 10))
  .action(async (opts: { projectId?: number[] }) => {
    const config = loadConfig();
    const client = createClient();
    const ids = resolveProjectIds(config, opts.projectId);
    const results = await startProjectChecks(client, ids);
    outputJson(results);
    const hasError = results.some((r) => r.status === "error");
    process.exitCode = hasError ? 1 : 0;
  });

program
  .command("create-project")
  .description("Create project with SearchRegion validation")
  .requiredOption("--name <name>", "Project name")
  .requiredOption("--group <group>", "Group name")
  .requiredOption("--domain <domain>", "Domain")
  .requiredOption("--searcher <searcher...>", "Searcher (e.g. 'Yandex.ru - Москва')")
  .requiredOption("--phrase <phrase...>", "Initial phrases")
  .action(async (opts: {
    name: string;
    group: string;
    domain: string;
    searcher: string[];
    phrase: string[];
  }) => {
    const client = createClient();
    const projectId = await createProjectWithSearchers(client, {
      ProjectName: opts.name,
      ProjectCheckMode: 0,
      ProjectCheckDay: "",
      ProjectCheckHour: 9,
      GroupName: opts.group,
      Domains: [opts.domain],
      Searchers: opts.searcher,
      Phrases: opts.phrase,
    });
    outputJson({ projectId });
  });

program
  .command("phrases-add")
  .description("Add phrases to existing project")
  .requiredOption("-p, --project-id <id>", "Project ID", (v) => Number.parseInt(v, 10))
  .requiredOption("--phrase <phrase...>", "Phrases to add")
  .action(async (opts: { projectId: number; phrase: string[] }) => {
    const client = createClient();
    await addPhrasesToProject(client, {
      ProjectID: opts.projectId,
      Phrases: opts.phrase,
    });
    outputJson({ ok: true });
  });

program
  .command("serve")
  .description("Start web UI and API server")
  .action(async () => {
    await import("../web/main.js");
  });

program
  .command("scheduler")
  .description("Run cron scheduler loop")
  .action(async () => {
    const config = loadConfig();
    const client = createClient();
    const handle = startScheduler(client, config);
    console.log(`Scheduler started: ${config.scheduler.pollCron}`);
    process.on("SIGINT", () => {
      handle.stop();
      process.exit(0);
    });
  });

program.parseAsync(process.argv).catch((err) => {
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
});
