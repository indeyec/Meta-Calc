import type { IncomingMessage, ServerResponse } from "node:http";
import { parseSiteUrl } from "../audit/parse-input";
import { generateGeoAioReportPdf } from "../pdf/geo-aio-report";
import { loadReportContacts } from "../pdf/checklist-report";
import { readJsonBody } from "../http/read-json-body";
import type {
  GeoAioAuditResult,
  GeoAioGrade,
  GeoAioItemResult,
  GeoAioPriority,
  GeoAioSectionResult,
  GeoAioStatus,
} from "../../shared/geo-aio-checklist/types";

const VALID_STATUSES = new Set<GeoAioStatus>([
  "pass",
  "fail",
  "warning",
  "manual",
]);

const VALID_PRIORITIES = new Set<GeoAioPriority>(["P0", "P1", "P2"]);
const VALID_GRADES = new Set<GeoAioGrade>(["good", "medium", "critical"]);

function sendJson(res: ServerResponse, status: number, payload: unknown): void {
  res.statusCode = status;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.end(JSON.stringify(payload));
}

function parseScoreSummary(value: unknown): GeoAioAuditResult["autoScore"] | null {
  if (!value || typeof value !== "object") {
    return null;
  }
  const summary = value as Record<string, unknown>;
  if (
    typeof summary.earned !== "number" ||
    typeof summary.max !== "number" ||
    typeof summary.grade !== "string" ||
    !VALID_GRADES.has(summary.grade as GeoAioGrade)
  ) {
    return null;
  }
  return {
    earned: summary.earned,
    max: summary.max,
    grade: summary.grade as GeoAioGrade,
  };
}

function parseItem(value: unknown): GeoAioItemResult | null {
  if (!value || typeof value !== "object") {
    return null;
  }
  const item = value as Record<string, unknown>;
  if (typeof item.id !== "string" || typeof item.label !== "string") {
    return null;
  }
  if (typeof item.status !== "string" || !VALID_STATUSES.has(item.status as GeoAioStatus)) {
    return null;
  }
  if (typeof item.priority !== "string" || !VALID_PRIORITIES.has(item.priority as GeoAioPriority)) {
    return null;
  }
  if (item.automation !== "auto" && item.automation !== "manual") {
    return null;
  }
  if (typeof item.weight !== "number" || typeof item.earnedPoints !== "number") {
    return null;
  }
  return {
    id: item.id,
    label: item.label,
    priority: item.priority as GeoAioPriority,
    automation: item.automation,
    status: item.status as GeoAioStatus,
    message: typeof item.message === "string" ? item.message : undefined,
    weight: item.weight,
    earnedPoints: item.earnedPoints,
  };
}

function parseSection(value: unknown): GeoAioSectionResult | null {
  if (!value || typeof value !== "object") {
    return null;
  }
  const section = value as Record<string, unknown>;
  if (typeof section.id !== "string" || typeof section.title !== "string") {
    return null;
  }
  if (!Array.isArray(section.items)) {
    return null;
  }
  const items: GeoAioItemResult[] = [];
  for (const itemValue of section.items) {
    const item = parseItem(itemValue);
    if (!item) {
      return null;
    }
    items.push(item);
  }
  return { id: section.id, title: section.title, items };
}

function parseGeoAioResult(value: unknown): GeoAioAuditResult | null {
  if (!value || typeof value !== "object") {
    return null;
  }
  const body = value as Record<string, unknown>;
  const siteUrl = parseSiteUrl(body.siteUrl);
  if (!siteUrl || typeof body.checkedAt !== "string") {
    return null;
  }
  if (typeof body.pagesChecked !== "number") {
    return null;
  }
  const autoScore = parseScoreSummary(body.autoScore);
  const totalScoreMax = parseScoreSummary(body.totalScoreMax);
  if (!autoScore || !totalScoreMax) {
    return null;
  }
  if (!body.summary || typeof body.summary !== "object") {
    return null;
  }
  const summary = body.summary as Record<string, unknown>;
  if (
    typeof summary.pass !== "number" ||
    typeof summary.fail !== "number" ||
    typeof summary.warning !== "number" ||
    typeof summary.manual !== "number" ||
    typeof summary.total !== "number"
  ) {
    return null;
  }
  if (!Array.isArray(body.sections) || !Array.isArray(body.p0Issues)) {
    return null;
  }
  const sections: GeoAioSectionResult[] = [];
  for (const sectionValue of body.sections) {
    const section = parseSection(sectionValue);
    if (!section) {
      return null;
    }
    sections.push(section);
  }
  const p0Issues: GeoAioAuditResult["p0Issues"] = [];
  for (const issueValue of body.p0Issues) {
    if (!issueValue || typeof issueValue !== "object") {
      return null;
    }
    const issue = issueValue as Record<string, unknown>;
    if (
      typeof issue.id !== "string" ||
      typeof issue.label !== "string" ||
      typeof issue.status !== "string" ||
      !VALID_STATUSES.has(issue.status as GeoAioStatus)
    ) {
      return null;
    }
    p0Issues.push({
      id: issue.id,
      label: issue.label,
      status: issue.status as GeoAioStatus,
      message: typeof issue.message === "string" ? issue.message : undefined,
    });
  }
  return {
    siteUrl,
    checkedAt: body.checkedAt,
    pagesChecked: body.pagesChecked,
    pageUrls: Array.isArray(body.pageUrls)
      ? body.pageUrls.filter((url): url is string => typeof url === "string")
      : [],
    markdownMirrors: Array.isArray(body.markdownMirrors)
      ? body.markdownMirrors
          .map((value) => {
            if (!value || typeof value !== "object") {
              return null;
            }
            const mirror = value as Record<string, unknown>;
            if (typeof mirror.pageUrl !== "string" || typeof mirror.found !== "boolean") {
              return null;
            }
            return {
              pageUrl: mirror.pageUrl,
              mirrorUrl:
                typeof mirror.mirrorUrl === "string" ? mirror.mirrorUrl : null,
              found: mirror.found,
            };
          })
          .filter((mirror): mirror is NonNullable<typeof mirror> => mirror !== null)
      : [],
    summary: {
      pass: summary.pass,
      fail: summary.fail,
      warning: summary.warning,
      manual: summary.manual,
      total: summary.total,
    },
    autoScore,
    totalScoreMax,
    sections,
    p0Issues,
  };
}

export async function handleAuditGeoAioReport(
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

  const result = parseGeoAioResult(body);
  if (!result) {
    sendJson(res, 400, {
      error: "Body must include valid GEO/AIO audit result",
    });
    return;
  }

  const pdf = await generateGeoAioReportPdf(result, loadReportContacts());

  res.statusCode = 200;
  res.setHeader("Content-Type", "application/pdf");
  res.setHeader(
    "Content-Disposition",
    'attachment; filename="geo-aio-report.pdf"',
  );
  res.end(pdf);
}
