import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import PDFDocument from "pdfkit";
import type { InternalLinksAuditResult } from "../../shared/internal-links/types";

const fontPath = join(
  dirname(fileURLToPath(import.meta.url)),
  "fonts",
  "Roboto-Regular.ttf",
);

const PAGE_MARGIN = 50;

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

export function generateInternalLinksReportPdf(
  result: InternalLinksAuditResult,
): Promise<Buffer> {
  const generatedAt = new Date(result.checkedAt).toLocaleString("ru-RU");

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
        Title: "Отчёт PageRank и перелинковки",
        Author: "meta-calkulator",
      },
    });

    const chunks: Buffer[] = [];
    doc.on("data", (chunk: Buffer) => chunks.push(chunk));
    doc.on("end", () => resolve(Buffer.concat(chunks)));
    doc.on("error", reject);

    doc.registerFont("Roboto", fontPath);
    doc.font("Roboto");

    doc.fontSize(18).fillColor("#111111").text("PageRank и перелинковка");
    doc.moveDown(0.4);

    doc.fontSize(10).fillColor("#333333");
    doc.text(`Сайт: ${result.siteUrl}`);
    doc.text(`Дата: ${generatedAt}`);
    doc.moveDown(0.8);

    doc.fontSize(12).fillColor("#111111").text("Сводка");
    doc.moveDown(0.3);
    doc.fontSize(10).fillColor("#333333");
    doc.text(`Страниц в графе: ${result.summary.pageCount}`);
    doc.text(`Ссылок: ${result.summary.edgeCount}`);
    doc.text(`Средний PageRank: ${result.summary.averagePageRank}`);
    doc.text(`Целей из таблицы: ${result.summary.clusterTargetCount}`);
    doc.text(`Рекомендаций: ${result.summary.recommendationCount}`);
    doc.moveDown(0.8);

    doc.fontSize(12).fillColor("#111111").text("PageRank страниц");
    doc.moveDown(0.3);

    const topPages = result.pageRanks.slice(0, 15);
    for (const page of topPages) {
      ensureSpace(doc, 18);
      doc
        .fontSize(9)
        .fillColor("#333333")
        .text(
          `${page.normalizedScore} · in ${page.inlinks} / out ${page.outlinks} · ${truncateText(page.url, 90)}`,
        );
    }

    doc.moveDown(0.8);
    doc.fontSize(12).fillColor("#111111").text("Рекомендации ссылок");
    doc.moveDown(0.3);

    for (const recommendation of result.recommendations) {
      ensureSpace(doc, 56);
      doc.fontSize(10).fillColor("#111111").text(
        `${truncateText(recommendation.fromUrl, 70)} → ${truncateText(recommendation.toUrl, 70)}`,
      );
      doc
        .fontSize(9)
        .fillColor("#333333")
        .text(`Анкор: «${truncateText(recommendation.suggestedAnchor, 80)}»`);
      doc.text(
        `PR донора: ${recommendation.fromPageRank} · PR цели: ${recommendation.toPageRank} · Кластер: ${recommendation.clusterName}`,
      );
      doc.text(
        `${recommendation.alreadyLinked ? "Ссылка уже есть" : "Новая ссылка"} · ${recommendation.reason}`,
      );
      doc.moveDown(0.4);
    }

    doc.end();
  });
}
