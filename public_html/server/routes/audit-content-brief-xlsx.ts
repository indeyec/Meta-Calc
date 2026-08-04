import type { IncomingMessage, ServerResponse } from "node:http";
import { exportContentBriefXlsx } from "../audit/export-content-brief-xlsx";
import { parseContentBriefExportBody } from "../audit/parse-content-brief-export";
import { readJsonBody } from "../http/read-json-body";

function sendJson(res: ServerResponse, status: number, payload: unknown): void {
  res.statusCode = status;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.end(JSON.stringify(payload));
}

export async function handleAuditContentBriefXlsx(
  req: IncomingMessage,
  res: ServerResponse,
): Promise<void> {
  if (req.method !== "POST") {
    sendJson(res, 405, { error: "Method Not Allowed" });
    return;
  }

  let body: unknown;
  try {
    body = await readJsonBody(req);
  } catch {
    sendJson(res, 400, { error: "Invalid JSON body" });
    return;
  }

  const input = parseContentBriefExportBody(body);
  if (!input) {
    sendJson(res, 400, {
      error:
        "Body must include siteUrl, checkedAt, and contentBriefs with clusters[] and summary",
    });
    return;
  }

  const xlsx = exportContentBriefXlsx(input);

  res.statusCode = 200;
  res.setHeader(
    "Content-Type",
    "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  );
  res.setHeader(
    "Content-Disposition",
    'attachment; filename="content-brief.xlsx"',
  );
  res.end(xlsx);
}
