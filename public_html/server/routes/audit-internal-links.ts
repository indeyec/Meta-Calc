import type { IncomingMessage, ServerResponse } from "node:http";
import { runInternalLinksAudit } from "../audit/run-internal-links-audit";
import { parseSiteUrl } from "../audit/parse-input";
import { loadConfig } from "../config";
import { readJsonBody } from "../http/read-json-body";
import { parseSheetUrl } from "../sheets/parse-sheet-url";

type InternalLinksRequestBody = {
  sheetUrl?: unknown;
  siteUrl?: unknown;
  maxPages?: unknown;
};

function sendJson(res: ServerResponse, status: number, payload: unknown): void {
  res.statusCode = status;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.end(JSON.stringify(payload));
}

function wantsNdjsonStream(req: IncomingMessage): boolean {
  const accept = req.headers.accept ?? "";
  return accept.includes("application/x-ndjson");
}

function writeNdjsonLine(res: ServerResponse, payload: unknown): void {
  res.write(`${JSON.stringify(payload)}\n`);
}

async function runAuditWithStream(
  res: ServerResponse,
  sheetUrl: string,
  siteUrl: string | undefined,
  maxPages: number,
): Promise<void> {
  res.statusCode = 200;
  res.setHeader("Content-Type", "application/x-ndjson; charset=utf-8");
  res.setHeader("Cache-Control", "no-cache");

  try {
    const result = await runInternalLinksAudit({
      sheetUrl,
      siteUrl,
      maxPages,
      onProgress: (progress) => {
        writeNdjsonLine(res, { type: "progress", ...progress });
      },
    });
    writeNdjsonLine(res, { type: "result", result });
    res.end();
  } catch (error: unknown) {
    const message =
      error instanceof Error ? error.message : "Internal links audit failed";
    writeNdjsonLine(res, { type: "error", error: message });
    res.end();
  }
}

export async function handleAuditInternalLinks(
  req: IncomingMessage,
  res: ServerResponse,
): Promise<void> {
  if (req.method !== "POST") {
    sendJson(res, 405, { error: "Method Not Allowed" });
    return;
  }

  let body: InternalLinksRequestBody;
  try {
    body = await readJsonBody<InternalLinksRequestBody>(req);
  } catch {
    sendJson(res, 400, { error: "Invalid JSON body" });
    return;
  }

  if (typeof body.sheetUrl !== "string" || body.sheetUrl.trim() === "") {
    sendJson(res, 400, {
      error: "Field 'sheetUrl' must be a non-empty string",
    });
    return;
  }

  const sheetUrl = body.sheetUrl.trim();
  if (!parseSheetUrl(sheetUrl)) {
    sendJson(res, 400, {
      error: "Field 'sheetUrl' must be a valid Google Sheets URL",
    });
    return;
  }

  const siteUrl = parseSiteUrl(body.siteUrl);
  if (siteUrl === null) {
    sendJson(res, 400, {
      error: "Field 'siteUrl' must be a non-empty string when provided",
    });
    return;
  }

  const config = loadConfig();
  let maxPages = config.crawlMaxPages;

  if (body.maxPages !== undefined) {
    if (
      typeof body.maxPages !== "number" ||
      !Number.isInteger(body.maxPages) ||
      body.maxPages < 1
    ) {
      sendJson(res, 400, { error: "Field 'maxPages' must be a positive integer" });
      return;
    }
    maxPages = Math.min(body.maxPages, config.crawlMaxPages);
  }

  if (wantsNdjsonStream(req)) {
    await runAuditWithStream(res, sheetUrl, siteUrl, maxPages);
    return;
  }

  try {
    const result = await runInternalLinksAudit({
      sheetUrl,
      siteUrl,
      maxPages,
    });
    sendJson(res, 200, result);
  } catch (error: unknown) {
    const message =
      error instanceof Error ? error.message : "Internal links audit failed";
    sendJson(res, 400, { error: message });
  }
}
