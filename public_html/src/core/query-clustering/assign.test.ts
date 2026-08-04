import { describe, expect, it } from "vitest";
import type { ImportedPhrase, QueryCluster } from "../../../shared/query-clustering/types";
import { assignPhrasesToClusters, assignPhrasesToClustersAsync, reassignPhrase } from "./assign";

const CLUSTERS: QueryCluster[] = [
  {
    id: "c1",
    name: "Диваны",
    seeds: ["купить диван", "угловой диван"],
  },
  {
    id: "c2",
    name: "Кровати",
    seeds: ["купить кровать"],
  },
];

const PHRASES: ImportedPhrase[] = [
  { phrase: "купить диван", frequency: 100, source: "a.csv" },
  { phrase: "купить кровать", frequency: 80, source: "a.csv" },
  { phrase: "диван бесплатно", frequency: 10, source: "a.csv" },
  { phrase: "мебель для гостиной", frequency: 5, source: "a.csv" },
];

describe("assignPhrasesToClusters", () => {
  it("assigns every phrase to the best cluster", () => {
    const result = assignPhrasesToClusters(PHRASES, CLUSTERS, {
      dedupeMode: "sum",
      minusWords: [],
    });

    expect(result.assignments).toHaveLength(4);
    expect(result.assignments.find((item) => item.phrase === "купить диван")?.clusterId).toBe(
      "c1",
    );
    expect(result.assignments.find((item) => item.phrase === "купить кровать")?.clusterId).toBe(
      "c2",
    );
  });

  it("filters minus-words before assignment", () => {
    const result = assignPhrasesToClusters(PHRASES, CLUSTERS, {
      dedupeMode: "sum",
      minusWords: ["бесплатно"],
    });

    expect(result.filteredByMinusWords).toBe(1);
    expect(result.assignments.some((item) => item.phrase.includes("бесплатно"))).toBe(false);
  });

  it("adds intent labels", () => {
    const result = assignPhrasesToClusters(PHRASES, CLUSTERS, {
      dedupeMode: "sum",
      minusWords: [],
    });

    expect(result.assignments[0]?.intent).toBe("commercial");
  });

  it("builds cluster summaries", () => {
    const result = assignPhrasesToClusters(PHRASES, CLUSTERS, {
      dedupeMode: "sum",
      minusWords: ["бесплатно"],
    });

    const sofaSummary = result.summaries.find((item) => item.clusterId === "c1");
    expect(sofaSummary?.phraseCount).toBeGreaterThan(0);
    expect(sofaSummary?.totalFrequency).toBeGreaterThan(0);
  });
});

describe("assignPhrasesToClustersAsync", () => {
  it("matches synchronous assignment results", async () => {
    const sync = assignPhrasesToClusters(PHRASES, CLUSTERS, {
      dedupeMode: "sum",
      minusWords: [],
    });
    const asyncResult = await assignPhrasesToClustersAsync(PHRASES, CLUSTERS, {
      dedupeMode: "sum",
      minusWords: [],
    });

    expect(asyncResult.assignments).toEqual(sync.assignments);
    expect(asyncResult.summaries).toEqual(sync.summaries);
    expect(asyncResult.filteredByMinusWords).toBe(sync.filteredByMinusWords);
  });
});

describe("reassignPhrase", () => {
  it("moves phrase to another cluster", () => {
    const assigned = assignPhrasesToClusters(
      [{ phrase: "купить диван", frequency: 10, source: "a.csv" }],
      CLUSTERS,
      { dedupeMode: "sum", minusWords: [] },
    ).assignments[0];

    const moved = reassignPhrase(assigned, CLUSTERS[1]);

    expect(moved.clusterId).toBe("c2");
    expect(moved.clusterName).toBe("Кровати");
  });
});
