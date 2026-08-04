import * as XLSX from "xlsx";
import type { ClusterContentBrief } from "./content-brief";
import type { ContentBriefExportInput } from "./parse-content-brief-export";

const META_LENGTH_LABELS = {
  good: "В норме",
  too_short: "Короткий",
  too_long: "Длинный",
} as const;

function formatFrequency(value: number | null): string | number {
  return value === null ? "" : value;
}

function buildSummaryRows(
  clusters: ClusterContentBrief[],
): Array<Record<string, string | number>> {
  return clusters.map((brief) => {
    const currentMeta = brief.currentMeta;

    return {
      Кластер: brief.clusterName,
      URL: brief.url ?? "",
      "Рекомендуемый H1": brief.recommendedH1,
      "Title (мин–макс)": `${brief.titleLimits.min}–${brief.titleLimits.max}`,
      "Description (мин–макс)": `${brief.descriptionLimits.min}–${brief.descriptionLimits.max}`,
      "Текущий title": currentMeta?.title ?? "",
      "Title, симв.": currentMeta?.titleLength.length ?? "",
      "Title, статус": currentMeta
        ? META_LENGTH_LABELS[currentMeta.titleLength.status]
        : "",
      "Текущий description": currentMeta?.description ?? "",
      "Description, симв.": currentMeta?.descriptionLength.length ?? "",
      "Description, статус": currentMeta
        ? META_LENGTH_LABELS[currentMeta.descriptionLength.status]
        : "",
      "Текущий H1": currentMeta?.h1 ?? "",
      "Топ фраз": brief.topPhrases.length,
    };
  });
}

function buildPhraseRows(
  clusters: ClusterContentBrief[],
): Array<Record<string, string | number>> {
  const rows: Array<Record<string, string | number>> = [];

  for (const brief of clusters) {
    brief.topPhrases.forEach((phrase, index) => {
      rows.push({
        Кластер: brief.clusterName,
        Позиция: index + 1,
        Запрос: phrase.phrase,
        Частотность: formatFrequency(phrase.frequency),
      });
    });
  }

  return rows;
}

export function buildContentBriefWorkbook(
  input: ContentBriefExportInput,
): XLSX.WorkBook {
  const workbook = XLSX.utils.book_new();
  const { clusters } = input.contentBriefs;

  XLSX.utils.book_append_sheet(
    workbook,
    XLSX.utils.json_to_sheet([
      {
        Сайт: input.siteUrl,
        Дата: input.checkedAt,
        Кластеров: input.contentBriefs.summary.totalClusters,
        "С текущей meta": input.contentBriefs.summary.withCurrentMeta,
      },
    ]),
    "Инфо",
  );
  XLSX.utils.book_append_sheet(
    workbook,
    XLSX.utils.json_to_sheet(buildSummaryRows(clusters)),
    "Брифы",
  );
  XLSX.utils.book_append_sheet(
    workbook,
    XLSX.utils.json_to_sheet(buildPhraseRows(clusters)),
    "Фразы",
  );

  return workbook;
}

export function exportContentBriefXlsx(input: ContentBriefExportInput): Buffer {
  const workbook = buildContentBriefWorkbook(input);
  return XLSX.write(workbook, { bookType: "xlsx", type: "buffer" }) as Buffer;
}
