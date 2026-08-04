import { describe, expect, it } from "vitest";
import type {
  ClusterSummary,
  PhraseAssignment,
  QueryCluster,
} from "../../../shared/query-clustering/types";
import { parseClustersFromCsv } from "../../../server/sheets/parse-clusters";
import { exportClusteringSheetCsv } from "./export-sheet-csv";

const CLUSTERS: QueryCluster[] = [
  { id: "c1", name: "Диваны", seeds: ["купить диван"] },
  { id: "c2", name: "Кровати", seeds: ["купить кровать"] },
];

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
  {
    phrase: "диван недорого",
    frequency: 50,
    source: "a.csv",
    clusterId: "c1",
    clusterName: "Диваны",
    score: 75,
    intent: "commercial",
    matchedSeed: null,
    isWeakMatch: false,
  },
  {
    phrase: "купить кровать",
    frequency: 80,
    source: "b.csv",
    clusterId: "c2",
    clusterName: "Кровати",
    score: 100,
    intent: "commercial",
    matchedSeed: "купить кровать",
    isWeakMatch: false,
  },
];

const SUMMARIES: ClusterSummary[] = [
  {
    clusterId: "c1",
    clusterName: "Диваны",
    phraseCount: 2,
    totalFrequency: 150,
  },
  {
    clusterId: "c2",
    clusterName: "Кровати",
    phraseCount: 1,
    totalFrequency: 80,
  },
];

describe("exportClusteringSheetCsv", () => {
  it("exports blocks compatible with cluster-meta parser", () => {
    const csv = exportClusteringSheetCsv(ASSIGNMENTS, SUMMARIES, CLUSTERS, {
      clusterUrls: { c1: "https://example.com/divany" },
    });

    const clusters = parseClustersFromCsv(csv);

    expect(clusters).toHaveLength(2);
    expect(clusters[0]).toEqual({
      name: "Диваны",
      url: "https://example.com/divany",
      phrases: [
        { phrase: "Диваны", frequency: 150 },
        { phrase: "купить диван", frequency: 100 },
        { phrase: "диван недорого", frequency: 50 },
      ],
    });
    expect(clusters[1]?.url).toBeNull();
  });

  it("escapes phrases with commas", () => {
    const csv = exportClusteringSheetCsv(
      [
        {
          ...ASSIGNMENTS[0],
          phrase: "купить диван, угловой",
        },
      ],
      [
        {
          clusterId: "c1",
          clusterName: "Диваны",
          phraseCount: 1,
          totalFrequency: 100,
        },
      ],
      [CLUSTERS[0]],
    );

    expect(csv).toContain('"купить диван, угловой"');
    expect(parseClustersFromCsv(csv)[0]?.phrases[1]?.phrase).toBe("купить диван, угловой");
  });

  it("skips empty clusters", () => {
    const csv = exportClusteringSheetCsv(
      ASSIGNMENTS.filter((item) => item.clusterId === "c1"),
      SUMMARIES,
      CLUSTERS,
    );

    expect(parseClustersFromCsv(csv)).toHaveLength(1);
  });
});
