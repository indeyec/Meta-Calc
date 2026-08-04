import type { IncomingMessage, ServerResponse } from "node:http";
import { parsePages, parsePhrases, parseSiteUrl } from "../audit/parse-input";
import { generateAuditReportPdf } from "../pdf/report";
import { readJsonBody } from "../http/read-json-body";

type AuditReportRequestBody = {
  siteUrl?: unknown;
  phrases?: unknown;
  pages?: unknown;
};

function sendJson(res: ServerResponse, status: number, payload: unknown): void {
  res.statusCode = status;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.end(JSON.stringify(payload));
}

export async function handleAuditReport(
  req: IncomingMessage,
  res: ServerResponse,
): Promise<void> {
  if (req.method !== "POST") {
    sendJson(res, 405, { error: "Method Not Allowed" });
    return;
  }

  let body: AuditReportRequestBody;
  try {
    body = await readJsonBody<AuditReportRequestBody>(req);
  } catch {
    sendJson(res, 400, { error: "Invalid JSON body" });
    return;
  }

  const siteUrl = parseSiteUrl(body.siteUrl);
  if (siteUrl === null) {
    sendJson(res, 400, {
      error: "Field 'siteUrl' must be a non-empty string when provided",
    });
    return;
  }

  const phrases = parsePhrases(body.phrases);
  if (!phrases) {
    sendJson(res, 400, {
      error: "Field 'phrases' must be a non-empty array of strings",
    });
    return;
  }

  const pages = parsePages(body.pages);
  if (!pages) {
    sendJson(res, 400, {
      error:
        "Field 'pages' must be a non-empty array of { url, title, description, keywords? }",
    });
    return;
  }

  const pdf = await generateAuditReportPdf({ siteUrl, phrases, pages });

  res.statusCode = 200;
  res.setHeader("Content-Type", "application/pdf");
  res.setHeader(
    "Content-Disposition",
    'attachment; filename="audit-report.pdf"',
  );
  res.end(pdf);
}
