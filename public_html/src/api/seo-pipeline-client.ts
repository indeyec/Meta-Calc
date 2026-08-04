import type {
  SeoPipelineInput,
  SeoPipelineResult,
} from "../../shared/seo-pipeline/types";
import { API_BASE } from "./config";
import { AuditApiError } from "./audit-client";

export { AuditApiError };

export type SeoPipelineProgressHandler = (message: string) => void;

async function postJson<T>(path: string, body: unknown): Promise<T> {
  const response = await fetch(`${API_BASE}${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });

  const contentType = response.headers.get("content-type") ?? "";
  if (contentType.includes("application/json")) {
    const payload = (await response.json()) as { error?: string } & T;
    if (!response.ok) {
      throw new AuditApiError(payload.error ?? `Request failed (${response.status})`);
    }
    return payload;
  }

  if (!response.ok) {
    throw new AuditApiError(`Request failed (${response.status})`);
  }

  return (await response.json()) as T;
}

export async function runSeoPipeline(
  input: SeoPipelineInput,
  onProgress: SeoPipelineProgressHandler,
): Promise<SeoPipelineResult> {
  onProgress("Аудит meta по кластерам…");
  const result = await postJson<SeoPipelineResult>("/api/audit/seo-pipeline", input);
  onProgress("Gap-аудит по кластерам…");
  onProgress("Формирование контент-брифов…");
  onProgress("Готово");
  return result;
}

export const SEO_PIPELINE_STORAGE_KEY = "seo-pipeline-result";

export function saveSeoPipelineResult(result: SeoPipelineResult): void {
  sessionStorage.setItem(SEO_PIPELINE_STORAGE_KEY, JSON.stringify(result));
}

export function loadSeoPipelineResult(): SeoPipelineResult | null {
  const raw = sessionStorage.getItem(SEO_PIPELINE_STORAGE_KEY);
  if (!raw) {
    return null;
  }

  try {
    return JSON.parse(raw) as SeoPipelineResult;
  } catch {
    return null;
  }
}

function buildContentBriefExportBody(result: SeoPipelineResult): unknown {
  return {
    siteUrl: result.siteUrl,
    checkedAt: result.checkedAt,
    contentBriefs: result.contentBriefs,
  };
}

async function downloadBinary(
  path: string,
  body: unknown,
  expectedType: string,
): Promise<Blob> {
  const response = await fetch(`${API_BASE}${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });

  if (!response.ok) {
    const contentType = response.headers.get("content-type") ?? "";
    if (contentType.includes("application/json")) {
      const payload = (await response.json()) as { error?: string };
      throw new AuditApiError(payload.error ?? `Request failed (${response.status})`);
    }
    throw new AuditApiError(`Request failed (${response.status})`);
  }

  const contentType = response.headers.get("content-type") ?? "";
  if (!contentType.includes(expectedType)) {
    throw new AuditApiError(`Unexpected response type (${contentType})`);
  }

  return response.blob();
}

export async function downloadContentBriefReport(
  result: SeoPipelineResult,
): Promise<Blob> {
  return downloadBinary(
    "/api/audit/content-brief-report",
    buildContentBriefExportBody(result),
    "application/pdf",
  );
}

export async function downloadContentBriefXlsx(
  result: SeoPipelineResult,
): Promise<Blob> {
  return downloadBinary(
    "/api/audit/content-brief-xlsx",
    buildContentBriefExportBody(result),
    "spreadsheetml",
  );
}
