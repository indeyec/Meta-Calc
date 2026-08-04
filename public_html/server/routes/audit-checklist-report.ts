import type { IncomingMessage, ServerResponse } from "node:http";
import { parseSiteUrl } from "../audit/parse-input";
import {
  generateChecklistReportPdf,
  loadReportContacts,
} from "../pdf/checklist-report";
import { readJsonBody } from "../http/read-json-body";
import type {
  ChecklistAuditResult,
  ChecklistItemResult,
  ChecklistSectionResult,
  ChecklistStatus,
} from "../../shared/checklist/types";

type ChecklistReportRequestBody = {
  siteUrl?: unknown;
  checkedAt?: unknown;
  summary?: unknown;
  sections?: unknown;
};

const VALID_STATUSES = new Set<ChecklistStatus>([
  "pass",
  "fail",
  "warning",
  "manual",
]);

function sendJson(res: ServerResponse, status: number, payload: unknown): void {
  res.statusCode = status;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.end(JSON.stringify(payload));
}

function parseItem(value: unknown): ChecklistItemResult | null {
  if (!value || typeof value !== "object") {
    return null;
  }

  const item = value as Record<string, unknown>;
  if (typeof item.id !== "string" || item.id.trim() === "") {
    return null;
  }
  if (typeof item.label !== "string" || item.label.trim() === "") {
    return null;
  }
  if (typeof item.status !== "string" || !VALID_STATUSES.has(item.status as ChecklistStatus)) {
    return null;
  }
  if (item.message !== undefined && typeof item.message !== "string") {
    return null;
  }

  return {
    id: item.id.trim(),
    label: item.label.trim(),
    status: item.status as ChecklistStatus,
    message: typeof item.message === "string" ? item.message : undefined,
  };
}

function parseSection(value: unknown): ChecklistSectionResult | null {
  if (!value || typeof value !== "object") {
    return null;
  }

  const section = value as Record<string, unknown>;
  if (typeof section.id !== "string" || section.id.trim() === "") {
    return null;
  }
  if (typeof section.title !== "string" || section.title.trim() === "") {
    return null;
  }
  if (!Array.isArray(section.items)) {
    return null;
  }

  const items: ChecklistItemResult[] = [];
  for (const itemValue of section.items) {
    const item = parseItem(itemValue);
    if (!item) {
      return null;
    }
    items.push(item);
  }

  return {
    id: section.id.trim(),
    title: section.title.trim(),
    items,
  };
}

function parseChecklistAuditResult(value: unknown): ChecklistAuditResult | null {
  if (!value || typeof value !== "object") {
    return null;
  }

  const body = value as ChecklistReportRequestBody;
  const siteUrl = parseSiteUrl(body.siteUrl);
  if (!siteUrl) {
    return null;
  }

  if (typeof body.checkedAt !== "string" || body.checkedAt.trim() === "") {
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

  if (!Array.isArray(body.sections)) {
    return null;
  }

  const sections: ChecklistSectionResult[] = [];
  for (const sectionValue of body.sections) {
    const section = parseSection(sectionValue);
    if (!section) {
      return null;
    }
    sections.push(section);
  }

  return {
    siteUrl,
    checkedAt: body.checkedAt.trim(),
    summary: {
      pass: summary.pass,
      fail: summary.fail,
      warning: summary.warning,
      manual: summary.manual,
      total: summary.total,
    },
    sections,
  };
}

export async function handleAuditChecklistReport(
  req: IncomingMessage,
  res: ServerResponse,
): Promise<void> {
  if (req.method !== "POST") {
    sendJson(res, 405, { error: "Method Not Allowed" });
    return;
  }

  let body: ChecklistReportRequestBody;
  try {
    body = await readJsonBody<ChecklistReportRequestBody>(req);
  } catch {
    sendJson(res, 400, { error: "Invalid JSON body" });
    return;
  }

  const result = parseChecklistAuditResult(body);
  if (!result) {
    sendJson(res, 400, {
      error:
        "Body must include siteUrl, checkedAt, summary, and sections[] with items",
    });
    return;
  }

  const pdf = await generateChecklistReportPdf(result, loadReportContacts());

  res.statusCode = 200;
  res.setHeader("Content-Type", "application/pdf");
  res.setHeader(
    "Content-Disposition",
    'attachment; filename="checklist-report.pdf"',
  );
  res.end(pdf);
}
