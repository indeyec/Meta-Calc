import cron from "node-cron";
import { isRetryablePositonError, PositonApiError } from "../api/errors.js";
import type { PositonClient } from "../api/positon-client.js";
import {
  evaluateDiffs,
  filterUndeliveredAlerts,
} from "../alerts/rules-engine.js";
import type { AppConfig } from "../config/types.js";
import { fetchTop20Report } from "../extract/top20-report.js";
import { sendAlertEmail } from "../notify/email.js";
import { diffTop20Reports } from "../storage/diff.js";
import { openSnapshotStore } from "../storage/snapshot-store.js";
import { syncProjectInventory } from "../sync/inventory.js";
import { waitForChecksComplete } from "../sync/check-runner.js";

export interface SchedulerHandle {
  stop: () => void;
}

async function withRetry<T>(
  fn: () => Promise<T>,
  maxAttempts = 3,
): Promise<T> {
  let lastError: unknown;
  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    try {
      return await fn();
    } catch (err) {
      lastError = err;
      if (
        err instanceof PositonApiError &&
        isRetryablePositonError(err.code) &&
        attempt < maxAttempts
      ) {
        await new Promise((r) => setTimeout(r, attempt * 2000));
        continue;
      }
      throw err;
    }
  }
  throw lastError;
}

export async function runSchedulerCycle(
  client: PositonClient,
  config: AppConfig,
): Promise<void> {
  const store = openSnapshotStore(config.storage.snapshotDbPath);

  try {
    const inventory = await withRetry(() =>
      syncProjectInventory(client, config),
    );

    const projectIds =
      config.projectIds.length > 0
        ? config.projectIds
        : inventory.projects.map((p) => p.projectId);

    const checking = inventory.projects.filter(
      (p) => projectIds.includes(p.projectId) && p.checkNow,
    );
    if (checking.length > 0) {
      console.log(
        `[scheduler] Waiting for ${checking.length} project(s) to finish checks`,
      );
      await waitForChecksComplete(
        client,
        checking.map((p) => p.projectId),
        { pollIntervalMs: 30_000, timeoutMs: 3_600_000 },
      );
    }

    const allEvents = [];
    for (const projectId of projectIds) {
      const report = await withRetry(() => fetchTop20Report(client, projectId));
      const projectKey = String(report.projectId ?? report.projectName);
      const previous = store.getPreviousSnapshot({
        reportType: "top20",
        projectKey,
        reportDate: report.reportDate,
        source: "api",
      }) as import("../extract/types.js").Top20Report | null;

      const diffs = diffTop20Reports(previous, report);
      const events = evaluateDiffs(diffs, config.alerts);
      const undelivered = filterUndeliveredAlerts(events, (key) =>
        store.wasAlertSentRecently(key, config.scheduler.alertDedupHours),
      );

      store.saveTop20(report);
      allEvents.push(...undelivered);
    }

    if (allEvents.length > 0) {
      const result = await sendAlertEmail(config, allEvents);
      if (result.sent) {
        for (const event of allEvents) {
          store.markAlertSent(event.id);
        }
      }
    }
  } finally {
    store.close();
  }
}

export function startScheduler(
  client: PositonClient,
  config: AppConfig,
): SchedulerHandle {
  const task = cron.schedule(config.scheduler.pollCron, () => {
    runSchedulerCycle(client, config).catch((err) => {
      console.error("[scheduler] cycle failed:", err);
    });
  });

  return {
    stop: () => task.stop(),
  };
}
