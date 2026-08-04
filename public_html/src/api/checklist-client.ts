import { API_BASE } from "./config";
import type { ChecklistAuditResult } from "../../shared/checklist/types";

export class ChecklistApiError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ChecklistApiError";
  }
}

async function postJson<T>(path: string, body: unknown): Promise<T> {
  const response = await fetch(`${API_BASE}${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });

  if (!response.ok) {
    const contentType = response.headers.get("content-type") ?? "";
    if (contentType.includes("application/json")) {
      const payload = (await response.json()) as { error?: string };
      throw new ChecklistApiError(
        payload.error ?? `Request failed (${response.status})`,
      );
    }
    throw new ChecklistApiError(`Request failed (${response.status})`);
  }

  return response.json() as Promise<T>;
}

export async function runChecklistAudit(
  siteUrl: string,
): Promise<ChecklistAuditResult> {
  return postJson<ChecklistAuditResult>("/api/audit/checklist", { siteUrl });
}

export async function downloadChecklistReport(
  result: ChecklistAuditResult,
): Promise<Blob> {
  const response = await fetch(`${API_BASE}/api/audit/checklist-report`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(result),
  });

  if (!response.ok) {
    const contentType = response.headers.get("content-type") ?? "";
    if (contentType.includes("application/json")) {
      const payload = (await response.json()) as { error?: string };
      throw new ChecklistApiError(
        payload.error ?? `Request failed (${response.status})`,
      );
    }
    throw new ChecklistApiError(`Request failed (${response.status})`);
  }

  return response.blob();
}

export type { ChecklistAuditResult };
