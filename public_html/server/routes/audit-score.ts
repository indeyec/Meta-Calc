import type { IncomingMessage, ServerResponse } from "node:http";
import { parsePages, parsePhrases } from "../audit/parse-input";
import { scorePages } from "../scoring/score";
import { readJsonBody } from "../http/read-json-body";

type AuditScoreRequestBody = {
  phrases?: unknown;
  pages?: unknown;
};

function sendJson(res: ServerResponse, status: number, payload: unknown): void {
  res.statusCode = status;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.end(JSON.stringify(payload));
}

export async function handleAuditScore(
  req: IncomingMessage,
  res: ServerResponse,
): Promise<void> {
  if (req.method !== "POST") {
    sendJson(res, 405, { error: "Method Not Allowed" });
    return;
  }

  let body: AuditScoreRequestBody;
  try {
    body = await readJsonBody<AuditScoreRequestBody>(req);
  } catch {
    sendJson(res, 400, { error: "Invalid JSON body" });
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

  const result = scorePages(phrases, pages);
  sendJson(res, 200, result);
}
