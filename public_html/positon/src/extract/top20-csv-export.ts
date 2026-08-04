import type { ProjectParamsResult } from "../api/types.js";
import { isInTop20 } from "./position-status.js";

export type Top20CsvSearcher = "yandex" | "google";

/** Fixed A1 cell for all TOP20 CSV exports (B1 = report date). */
export const TOP20_CSV_GROUP_HEADER = "Группа \"Арлекин\" / Хабаровск";

const MONTH_ABBR = [
  "jan",
  "feb",
  "mar",
  "apr",
  "may",
  "jun",
  "jul",
  "aug",
  "sep",
  "oct",
  "nov",
  "dec",
] as const;

function escapeCsvSemicolonField(value: string): string {
  if (/[;\n\r"]/.test(value)) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

function formatCsvSemicolonRow(cells: string[]): string {
  return cells.map(escapeCsvSemicolonField).join(";");
}

export function formatTop20CsvReportDate(dateStr: string): string {
  const match = dateStr.match(/^(\d{2})\.(\d{2})\.(\d{4})$/);
  if (!match) {
    return dateStr;
  }
  const day = match[1];
  const month = Number.parseInt(match[2], 10);
  const abbr = MONTH_ABBR[month - 1];
  return abbr ? `${day} ${abbr}` : dateStr;
}

function isSearcherOfType(name: string, searcherType: Top20CsvSearcher): boolean {
  if (searcherType === "yandex") {
    return /yandex/i.test(name);
  }
  return /google/i.test(name);
}

function getBestTop20Position(
  lastArr: number[],
  searcherIndices: number[],
): number | null {
  let best: number | null = null;
  for (const index of searcherIndices) {
    const pos = lastArr[index] ?? -1;
    if (isInTop20(pos) && (best === null || pos < best)) {
      best = pos;
    }
  }
  return best;
}

export function buildTop20CsvFromProjectParams(
  data: ProjectParamsResult,
  searcherType: Top20CsvSearcher,
): string {
  const reportDate = formatTop20CsvReportDate(data.DateLastCheck);
  const blocks: string[] = [];

  for (const group of data.Groups ?? []) {
    const searcherIndices = (group.Searchers ?? [])
      .map((name, index) => ({ index, name }))
      .filter(({ name }) => isSearcherOfType(name, searcherType))
      .map(({ index }) => index);

    if (searcherIndices.length === 0) {
      continue;
    }

    const phraseRows: Array<{ phrase: string; position: number }> = [];

    for (const phrase of group.Phrases ?? []) {
      const lastArr = phrase.PositionsLast?.BySearchers ?? [];
      const position = getBestTop20Position(lastArr, searcherIndices);
      if (position !== null) {
        phraseRows.push({ phrase: phrase.Name, position });
      }
    }

    if (phraseRows.length === 0) {
      continue;
    }

    phraseRows.sort(
      (a, b) => a.position - b.position || a.phrase.localeCompare(b.phrase, "ru"),
    );

    const section = [
      formatCsvSemicolonRow([TOP20_CSV_GROUP_HEADER, reportDate]),
      ...phraseRows.map((row) =>
        formatCsvSemicolonRow([row.phrase, String(row.position)]),
      ),
    ];

    blocks.push(section.join("\n"));
  }

  return blocks.join("\n\n");
}

export function buildTop20CsvFilename(
  projectName: string,
  searcherType: Top20CsvSearcher,
  reportDate: string,
): string {
  const safeName = projectName
    .replace(/[^\w\u0400-\u04FF.-]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .slice(0, 40);
  const safeDate = reportDate.replace(/\./g, "-");
  const prefix = searcherType === "yandex" ? "yandex" : "google";
  const base = safeName || "project";
  return `${prefix}-${base}-${safeDate}.csv`;
}
