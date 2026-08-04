import { PositonApiError } from "../api/errors.js";
import type { PositonClient } from "../api/positon-client.js";
import type { ProjectListEntry } from "../api/types.js";

export interface StartCheckResult {
  projectId: number;
  status: "started" | "already_running" | "insufficient_balance" | "error";
  message: string;
}

export async function startProjectChecks(
  client: PositonClient,
  projectIds: number[],
): Promise<StartCheckResult[]> {
  if (projectIds.length === 0) {
    return [];
  }

  const projects = await client.getProjectsList();
  const byId = new Map(projects.map((p) => [p.ProjectID, p]));

  const balance = await client.getBalance();
  const results: StartCheckResult[] = [];

  for (const projectId of projectIds) {
    const project = byId.get(projectId);
    if (!project) {
      results.push({
        projectId,
        status: "error",
        message: "Project not found",
      });
      continue;
    }

    const balanceCheck = checkBalanceForProject(balance.Units, project);
    if (!balanceCheck.ok) {
      results.push({
        projectId,
        status: "insufficient_balance",
        message: balanceCheck.message,
      });
      continue;
    }

    try {
      const response = await client.startProject({ ProjectIDs: [projectId] });
      const entry = response[0];
      if (entry?.Result === "success") {
        results.push({
          projectId,
          status: "started",
          message: entry.Description || "started",
        });
        continue;
      }
      if (entry?.ErrorCode === 1003) {
        results.push({
          projectId,
          status: "already_running",
          message: entry.Description || "already running",
        });
        continue;
      }
      if (entry?.ErrorCode === 1004) {
        results.push({
          projectId,
          status: "insufficient_balance",
          message: entry.Description || "insufficient balance",
        });
        continue;
      }
      results.push({
        projectId,
        status: "error",
        message: entry?.Description || "unknown error",
      });
    } catch (err) {
      if (err instanceof PositonApiError && err.code === 1003) {
        results.push({
          projectId,
          status: "already_running",
          message: err.message,
        });
        continue;
      }
      if (err instanceof PositonApiError && err.code === 1004) {
        results.push({
          projectId,
          status: "insufficient_balance",
          message: err.message,
        });
        continue;
      }
      results.push({
        projectId,
        status: "error",
        message: err instanceof Error ? err.message : String(err),
      });
    }
  }

  return results;
}

function checkBalanceForProject(
  units: number,
  project: ProjectListEntry,
): { ok: true } | { ok: false; message: string } {
  if (units < project.RequestsAll) {
    return {
      ok: false,
      message: `Balance ${units} < RequestsAll ${project.RequestsAll}`,
    };
  }
  return { ok: true };
}

export async function waitForChecksComplete(
  client: PositonClient,
  projectIds: number[],
  options: {
    pollIntervalMs?: number;
    timeoutMs?: number;
  } = {},
): Promise<boolean> {
  const pollIntervalMs = options.pollIntervalMs ?? 60_000;
  const timeoutMs = options.timeoutMs ?? 3_600_000;
  const started = Date.now();

  while (Date.now() - started < timeoutMs) {
    const projects = await client.getProjectsList();
    const pending = projectIds.some((id) => {
      const p = projects.find((item) => item.ProjectID === id);
      return p?.CheckNow === 1;
    });
    if (!pending) {
      return true;
    }
    await sleep(pollIntervalMs);
  }
  return false;
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
