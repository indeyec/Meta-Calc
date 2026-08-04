import type {
  InternalLinksAuditResult,
  InternalLinksProgress,
} from "../../shared/internal-links/types";
import { API_BASE } from "./config";
import { AuditApiError } from "./audit-client";

export { AuditApiError };

export type InternalLinksProgressHandler = (progress: InternalLinksProgress) => void;

export function formatInternalLinksProgressMessage(
  progress: InternalLinksProgress,
): string {
  if (progress.pagesTotal !== undefined && progress.pagesTotal > 0) {
    return `${progress.message} (${progress.pagesAnalyzed ?? 0} из ${progress.pagesTotal})`;
  }

  return progress.message;
}

type NdjsonProgressLine = InternalLinksProgress & { type: "progress" };
type NdjsonResultLine = { type: "result"; result: InternalLinksAuditResult };
type NdjsonErrorLine = { type: "error"; error: string };

type NdjsonLine = NdjsonProgressLine | NdjsonResultLine | NdjsonErrorLine;

async function readNdjsonStream(
  response: Response,
  onProgress: InternalLinksProgressHandler,
): Promise<InternalLinksAuditResult> {
  const reader = response.body?.getReader();
  if (!reader) {
    throw new AuditApiError("Пустой ответ сервера");
  }

  const decoder = new TextDecoder();
  let buffer = "";
  let result: InternalLinksAuditResult | null = null;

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

export async function runInternalLinksAudit(
  sheetUrl: string,
  siteUrl: string | undefined,
  onProgress: InternalLinksProgressHandler,
): Promise<InternalLinksAuditResult> {
  onProgress({ message: "Загрузка таблицы…" });

  const response = await fetch(`${API_BASE}/api/audit/internal-links`, {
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

export async function downloadInternalLinksReport(
  result: InternalLinksAuditResult,
): Promise<void> {
  const response = await fetch(`${API_BASE}/api/audit/internal-links-report`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(result),
  });

  if (!response.ok) {
    const contentType = response.headers.get("content-type") ?? "";
    if (contentType.includes("application/json")) {
      const payload = (await response.json()) as { error?: string };
      throw new AuditApiError(payload.error ?? `Request failed (${response.status})`);
    }
    throw new AuditApiError(`Request failed (${response.status})`);
  }

  const blob = await response.blob();
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = "internal-links-report.pdf";
  link.click();
  URL.revokeObjectURL(link.href);
}
