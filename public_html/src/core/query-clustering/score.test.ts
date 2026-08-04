import { describe, expect, it } from "vitest";
import type { QueryCluster } from "../../../shared/query-clustering/types";
import {
  SCORE_EXACT,
  SCORE_SUBSTRING,
  scorePhraseAgainstCluster,
  scorePhraseAgainstClusters,
} from "./score";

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

describe("scorePhraseAgainstCluster", () => {
  it("returns exact score for seed match", () => {
    const result = scorePhraseAgainstCluster(
      "купить диван",
      CLUSTERS[0],
      ["купить диван", "купить кровать"],
      new Map(),
    );

    expect(result.score).toBe(SCORE_EXACT);
    expect(result.matchedSeed).toBe("купить диван");
  });

  it("returns substring score for partial match", () => {
    const result = scorePhraseAgainstCluster(
      "угловой диван недорого",
      CLUSTERS[0],
      ["угловой диван недорого"],
      new Map(),
    );

    expect(result.score).toBe(SCORE_SUBSTRING);
  });
});

describe("scorePhraseAgainstClusters", () => {
  it("picks sofa cluster for sofa phrase", () => {
    const scores = scorePhraseAgainstClusters("купить диван", CLUSTERS, [
      "купить диван",
      "купить кровать",
    ]);

    expect(scores[0]?.clusterId).toBe("c1");
    expect(scores[0]?.score).toBeGreaterThan(scores[1]?.score ?? 0);
  });
});
