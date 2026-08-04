import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import PDFDocument from "pdfkit";
import { scorePages } from "../scoring/score";
import type { PageScoreResult, ScoringPageInput } from "../scoring/types";

const fontPath = join(
  dirname(fileURLToPath(import.meta.url)),
  "fonts",
  "Roboto-Regular.ttf",
);

export type AuditReportInput = {
  siteUrl?: string;
  phrases: string[];
  pages: ScoringPageInput[];
};

const PAGE_MARGIN = 50;
const CONTENT_WIDTH = 495;

function formatPercent(value: number): string {
  return `${Math.round(value * 100)}%`;
}

function formatMarks(marks: {
  title: boolean;
  description: boolean;
  keywords: boolean;
}): string {
  const parts = [
    marks.title ? "t" : "—",
    marks.description ? "d" : "—",
    marks.keywords ? "kw" : "—",
  ];
  return parts.join(" / ");
}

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

function drawSummaryTable(
  doc: PDFKit.PDFDocument,
  pages: PageScoreResult[],
): void {
  const columns = [
    { label: "URL", width: 220 },
    { label: "Балл", width: 45 },
    { label: "Title", width: 55 },
    { label: "Desc", width: 55 },
    { label: "KW", width: 55 },
  ] as const;

  const rowHeight = 18;
  ensureSpace(doc, rowHeight * (pages.length + 2));

  let x = PAGE_MARGIN;
  doc.fontSize(9).fillColor("#333333");

  for (const column of columns) {
    doc.text(column.label, x, doc.y, {
      width: column.width,
      continued: column !== columns[columns.length - 1],
    });
    x += column.width;
  }

  doc.moveDown(0.4);
  const headerBottom = doc.y;
  doc
    .moveTo(PAGE_MARGIN, headerBottom)
    .lineTo(PAGE_MARGIN + CONTENT_WIDTH, headerBottom)
    .strokeColor("#cccccc")
    .stroke();

  for (const page of pages) {
    ensureSpace(doc, rowHeight);
    const rowY = doc.y;
    x = PAGE_MARGIN;

    const values = [
      truncateText(page.url, 70),
      String(page.score),
      formatPercent(page.coverage.title),
      formatPercent(page.coverage.description),
      formatPercent(page.coverage.keywords),
    ];

    for (let index = 0; index < columns.length; index += 1) {
      doc.text(values[index], x, rowY, {
        width: columns[index].width,
        continued: index < columns.length - 1,
      });
      x += columns[index].width;
    }

    doc.moveDown(0.2);
  }

  doc.moveDown(0.8);
}

function drawPageDetails(
  doc: PDFKit.PDFDocument,
  page: PageScoreResult,
  meta: ScoringPageInput,
): void {
  ensureSpace(doc, 80);
  doc.fontSize(12).fillColor("#111111").text(page.url, { underline: true });
  doc.moveDown(0.3);

  doc.fontSize(9).fillColor("#333333");
  doc.text(`Title: ${truncateText(meta.title || "—", 120)}`);
  doc.text(`Description: ${truncateText(meta.description || "—", 120)}`);
  doc.text(`Keywords: ${truncateText(meta.keywords || "—", 120)}`);
  doc.moveDown(0.4);

  doc.fontSize(9).text("Фраза", PAGE_MARGIN, doc.y, {
    width: 220,
    continued: true,
  });
  doc.text("Метки", PAGE_MARGIN + 220, doc.y, {
    width: 80,
    continued: true,
  });
  doc.text("Балл", PAGE_MARGIN + 300, doc.y, { width: 60 });
  doc.moveDown(0.3);

  for (const phrase of page.phrases) {
    ensureSpace(doc, 16);
    const rowY = doc.y;
    doc.text(truncateText(phrase.text, 60), PAGE_MARGIN, rowY, {
      width: 220,
      continued: true,
    });
    doc.text(formatMarks(phrase.marks), PAGE_MARGIN + 220, rowY, {
      width: 80,
      continued: true,
    });
    doc.text(String(phrase.score), PAGE_MARGIN + 300, rowY, { width: 60 });
    doc.moveDown(0.2);
  }

  doc.moveDown(0.8);
}

export function generateAuditReportPdf(input: AuditReportInput): Promise<Buffer> {
  const result = scorePages(input.phrases, input.pages);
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
        Title: "Отчёт аудита meta-тегов",
        Author: "meta-calkulator",
      },
    });

    const chunks: Buffer[] = [];
    doc.on("data", (chunk: Buffer) => chunks.push(chunk));
    doc.on("end", () => resolve(Buffer.concat(chunks)));
    doc.on("error", reject);

    doc.registerFont("Roboto", fontPath);
    doc.font("Roboto");

    doc.fontSize(18).fillColor("#111111").text("Отчёт аудита meta-тегов");
    doc.moveDown(0.4);

    doc.fontSize(10).fillColor("#333333");
    if (input.siteUrl) {
      doc.text(`Сайт: ${input.siteUrl}`);
    }
    doc.text(`Дата: ${generatedAt}`);
    doc.moveDown(0.8);

    doc.fontSize(12).fillColor("#111111").text("Сводка");
    doc.moveDown(0.3);
    doc.fontSize(10).fillColor("#333333");
    doc.text(`Средний балл: ${result.summary.averageScore}`);
    doc.text(`Фраз: ${result.summary.phraseCount}`);
    doc.text(`Страниц: ${result.summary.pageCount}`);
    doc.moveDown(0.8);

    doc.fontSize(12).fillColor("#111111").text("Таблица страниц");
    doc.moveDown(0.4);
    drawSummaryTable(doc, result.pages);

    doc.fontSize(12).fillColor("#111111").text("Детали по страницам");
    doc.moveDown(0.5);

    const metaByUrl = new Map(input.pages.map((page) => [page.url, page]));

    for (const page of result.pages) {
      const meta = metaByUrl.get(page.url);
      if (!meta) {
        continue;
      }
      drawPageDetails(doc, page, meta);
    }

    doc.end();
  });
}
