import * as XLSX from "xlsx";
import type {
  ClusterSummary,
  PhraseAssignment,
} from "../../../shared/query-clustering/types";

export type ExportXlsxOptions = {
  includeClusterSheets?: boolean;
};

const INTENT_LABELS: Record<PhraseAssignment["intent"], string> = {
  commercial: "Коммерческий",
  informational: "Информационный",
  navigational: "Навигационный",
};

function buildSummaryRows(summaries: ClusterSummary[]): Array<Record<string, string | number>> {
  return summaries.map((summary) => ({
    Кластер: summary.clusterName,
    "Кол-во запросов": summary.phraseCount,
    "Сумма частотности": summary.totalFrequency,
  }));
}

function buildAssignmentRows(assignments: PhraseAssignment[]): Array<Record<string, string | number>> {
  return assignments.map((assignment) => ({
    Запрос: assignment.phrase,
    Частотность: assignment.frequency ?? "",
    Кластер: assignment.clusterName,
    Score: assignment.score,
    Интент: INTENT_LABELS[assignment.intent],
    Источник: assignment.source,
    Seed: assignment.matchedSeed ?? "",
    "Слабое совпадение": assignment.isWeakMatch ? "Да" : "Нет",
  }));
}

function sanitizeSheetName(name: string): string {
  const cleaned = name.replace(/[\\/?*[\]:]/g, " ").trim().slice(0, 31);
  return cleaned.length > 0 ? cleaned : "Кластер";
}

function uniqueSheetName(baseName: string, usedNames: Set<string>): string {
  let candidate = sanitizeSheetName(baseName);
  let suffix = 2;

  while (usedNames.has(candidate)) {
    const trimmed = sanitizeSheetName(baseName).slice(0, 28);
    candidate = `${trimmed} ${suffix}`;
    suffix += 1;
  }

  usedNames.add(candidate);
  return candidate;
}

/**
 * Builds an XLSX workbook with summary and assignment sheets.
 */
export function buildClusteringWorkbook(
  assignments: PhraseAssignment[],
  summaries: ClusterSummary[],
  options: ExportXlsxOptions = {},
): XLSX.WorkBook {
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(
    workbook,
    XLSX.utils.json_to_sheet(buildSummaryRows(summaries)),
    "Сводка",
  );
  XLSX.utils.book_append_sheet(
    workbook,
    XLSX.utils.json_to_sheet(buildAssignmentRows(assignments)),
    "Запросы",
  );

  if (options.includeClusterSheets) {
    const usedNames = new Set(workbook.SheetNames);

    for (const summary of summaries) {
      if (summary.phraseCount === 0) {
        continue;
      }

      const clusterAssignments = assignments.filter(
        (item) => item.clusterId === summary.clusterId,
      );
      const sheetName = uniqueSheetName(summary.clusterName, usedNames);
      XLSX.utils.book_append_sheet(
        workbook,
        XLSX.utils.json_to_sheet(buildAssignmentRows(clusterAssignments)),
        sheetName,
      );
    }
  }

  return workbook;
}

/**
 * Serializes clustering results to an XLSX file buffer.
 */
export function exportClusteringXlsx(
  assignments: PhraseAssignment[],
  summaries: ClusterSummary[],
  options: ExportXlsxOptions = {},
): ArrayBuffer {
  const workbook = buildClusteringWorkbook(assignments, summaries, options);
  return XLSX.write(workbook, { bookType: "xlsx", type: "array" });
}
