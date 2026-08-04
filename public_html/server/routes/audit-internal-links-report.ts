import type { IncomingMessage, ServerResponse } from "node:http";
import type { InternalLinksAuditResult } from "../../shared/internal-links/types";
import { parseSiteUrl } from "../audit/parse-input";
import { generateInternalLinksReportPdf } from "../pdf/internal-links-report";
import { readJsonBody } from "../http/read-json-body";

type InternalLinksReportRequestBody = {
  siteUrl?: unknown;
  checkedAt?: unknown;
  pageRanks?: unknown;
  recommendations?: unknown;
  summary?: unknown;
};

function sendJson(res: ServerResponse, status: number, payload: unknown): void {
  res.statusCode = status;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.end(JSON.stringify(payload));
}

function parseInternalLinksResult(
  value: unknown,
): InternalLinksAuditResult | null {
  if (!value || typeof value !== "object") {
    return null;
  }

  const body = value as InternalLinksReportRequestBody;
  const siteUrl = parseSiteUrl(body.siteUrl);
  if (!siteUrl || typeof body.checkedAt !== "string") {
    return null;
  }

  if (!Array.isArray(body.pageRanks) || !Array.isArray(body.recommendations)) {
    return null;
  }

  if (!body.summary || typeof body.summary !== "object") {
    return null;
  }

  const summary = body.summary as Record<string, unknown>;
  if (
    typeof summary.pageCount !== "number" ||
    typeof summary.edgeCount !== "number" ||
    typeof summary.recommendationCount !== "number" ||
    typeof summary.averagePageRank !== "number" ||
    typeof summary.clusterTargetCount !== "number"
  ) {
    return null;
  }

  const pageRanks: InternalLinksAuditResult["pageRanks"] = [];
  for (const item of body.pageRanks) {
    if (!item || typeof item !== "object") {
      return null;
    }
    const page = item as Record<string, unknown>;
    if (
      typeof page.url !== "string" ||
      typeof page.pageRank !== "number" ||
      typeof page.normalizedScore !== "number" ||
      typeof page.inlinks !== "number" ||
      typeof page.outlinks !== "number" ||
      typeof page.title !== "string"
    ) {
      return null;
    }
    pageRanks.push({
      url: page.url,
      pageRank: page.pageRank,
      normalizedScore: page.normalizedScore,
      inlinks: page.inlinks,
      outlinks: page.outlinks,
      title: page.title,
    });
  }

  const recommendations: InternalLinksAuditResult["recommendations"] = [];
  for (const item of body.recommendations) {
    if (!item || typeof item !== "object") {
      return null;
    }
    const recommendation = item as Record<string, unknown>;
    if (
      typeof recommendation.fromUrl !== "string" ||
      typeof recommendation.toUrl !== "string" ||
      typeof recommendation.suggestedAnchor !== "string" ||
      typeof recommendation.clusterName !== "string" ||
      typeof recommendation.fromPageRank !== "number" ||
      typeof recommendation.toPageRank !== "number" ||
      typeof recommendation.alreadyLinked !== "boolean" ||
      typeof recommendation.reason !== "string"
    ) {
      return null;
    }
    recommendations.push({
      fromUrl: recommendation.fromUrl,
      toUrl: recommendation.toUrl,
      suggestedAnchor: recommendation.suggestedAnchor,
      clusterName: recommendation.clusterName,
      fromPageRank: recommendation.fromPageRank,
      toPageRank: recommendation.toPageRank,
      alreadyLinked: recommendation.alreadyLinked,
      reason: recommendation.reason,
    });
  }

  return {
    sheetUrl:
      typeof (body as Record<string, unknown>).sheetUrl === "string"
        ? ((body as Record<string, unknown>).sheetUrl as string)
        : "",
    siteUrl,
    checkedAt: body.checkedAt,
    pageRanks,
    recommendations,
    summary: {
      pageCount: summary.pageCount,
      edgeCount: summary.edgeCount,
      recommendationCount: summary.recommendationCount,
      averagePageRank: summary.averagePageRank,
      clusterTargetCount: summary.clusterTargetCount,
    },
  };
}

export async function handleAuditInternalLinksReport(
  req: IncomingMessage,
  res: ServerResponse,
): Promise<void> {
  if (req.method !== "POST") {
    sendJson(res, 405, { error: "Method Not Allowed" });
    return;
  }

  let body: InternalLinksReportRequestBody;
  try {
    body = await readJsonBody<InternalLinksReportRequestBody>(req);
  } catch {
    sendJson(res, 400, { error: "Invalid JSON body" });
    return;
  }

  const result = parseInternalLinksResult(body);
  if (!result) {
    sendJson(res, 400, {
      error:
        "Body must include siteUrl, checkedAt, pageRanks[], recommendations[], summary",
    });
    return;
  }

  const pdf = await generateInternalLinksReportPdf(result);

  res.statusCode = 200;
  res.setHeader("Content-Type", "application/pdf");
  res.setHeader(
    "Content-Disposition",
    'attachment; filename="internal-links-report.pdf"',
  );
  res.end(pdf);
}
