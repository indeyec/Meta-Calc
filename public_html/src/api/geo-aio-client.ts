import { API_BASE } from "./config";
import type { GeoAioAuditResult } from "../../shared/geo-aio-checklist/types";
import {
  generateAiDataJsonTemplate,
  generateLlmsFullTxtTemplate,
  generateLlmsTxtTemplate,
} from "../../shared/geo-aio-checklist/ai-file-templates";

export {
  generateAiDataJsonTemplate,
  generateLlmsFullTxtTemplate,
  generateLlmsTxtTemplate,
};

export class GeoAioApiError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "GeoAioApiError";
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
      throw new GeoAioApiError(
        payload.error ?? `Request failed (${response.status})`,
      );
    }
    throw new GeoAioApiError(`Request failed (${response.status})`);
  }

  return response.json() as Promise<T>;
}

function normalizeGeoAioAuditResult(result: GeoAioAuditResult): GeoAioAuditResult {
  return {
    ...result,
    pageUrls: result.pageUrls ?? [],
    markdownMirrors: result.markdownMirrors ?? [],
  };
}

export async function runGeoAioAudit(siteUrl: string): Promise<GeoAioAuditResult> {
  const result = await postJson<GeoAioAuditResult>("/api/audit/geo-aio", { siteUrl });
  return normalizeGeoAioAuditResult(result);
}

export async function downloadGeoAioReport(
  result: GeoAioAuditResult,
): Promise<Blob> {
  const response = await fetch(`${API_BASE}/api/audit/geo-aio-report`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(result),
  });

  if (!response.ok) {
    const contentType = response.headers.get("content-type") ?? "";
    if (contentType.includes("application/json")) {
      const payload = (await response.json()) as { error?: string };
      throw new GeoAioApiError(
        payload.error ?? `Request failed (${response.status})`,
      );
    }
    throw new GeoAioApiError(`Request failed (${response.status})`);
  }

  return response.blob();
}

export type { GeoAioAuditResult };
