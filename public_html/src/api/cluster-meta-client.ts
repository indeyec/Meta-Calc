import type {
  ClusterMetaAuditResult,
  ClusterMetaProgress,
} from "../../shared/cluster-meta/types";
import { API_BASE } from "./config";
import { AuditApiError } from "./audit-client";

export { AuditApiError };

export type ClusterMetaProgressHandler = (progress: ClusterMetaProgress) => void;

export function formatClusterMetaProgressMessage(progress: ClusterMetaProgress): string {
  const parts: string[] = [];

  if (progress.pagesTotal !== undefined && progress.pagesTotal > 0) {
    parts.push(
      `в анализе ${progress.pagesAnalyzed ?? 0} из ${progress.pagesTotal} страниц`,
    );
  }

  if (progress.clustersTotal !== undefined && progress.clustersTotal > 0) {
    parts.push(
      `кластеры соотнесены ${progress.clustersMatched ?? 0} из ${progress.clustersTotal}`,
    );
  }

  if (parts.length > 0) {
    return parts.join(". ");
  }

  return progress.message;
}

type NdjsonProgressLine = ClusterMetaProgress & { type: "progress" };
type NdjsonResultLine = { type: "result"; result: ClusterMetaAuditResult };
type NdjsonErrorLine = { type: "error"; error: string };

type NdjsonLine = NdjsonProgressLine | NdjsonResultLine | NdjsonErrorLine;

async function readNdjsonStream(
  response: Response,
  onProgress: ClusterMetaProgressHandler,
): Promise<ClusterMetaAuditResult> {
  const reader = response.body?.getReader();
  if (!reader) {
    throw new AuditApiError("Пустой ответ сервера");
  }

  const decoder = new TextDecoder();
  let buffer = "";
  let result: ClusterMetaAuditResult | null = null;

  while (true) {
    const { done, value } = await reader.read();
    if (done) {
      break;
    }

    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split("\n");
    buffer = lines.pop() ?? "";

    for (const line of lines) {
      if (line.trim() === "") {
        continue;
      }

      const payload = JSON.parse(line) as NdjsonLine;
      if (payload.type === "progress") {
        onProgress(payload);
      } else if (payload.type === "result") {
        result = payload.result;
      } else if (payload.type === "error") {
        throw new AuditApiError(payload.error);
      }
    }
  }

  if (buffer.trim() !== "") {
    const payload = JSON.parse(buffer) as NdjsonLine;
    if (payload.type === "progress") {
      onProgress(payload);
    } else if (payload.type === "result") {
      result = payload.result;
    } else if (payload.type === "error") {
      throw new AuditApiError(payload.error);
    }
  }

  if (!result) {
    throw new AuditApiError("Сервер не вернул результат аудита");
  }

  return result;
}

export async function runClusterMetaAudit(
  sheetUrl: string,
  siteUrl: string | undefined,
  onProgress: ClusterMetaProgressHandler,
): Promise<ClusterMetaAuditResult> {
  onProgress({ message: "Загрузка таблицы…" });

  const response = await fetch(`${API_BASE}/api/audit/cluster-meta`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/x-ndjson",
    },
    body: JSON.stringify({
      sheetUrl,
      ...(siteUrl ? { siteUrl } : {}),
    }),
  });

  if (!response.ok) {
    const contentType = response.headers.get("content-type") ?? "";
    if (contentType.includes("application/json")) {
      const payload = (await response.json()) as { error?: string };
      throw new AuditApiError(payload.error ?? `Request failed (${response.status})`);
    }
    throw new AuditApiError(`Request failed (${response.status})`);
  }

  const result = await readNdjsonStream(response, onProgress);
  onProgress({ message: "Формирование отчёта…" });
  return result;
}

export function buildClusterMetaReportPath(
  sheetUrl: string,
  siteUrl?: string,
): string {
  const params = new URLSearchParams({ sheet: sheetUrl.trim() });
  const site = siteUrl?.trim();
  if (site) {
    params.set("site", site);
  }
  return `/cluster-meta-report?${params.toString()}`;
}

export const CLUSTER_META_STORAGE_KEY = "cluster-meta-report";

export function saveClusterMetaReport(result: ClusterMetaAuditResult): void {
  sessionStorage.setItem(CLUSTER_META_STORAGE_KEY, JSON.stringify(result));
}

export function loadClusterMetaReport(): ClusterMetaAuditResult | null {
  const raw = sessionStorage.getItem(CLUSTER_META_STORAGE_KEY);
  if (!raw) {
    return null;
  }

  try {
    return JSON.parse(raw) as ClusterMetaAuditResult;
  } catch {
    return null;
  }
}
