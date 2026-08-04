import type { IncomingMessage, ServerResponse } from "node:http";
import type { GapAuditResult } from "../audit/gap-audit";
import { parseSiteUrl } from "../audit/parse-input";
import { generateGapAuditReportPdf } from "../pdf/gap-report";
import { readJsonBody } from "../http/read-json-body";

type GapAuditReportRequestBody = {
  siteUrl?: unknown;
  pages?: unknown;
  summary?: unknown;
};

function sendJson(res: ServerResponse, status: number, payload: unknown): void {
  res.statusCode = status;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.end(JSON.stringify(payload));
}

function parseGapAuditResult(value: unknown): GapAuditResult | null {
  if (!value || typeof value !== "object") {
    return null;
  }

  const body = value as GapAuditReportRequestBody;
  const siteUrl = parseSiteUrl(body.siteUrl);
  if (!siteUrl) {
    return null;
  }

  if (!Array.isArray(body.pages)) {
    return null;
  }

  const pages: GapAuditResult["pages"] = [];
  for (const item of body.pages) {
    if (!item || typeof item !== "object") {
      return null;
    }

    const page = item as Record<string, unknown>;
    if (typeof page.url !== "string" || page.url.trim() === "") {
      return null;
    }

    if (!page.snippet || typeof page.snippet !== "object") {
      return null;
    }

    const snippet = page.snippet as Record<string, unknown>;
    if (
      typeof snippet.title !== "string" ||
      typeof snippet.description !== "string" ||
      typeof snippet.keywords !== "string" ||
      typeof snippet.h1 !== "string"
    ) {
      return null;
    }

    if (!Array.isArray(page.missingPhrases)) {
      return null;
    }

    const missingPhrases: GapAuditResult["pages"][number]["missingPhrases"] = [];
    for (const phraseItem of page.missingPhrases) {
      if (!phraseItem || typeof phraseItem !== "object") {
        return null;
      }

      const phraseRecord = phraseItem as Record<string, unknown>;
      if (
        typeof phraseRecord.phrase !== "string" ||
        phraseRecord.phrase.trim() === ""
      ) {
        return null;
      }

      if (
        phraseRecord.frequency !== null &&
        (typeof phraseRecord.frequency !== "number" ||
          Number.isNaN(phraseRecord.frequency))
      ) {
        return null;
      }

      if (!Array.isArray(phraseRecord.reasons)) {
        return null;
      }

      const reasons: Array<"lemma" | "lsi" | "intent"> = [];
      for (const reason of phraseRecord.reasons) {
        if (reason !== "lemma" && reason !== "lsi" && reason !== "intent") {
          return null;
        }
        reasons.push(reason);
      }

      missingPhrases.push({
        phrase: phraseRecord.phrase.trim(),
        frequency:
          phraseRecord.frequency === null ? null : phraseRecord.frequency,
        reasons,
      });
    }

    pages.push({
      url: page.url.trim(),
      snippet: {
        title: snippet.title,
        description: snippet.description,
        keywords: snippet.keywords,
        h1: snippet.h1,
      },
      missingPhrases,
    });
  }

  if (!body.summary || typeof body.summary !== "object") {
    return null;
  }

  const summary = body.summary as Record<string, unknown>;
  if (
    typeof summary.pageCount !== "number" ||
    typeof summary.pagesWithGaps !== "number" ||
    typeof summary.phraseCount !== "number"
  ) {
    return null;
  }

  return {
    siteUrl,
    pages,
    summary: {
      pageCount: summary.pageCount,
      pagesWithGaps: summary.pagesWithGaps,
      phraseCount: summary.phraseCount,
    },
  };
}

export async function handleAuditGapReport(
  req: IncomingMessage,
  res: ServerResponse,
): Promise<void> {
  if (req.method !== "POST") {
    sendJson(res, 405, { error: "Method Not Allowed" });
    return;
  }

  let body: GapAuditReportRequestBody;
  try {
    body = await readJsonBody<GapAuditReportRequestBody>(req);
  } catch {
    sendJson(res, 400, { error: "Invalid JSON body" });
    return;
  }

  const result = parseGapAuditResult(body);
  if (!result) {
    sendJson(res, 400, {
      error:
        "Body must include siteUrl, pages[] with snippet/missingPhrases, and summary",
    });
    return;
  }

  const pdf = await generateGapAuditReportPdf(result);

  res.statusCode = 200;
  res.setHeader("Content-Type", "application/pdf");
  res.setHeader(
    "Content-Disposition",
    'attachment; filename="gap-audit-report.pdf"',
  );
  res.end(pdf);
}
