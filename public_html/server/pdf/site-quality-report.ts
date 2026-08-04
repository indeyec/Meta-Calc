import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import PDFDocument from "pdfkit";
import type { SiteQualityAuditResult } from "../audit/site-quality-audit";

const fontPath = join(
  dirname(fileURLToPath(import.meta.url)),
  "fonts",
  "Roboto-Regular.ttf",
);

const PAGE_MARGIN = 50;

const STATUS_LABELS = {
  good: "Хорошо",
  warning: "Внимание",
  bad: "Плохо",
} as const;

function truncateText(text: string, maxLength: number): string {
  if (text.length <= maxLength) {
    return text;
  }

  return `${text.slice(0, maxLength - 1)}…`;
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
  page: SiteQualityAuditResult["pages"][number],
): void {
  ensureSpace(doc, 80);
  doc.fontSize(11).fillColor("#111111").text(page.url, { underline: true });
  doc.moveDown(0.3);

  doc.fontSize(9).fillColor("#333333");
  doc.text(`Балл: ${page.quality.score} · Title: ${page.quality.title.score} · Description: ${page.quality.description.score} · Контент: ${page.quality.content.score}`);
  doc.text(`Ключевой запрос: ${truncateText(page.keyQuery || "—", 80)}`);
  doc.text(`Title: ${truncateText(page.snippet.title || "—", 120)}`);
  doc.text(`Description: ${truncateText(page.snippet.description || "—", 120)}`);
  doc.text(`H1: ${truncateText(page.snippet.h1 || "—", 120)}`);
  doc.moveDown(0.6);
}

export function generateSiteQualityReportPdf(
  result: SiteQualityAuditResult,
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
        Title: "Отчёт качества meta сайта",
        Author: "meta-calkulator",
      },
    });

    const chunks: Buffer[] = [];
    doc.on("data", (chunk: Buffer) => chunks.push(chunk));
    doc.on("end", () => resolve(Buffer.concat(chunks)));
    doc.on("error", reject);

    doc.registerFont("Roboto", fontPath);
    doc.font("Roboto");

    doc.fontSize(18).fillColor("#111111").text("Отчёт качества meta сайта");
    doc.moveDown(0.4);

    doc.fontSize(10).fillColor("#333333");
    doc.text(`Сайт: ${result.siteUrl}`);
    doc.text(`Дата: ${generatedAt}`);
    doc.moveDown(0.8);

    doc.fontSize(12).fillColor("#111111").text("Сводка");
    doc.moveDown(0.3);
    doc.fontSize(10).fillColor("#333333");
    doc.text(`Страниц проверено: ${result.summary.pageCount}`);
    doc.text(`Средний балл: ${result.summary.averageScore}`);
    doc.text(`Фраз в списке: ${result.summary.phraseCount}`);
    doc.text(
      `Хорошо: ${result.summary.goodCount} · Внимание: ${result.summary.warningCount} · Плохо: ${result.summary.badCount}`,
    );
    doc.moveDown(0.8);

    doc.fontSize(12).fillColor("#111111").text("Страницы");
    doc.moveDown(0.5);

    if (result.pages.length === 0) {
      doc.fontSize(10).fillColor("#333333").text("Нет проаудированных страниц.");
    } else {
      for (const page of result.pages) {
        drawPageSection(doc, page);
      }
    }

    doc.end();
  });
}

export { STATUS_LABELS };
