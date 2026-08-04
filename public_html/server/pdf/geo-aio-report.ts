import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import PDFDocument from "pdfkit";
import type {
  GeoAioAuditResult,
  GeoAioGrade,
  GeoAioItemResult,
  GeoAioSectionResult,
  GeoAioStatus,
} from "../../shared/geo-aio-checklist/types";
import { getManualHint } from "../../shared/geo-aio-checklist/manual-hints";
import { loadReportContacts, type ReportContacts } from "./checklist-report";

const fontPath = join(
  dirname(fileURLToPath(import.meta.url)),
  "fonts",
  "Roboto-Regular.ttf",
);

const PAGE_MARGIN = 50;
const CONTENT_WIDTH = 495;
const BRAND_NAME = "Meta Calculator";

const STATUS_LABELS: Record<GeoAioStatus, string> = {
  pass: "Пройдено",
  fail: "Не пройдено",
  warning: "Предупреждение",
  manual: "Вручную",
};

const GRADE_LABELS: Record<GeoAioGrade, string> = {
  good: "Хорошо",
  medium: "Средне",
  critical: "Критично",
};

function truncateText(text: string, maxLength: number): string {
  if (text.length <= maxLength) {
    return text;
  }
  return `${text.slice(0, maxLength - 1)}…`;
}

function formatCheckedAt(checkedAt: string): string {
  const date = new Date(checkedAt);
  if (Number.isNaN(date.getTime())) {
    return checkedAt;
  }
  return date.toLocaleString("ru-RU");
}

function ensureSpace(doc: PDFKit.PDFDocument, requiredHeight: number): void {
  if (doc.y + requiredHeight > doc.page.height - PAGE_MARGIN) {
    doc.addPage();
  }
}

function drawTitlePage(
  doc: PDFKit.PDFDocument,
  result: GeoAioAuditResult,
  contacts: ReportContacts,
): void {
  const topY = PAGE_MARGIN;
  const halfWidth = CONTENT_WIDTH / 2;

  doc.fontSize(14).fillColor("#111111").text(BRAND_NAME, PAGE_MARGIN, topY, {
    width: halfWidth,
  });

  const contactLines: string[] = [];
  if (contacts.email) {
    contactLines.push(`Email: ${contacts.email}`);
  }
  if (contacts.phone) {
    contactLines.push(`Телефон: ${contacts.phone}`);
  }
  if (contacts.site) {
    contactLines.push(`Сайт: ${contacts.site}`);
  }

  if (contactLines.length > 0) {
    doc.fontSize(9).fillColor("#333333");
    let contactY = topY;
    for (const line of contactLines) {
      doc.text(line, PAGE_MARGIN + halfWidth, contactY, {
        width: halfWidth,
        align: "right",
      });
      contactY += 14;
    }
  }

  doc.y = Math.max(doc.y, topY + contactLines.length * 14) + 48;

  doc
    .fontSize(20)
    .fillColor("#111111")
    .text(`GEO / AIO-аудит ${result.siteUrl}`, PAGE_MARGIN, doc.y, {
      width: CONTENT_WIDTH,
    });
  doc.moveDown(0.8);

  doc
    .fontSize(11)
    .fillColor("#333333")
    .text(`Дата проверки: ${formatCheckedAt(result.checkedAt)}`, {
      width: CONTENT_WIDTH,
    });
  doc.text(`Проверено страниц: ${result.pagesChecked}`, { width: CONTENT_WIDTH });
}

function drawSummary(doc: PDFKit.PDFDocument, result: GeoAioAuditResult): void {
  doc.fontSize(14).fillColor("#111111").text("Сводка");
  doc.moveDown(0.4);

  doc.fontSize(10).fillColor("#333333");
  doc.text(
    `Auto-балл: ${result.autoScore.earned} / ${result.autoScore.max} (${GRADE_LABELS[result.autoScore.grade]})`,
  );
  doc.text(
    `Общий балл (без ручных): ${result.totalScoreMax.earned} / ${result.totalScoreMax.max}`,
  );
  doc.text(`Всего пунктов: ${result.summary.total}`);
  doc.text(`Пройдено: ${result.summary.pass}`);
  doc.text(`Не пройдено: ${result.summary.fail}`);
  doc.text(`Предупреждение: ${result.summary.warning}`);
  doc.text(`Вручную: ${result.summary.manual}`);
  doc.moveDown(0.8);

  if (result.p0Issues.length > 0) {
    doc.fontSize(12).fillColor("#111111").text("План исправлений P0");
    doc.moveDown(0.3);
    doc.fontSize(9).fillColor("#333333");
    for (const issue of result.p0Issues) {
      doc.text(
        `• [${STATUS_LABELS[issue.status]}] ${issue.label}${issue.message ? ` — ${issue.message}` : ""}`,
      );
    }
    doc.moveDown(0.6);
  }
}

function drawItem(doc: PDFKit.PDFDocument, item: GeoAioItemResult): void {
  ensureSpace(doc, 28);

  const status = STATUS_LABELS[item.status];
  doc
    .fontSize(9)
    .fillColor("#111111")
    .text(
      `[${item.priority}] [${status}] ${truncateText(item.label, 85)}`,
      PAGE_MARGIN + 8,
      doc.y,
      { width: CONTENT_WIDTH - 8 },
    );

  if (item.message) {
    doc
      .fontSize(8)
      .fillColor("#555555")
      .text(truncateText(item.message, 140), PAGE_MARGIN + 16, doc.y, {
        width: CONTENT_WIDTH - 16,
      });
  }

  const hint = item.status === "manual" ? getManualHint(item.id) : undefined;
  if (hint) {
    doc
      .fontSize(8)
      .fillColor("#666666")
      .text(truncateText(`Подсказка: ${hint}`, 160), PAGE_MARGIN + 16, doc.y, {
        width: CONTENT_WIDTH - 16,
      });
  }

  doc.moveDown(0.25);
}

function drawSection(doc: PDFKit.PDFDocument, section: GeoAioSectionResult): void {
  ensureSpace(doc, 40);
  doc.fontSize(12).fillColor("#111111").text(section.title);
  doc.moveDown(0.35);

  for (const item of section.items) {
    drawItem(doc, item);
  }

  doc.moveDown(0.5);
}

export function generateGeoAioReportPdf(
  result: GeoAioAuditResult,
  contacts: ReportContacts = loadReportContacts(),
): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({
      size: "A4",
      margins: {
        top: PAGE_MARGIN,
        bottom: PAGE_MARGIN,
        left: PAGE_MARGIN,
        right: PAGE_MARGIN,
      },
      info: {
        Title: `GEO / AIO-аудит ${result.siteUrl}`,
        Author: "meta-calkulator",
      },
    });

    const chunks: Buffer[] = [];
    doc.on("data", (chunk: Buffer) => chunks.push(chunk));
    doc.on("end", () => resolve(Buffer.concat(chunks)));
    doc.on("error", reject);

    doc.registerFont("Roboto", fontPath);
    doc.font("Roboto");

    drawTitlePage(doc, result, contacts);
    doc.addPage();

    drawSummary(doc, result);

    doc.fontSize(14).fillColor("#111111").text("Секции");
    doc.moveDown(0.5);

    for (const section of result.sections) {
      drawSection(doc, section);
    }

    doc.end();
  });
}
