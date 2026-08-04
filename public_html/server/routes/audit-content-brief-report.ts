import type { IncomingMessage, ServerResponse } from "node:http";
import { parseContentBriefExportBody } from "../audit/parse-content-brief-export";
import { generateContentBriefReportPdf } from "../pdf/content-brief-report";
import { readJsonBody } from "../http/read-json-body";

function sendJson(res: ServerResponse, status: number, payload: unknown): void {
  res.statusCode = status;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.end(JSON.stringify(payload));
}

export async function handleAuditContentBriefReport(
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

  const pdf = await generateContentBriefReportPdf(input);

  res.statusCode = 200;
  res.setHeader("Content-Type", "application/pdf");
  res.setHeader(
    "Content-Disposition",
    'attachment; filename="content-brief-report.pdf"',
  );
  res.end(pdf);
}
