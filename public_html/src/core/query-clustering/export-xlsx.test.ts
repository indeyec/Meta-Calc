import { describe, expect, it } from "vitest";
import * as XLSX from "xlsx";
import type {
  ClusterSummary,
  PhraseAssignment,
} from "../../../shared/query-clustering/types";
import { buildClusteringWorkbook, exportClusteringXlsx } from "./export-xlsx";

const ASSIGNMENTS: PhraseAssignment[] = [
  {
    phrase: "купить диван",
    frequency: 100,
    source: "a.csv",
    clusterId: "c1",
    clusterName: "Диваны",
    score: 100,
    intent: "commercial",
    matchedSeed: "купить диван",
    isWeakMatch: false,
  },
];

const SUMMARIES: ClusterSummary[] = [
  {
    clusterId: "c1",
    clusterName: "Диваны",
    phraseCount: 1,
    totalFrequency: 100,
  },
  {
    clusterId: "c2",
    clusterName: "Кровати",
    phraseCount: 0,
    totalFrequency: 0,
  },
];

describe("buildClusteringWorkbook", () => {
  it("creates summary and assignments sheets", () => {
    const workbook = buildClusteringWorkbook(ASSIGNMENTS, SUMMARIES);

    expect(workbook.SheetNames).toEqual(["Сводка", "Запросы"]);
  });

  it("adds per-cluster sheets when requested", () => {
    const workbook = buildClusteringWorkbook(ASSIGNMENTS, SUMMARIES, {
      includeClusterSheets: true,
    });

    expect(workbook.SheetNames).toEqual(["Сводка", "Запросы", "Диваны"]);
  });
});

describe("exportClusteringXlsx", () => {
  it("returns a readable xlsx buffer", () => {
    const buffer = exportClusteringXlsx(ASSIGNMENTS, SUMMARIES);
    const workbook = XLSX.read(buffer, { type: "array" });

    expect(workbook.SheetNames).toContain("Сводка");
    expect(workbook.SheetNames).toContain("Запросы");

    const summarySheet = workbook.Sheets["Сводка"];
    const rows = XLSX.utils.sheet_to_json<Record<string, string | number>>(summarySheet);
    expect(rows[0]).toMatchObject({
      Кластер: "Диваны",
      "Кол-во запросов": 1,
      "Сумма частотности": 100,
    });
  });
});
