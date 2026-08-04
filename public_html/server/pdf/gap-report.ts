import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import PDFDocument from "pdfkit";
import type { GapAuditResult } from "../audit/gap-audit";

const fontPath = join(
  dirname(fileURLToPath(import.meta.url)),
  "fonts",
  "Roboto-Regular.ttf",
);

const PAGE_MARGIN = 50;
const CONTENT_WIDTH = 495;

const REASON_LABELS: Record<string, string> = {
  lemma: "леммы",
  lsi: "LSI",
  intent: "интент",
};

function truncateText(text: string, maxLength: number): string {
  if (text.length <= maxLength) {
    return text;
  }

  return `${text.slice(0, maxLength - 1)}…`;
}

function formatFrequency(value: number | null): string {
  if (value === null) {
    return "—";
  }

  return value.toLocaleString("ru-RU");
}

function formatReasons(reasons: string[]): string {
  if (reasons.length === 0) {
    return "";
  }

  return reasons.map((reason) => REASON_LABELS[reason] ?? reason).join(", ");
}

function ensureSpace(
  doc: PDFKit.PDFDocument,
  requiredHeight: number,
): void {
  if (doc.y + requiredHeight > doc.page.height - PAGE_MARGIN) {
    doc.addPage();
  }
}

function drawPageSection(
  doc: PDFKit.PDFDocument,
  page: GapAuditResult["pages"][number],
): void {
  ensureSpace(doc, 100);
  doc.fontSize(11).fillColor("#111111").text(page.url, { underline: true });
  doc.moveDown(0.3);

  doc.fontSize(9).fillColor("#333333");
  doc.text(`Title: ${truncateText(page.snippet.title || "—", 120)}`);
  doc.text(`Description: ${truncateText(page.snippet.description || "—", 120)}`);
  doc.text(`Keywords: ${truncateText(page.snippet.keywords || "—", 120)}`);
  doc.text(`H1: ${truncateText(page.snippet.h1 || "—", 120)}`);
  doc.moveDown(0.4);

  doc.fontSize(9).fillColor("#111111").text("Недостающие фразы:");
  doc.moveDown(0.2);

  for (const phrase of page.missingPhrases) {
    ensureSpace(doc, 16);
    const reasons = formatReasons(phrase.reasons);
    const suffix = reasons ? ` (${reasons})` : "";
    doc
      .fontSize(9)
      .fillColor("#333333")
      .text(
        `• ${truncateText(phrase.phrase, 70)} — ${formatFrequency(phrase.frequency)}${suffix}`,
        PAGE_MARGIN + 8,
        doc.y,
        { width: CONTENT_WIDTH - 8 },
      );
    doc.moveDown(0.15);
  }

  doc.moveDown(0.6);
}

export function generateGapAuditReportPdf(
  result: GapAuditResult,
): Promise<Buffer> {
  const generatedAt = new Date().toLocaleString("ru-RU");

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
        Title: "Отчёт gap-аудита meta-тегов",
        Author: "meta-calkulator",
      },
    });

    const chunks: Buffer[] = [];
    doc.on("data", (chunk: Buffer) => chunks.push(chunk));
    doc.on("end", () => resolve(Buffer.concat(chunks)));
    doc.on("error", reject);

    doc.registerFont("Roboto", fontPath);
    doc.font("Roboto");

    doc.fontSize(18).fillColor("#111111").text("Отчёт gap-аудита meta-тегов");
    doc.moveDown(0.4);

    doc.fontSize(10).fillColor("#333333");
    doc.text(`Сайт: ${result.siteUrl}`);
    doc.text(`Дата: ${generatedAt}`);
    doc.moveDown(0.8);

    doc.fontSize(12).fillColor("#111111").text("Сводка");
    doc.moveDown(0.3);
    doc.fontSize(10).fillColor("#333333");
    doc.text(`Страниц проверено: ${result.summary.pageCount}`);
    doc.text(`Страниц с пробелами: ${result.summary.pagesWithGaps}`);
    doc.text(`Фраз в списке: ${result.summary.phraseCount}`);
    doc.moveDown(0.8);

    doc.fontSize(12).fillColor("#111111").text("Страницы с пробелами");
    doc.moveDown(0.5);

    if (result.pages.length === 0) {
      doc
        .fontSize(10)
        .fillColor("#333333")
        .text("Релевантные пробелы не найдены.");
    } else {
      for (const page of result.pages) {
        drawPageSection(doc, page);
      }
    }

    doc.end();
  });
}
