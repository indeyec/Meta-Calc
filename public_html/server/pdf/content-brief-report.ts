import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import PDFDocument from "pdfkit";
import type { ClusterContentBrief } from "../audit/content-brief";
import type { ContentBriefExportInput } from "../audit/parse-content-brief-export";

const fontPath = join(
  dirname(fileURLToPath(import.meta.url)),
  "fonts",
  "Roboto-Regular.ttf",
);

const PAGE_MARGIN = 50;
const CONTENT_WIDTH = 495;

const META_LENGTH_LABELS = {
  good: "в норме",
  too_short: "короткий",
  too_long: "длинный",
} as const;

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

function drawBriefSection(
  doc: PDFKit.PDFDocument,
  brief: ClusterContentBrief,
): void {
  ensureSpace(doc, 120);
  doc.fontSize(12).fillColor("#111111").text(brief.clusterName);
  doc.moveDown(0.2);
  doc
    .fontSize(9)
    .fillColor("#333333")
    .text(brief.url ? brief.url : "URL не задан", { underline: Boolean(brief.url) });
  doc.moveDown(0.4);

  doc.fontSize(10).fillColor("#111111").text(`Рекомендуемый H1: ${brief.recommendedH1 || "—"}`);
  doc.moveDown(0.3);
  doc
    .fontSize(9)
    .fillColor("#333333")
    .text(
      `Title: ${brief.titleLimits.min}–${brief.titleLimits.max} симв. · Description: ${brief.descriptionLimits.min}–${brief.descriptionLimits.max} симв.`,
    );
  doc.moveDown(0.4);

  doc.fontSize(9).fillColor("#111111").text("Топ фраз:");
  doc.moveDown(0.2);
  brief.topPhrases.forEach((phrase, index) => {
    ensureSpace(doc, 14);
    doc
      .fontSize(9)
      .fillColor("#333333")
      .text(
        `${index + 1}. ${truncateText(phrase.phrase, 80)} — ${formatFrequency(phrase.frequency)}`,
        PAGE_MARGIN + 8,
        doc.y,
        { width: CONTENT_WIDTH - 8 },
      );
    doc.moveDown(0.1);
  });

  doc.moveDown(0.3);
  doc.fontSize(9).fillColor("#111111").text("Текущая meta:");
  doc.moveDown(0.2);

  if (!brief.currentMeta) {
    doc.fontSize(9).fillColor("#333333").text("Недоступна");
    doc.moveDown(0.6);
    return;
  }

  doc.fontSize(9).fillColor("#333333");
  doc.text(`Title: ${truncateText(brief.currentMeta.title || "—", 120)}`);
  doc.text(
    `Title (${brief.currentMeta.titleLength.length} симв.): ${META_LENGTH_LABELS[brief.currentMeta.titleLength.status]}`,
  );
  doc.text(`Description: ${truncateText(brief.currentMeta.description || "—", 120)}`);
  doc.text(
    `Description (${brief.currentMeta.descriptionLength.length} симв.): ${META_LENGTH_LABELS[brief.currentMeta.descriptionLength.status]}`,
  );
  doc.text(`H1: ${truncateText(brief.currentMeta.h1 || "—", 120)}`);
  doc.moveDown(0.6);
}

export function generateContentBriefReportPdf(
  input: ContentBriefExportInput,
): Promise<Buffer> {
  const generatedAt = formatCheckedAt(input.checkedAt);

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
        Title: "Контент-бриф SEO Pipeline",
        Author: "meta-calkulator",
      },
    });

    const chunks: Buffer[] = [];
    doc.on("data", (chunk: Buffer) => chunks.push(chunk));
    doc.on("end", () => resolve(Buffer.concat(chunks)));
    doc.on("error", reject);

    doc.registerFont("Roboto", fontPath);
    doc.font("Roboto");

    doc.fontSize(18).fillColor("#111111").text("Контент-бриф SEO Pipeline");
    doc.moveDown(0.4);

    doc.fontSize(10).fillColor("#333333");
    doc.text(`Сайт: ${input.siteUrl}`);
    doc.text(`Дата: ${generatedAt}`);
    doc.moveDown(0.8);

    doc.fontSize(12).fillColor("#111111").text("Сводка");
    doc.moveDown(0.3);
    doc.fontSize(10).fillColor("#333333");
    doc.text(`Кластеров: ${input.contentBriefs.summary.totalClusters}`);
    doc.text(`С текущей meta: ${input.contentBriefs.summary.withCurrentMeta}`);
    doc.moveDown(0.8);

    doc.fontSize(12).fillColor("#111111").text("Брифы по кластерам");
    doc.moveDown(0.5);

    if (input.contentBriefs.clusters.length === 0) {
      doc.fontSize(10).fillColor("#333333").text("Нет данных для экспорта.");
    } else {
      for (const brief of input.contentBriefs.clusters) {
        drawBriefSection(doc, brief);
      }
    }

    doc.end();
  });
}
