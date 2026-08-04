import type { IncomingMessage, ServerResponse } from "node:http";
import { parseSiteUrl } from "../audit/parse-input";
import { runChecklistAudit } from "../audit/checklist/run-checklist";
import { readJsonBody } from "../http/read-json-body";

type ChecklistRequestBody = {
  siteUrl?: unknown;
};

function sendJson(res: ServerResponse, status: number, payload: unknown): void {
  res.statusCode = status;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.end(JSON.stringify(payload));
}

export async function handleAuditChecklist(
  req: IncomingMessage,
  res: ServerResponse,
): Promise<void> {
  if (req.method !== "POST") {
    sendJson(res, 405, { error: "Method Not Allowed" });
    return;
  }

  let body: ChecklistRequestBody;
  try {
    body = await readJsonBody<ChecklistRequestBody>(req);
  } catch {
    sendJson(res, 400, { error: "Invalid JSON body" });
    return;
  }

  const siteUrl = parseSiteUrl(body.siteUrl);
  if (!siteUrl) {
    sendJson(res, 400, {
      error: "Field 'siteUrl' must be a non-empty string",
    });
    return;
  }

  try {
    const result = await runChecklistAudit(siteUrl);
    sendJson(res, 200, result);
  } catch (error: unknown) {
    const message =
      error instanceof Error ? error.message : "Failed to run checklist audit";
    sendJson(res, 400, { error: message });
  }
}
