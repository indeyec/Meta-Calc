import type { IncomingMessage, ServerResponse } from "node:http";
import type { SiteQualityAuditResult } from "../audit/site-quality-audit";
import { parseSiteUrl } from "../audit/parse-input";
import { generateSiteQualityReportPdf } from "../pdf/site-quality-report";
import { readJsonBody } from "../http/read-json-body";

type SiteQualityReportRequestBody = {
  siteUrl?: unknown;
  pages?: unknown;
  summary?: unknown;
};

function sendJson(res: ServerResponse, status: number, payload: unknown): void {
  res.statusCode = status;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.end(JSON.stringify(payload));
}

function parseSiteQualityResult(value: unknown): SiteQualityAuditResult | null {
  if (!value || typeof value !== "object") {
    return null;
  }

  const body = value as SiteQualityReportRequestBody;
  const siteUrl = parseSiteUrl(body.siteUrl);
  if (!siteUrl) {
    return null;
  }

  if (!Array.isArray(body.pages)) {
    return null;
  }

  const pages: SiteQualityAuditResult["pages"] = [];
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
      typeof snippet.h1 !== "string"
    ) {
      return null;
    }

    if (typeof page.keyQuery !== "string") {
      return null;
    }

    if (!page.quality || typeof page.quality !== "object") {
      return null;
    }

    const quality = page.quality as Record<string, unknown>;
    if (
      typeof quality.score !== "number" ||
      !quality.title ||
      !quality.description ||
      !quality.content
    ) {
      return null;
    }

    pages.push({
      url: page.url.trim(),
      snippet: {
        title: snippet.title,
        description: snippet.description,
        h1: snippet.h1,
      },
      keyQuery: page.keyQuery,
      quality: quality as SiteQualityAuditResult["pages"][number]["quality"],
    });
  }

  if (!body.summary || typeof body.summary !== "object") {
    return null;
  }

  const summary = body.summary as Record<string, unknown>;
  if (
    typeof summary.pageCount !== "number" ||
    typeof summary.averageScore !== "number" ||
    typeof summary.phraseCount !== "number" ||
    typeof summary.goodCount !== "number" ||
    typeof summary.warningCount !== "number" ||
    typeof summary.badCount !== "number"
  ) {
    return null;
  }

  return {
    siteUrl,
    pages,
    summary: {
      pageCount: summary.pageCount,
      averageScore: summary.averageScore,
      phraseCount: summary.phraseCount,
      goodCount: summary.goodCount,
      warningCount: summary.warningCount,
      badCount: summary.badCount,
    },
  };
}

export async function handleAuditSiteQualityReport(
  req: IncomingMessage,
  res: ServerResponse,
): Promise<void> {
  if (req.method !== "POST") {
    sendJson(res, 405, { error: "Method Not Allowed" });
    return;
  }

  let body: SiteQualityReportRequestBody;
  try {
    body = await readJsonBody<SiteQualityReportRequestBody>(req);
  } catch {
    sendJson(res, 400, { error: "Invalid JSON body" });
    return;
  }

  const result = parseSiteQualityResult(body);
  if (!result) {
    sendJson(res, 400, {
      error:
        "Body must include siteUrl, pages[] with snippet/quality, and summary",
    });
    return;
  }

  const pdf = await generateSiteQualityReportPdf(result);

  res.statusCode = 200;
  res.setHeader("Content-Type", "application/pdf");
  res.setHeader(
    "Content-Disposition",
    'attachment; filename="site-quality-report.pdf"',
  );
  res.end(pdf);
}
