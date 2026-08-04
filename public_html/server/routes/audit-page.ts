import type { IncomingMessage, ServerResponse } from "node:http";
import { auditPage } from "../audit/page-audit";
import {
  parsePhrasesWithFrequencyInput,
  parseSiteUrl,
} from "../audit/parse-input";
import { fetchPagesMeta } from "../crawler/fetch-meta";
import { readJsonBody } from "../http/read-json-body";

type AuditPageRequestBody = {
  pageUrl?: unknown;
  phrases?: unknown;
};

function sendJson(res: ServerResponse, status: number, payload: unknown): void {
  res.statusCode = status;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.end(JSON.stringify(payload));
}

export async function handleAuditPage(
  req: IncomingMessage,
  res: ServerResponse,
): Promise<void> {
  if (req.method !== "POST") {
    sendJson(res, 405, { error: "Method Not Allowed" });
    return;
  }

  let body: AuditPageRequestBody;
  try {
    body = await readJsonBody<AuditPageRequestBody>(req);
  } catch {
    sendJson(res, 400, { error: "Invalid JSON body" });
    return;
  }

  const pageUrl = parseSiteUrl(body.pageUrl);
  if (!pageUrl) {
    sendJson(res, 400, {
      error: "Field 'pageUrl' must be a non-empty string",
    });
    return;
  }

  const phrases = parsePhrasesWithFrequencyInput(body.phrases);
  if (!phrases) {
    sendJson(res, 400, {
      error:
        "Field 'phrases' must be a non-empty array of { phrase, frequency }",
    });
    return;
  }

  const fetched = await fetchPagesMeta([pageUrl]);
  const page = fetched.pages[0];
  if (!page || page.error !== null) {
    sendJson(res, 400, {
      error: page?.error ?? "Failed to fetch page",
    });
    return;
  }

  const result = auditPage(
    page.url,
    {
      title: page.title,
      description: page.description,
      keywords: page.keywords,
      h1: page.h1,
      bodyText: page.bodyText,
    },
    phrases,
  );

  sendJson(res, 200, result);
}
