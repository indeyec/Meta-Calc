import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import PDFDocument from "pdfkit";
import type {
  ChecklistAuditResult,
  ChecklistItemResult,
  ChecklistSectionResult,
  ChecklistStatus,
} from "../../shared/checklist/types";

const fontPath = join(
  dirname(fileURLToPath(import.meta.url)),
  "fonts",
  "Roboto-Regular.ttf",
);

const PAGE_MARGIN = 50;
const CONTENT_WIDTH = 495;
const BRAND_NAME = "Meta Calculator";

const STATUS_LABELS: Record<ChecklistStatus, string> = {
  pass: "Пройдено",
  fail: "Не пройдено",
  warning: "Предупреждение",
  manual: "Вручную",
};

export type ReportContacts = {
  email?: string;
  phone?: string;
  site?: string;
};

export function loadReportContacts(
  env: NodeJS.ProcessEnv = process.env,
): ReportContacts {
  const email = env.REPORT_CONTACT_EMAIL?.trim();
  const phone = env.REPORT_CONTACT_PHONE?.trim();
  const site = env.REPORT_CONTACT_SITE?.trim();

  return {
    email: email || undefined,
    phone: phone || undefined,
    site: site || undefined,
  };
}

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

function ensureSpace(
  doc: PDFKit.PDFDocument,
  requiredHeight: number,
): void {
  if (doc.y + requiredHeight > doc.page.height - PAGE_MARGIN) {
    doc.addPage();
  }
}

function drawTitlePage(
  doc: PDFKit.PDFDocument,
  result: ChecklistAuditResult,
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
    .text(`SEO-чеклист сайта ${result.siteUrl}`, PAGE_MARGIN, doc.y, {
      width: CONTENT_WIDTH,
    });
  doc.moveDown(0.8);

  doc
    .fontSize(11)
    .fillColor("#333333")
    .text(`Дата проверки: ${formatCheckedAt(result.checkedAt)}`, {
      width: CONTENT_WIDTH,
    });
}

function drawSummary(
  doc: PDFKit.PDFDocument,
  summary: ChecklistAuditResult["summary"],
): void {
  doc.fontSize(14).fillColor("#111111").text("Сводка");
  doc.moveDown(0.4);

  doc.fontSize(10).fillColor("#333333");
  doc.text(`Всего пунктов: ${summary.total}`);
  doc.text(`Пройдено: ${summary.pass}`);
  doc.text(`Не пройдено: ${summary.fail}`);
  doc.text(`Предупреждение: ${summary.warning}`);
  doc.text(`Вручную: ${summary.manual}`);
  doc.moveDown(0.8);
}

function drawItem(doc: PDFKit.PDFDocument, item: ChecklistItemResult): void {
  ensureSpace(doc, 28);

  const status = STATUS_LABELS[item.status];
  doc
    .fontSize(9)
    .fillColor("#111111")
    .text(`[${status}] ${truncateText(item.label, 90)}`, PAGE_MARGIN + 8, doc.y, {
      width: CONTENT_WIDTH - 8,
    });

  if (item.message) {
    doc
      .fontSize(8)
      .fillColor("#555555")
      .text(truncateText(item.message, 140), PAGE_MARGIN + 16, doc.y, {
        width: CONTENT_WIDTH - 16,
      });
  }

  doc.moveDown(0.25);
}

function drawSection(
  doc: PDFKit.PDFDocument,
  section: ChecklistSectionResult,
): void {
  ensureSpace(doc, 40);
  doc.fontSize(12).fillColor("#111111").text(section.title);
  doc.moveDown(0.35);

  for (const item of section.items) {
    drawItem(doc, item);
  }

  doc.moveDown(0.5);
}

export function generateChecklistReportPdf(
  result: ChecklistAuditResult,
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
        Title: `SEO-чеклист сайта ${result.siteUrl}`,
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

    drawSummary(doc, result.summary);

    doc.fontSize(14).fillColor("#111111").text("Секции");
    doc.moveDown(0.5);

    if (result.sections.length === 0) {
      doc.fontSize(10).fillColor("#333333").text("Секции отсутствуют.");
    } else {
      for (const section of result.sections) {
        drawSection(doc, section);
      }
    }

    doc.end();
  });
}
