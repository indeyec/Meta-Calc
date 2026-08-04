import { describe, expect, it } from "vitest";
import { computePageRank } from "./pagerank";

describe("computePageRank", () => {
  it("returns equal scores for isolated pages", () => {
    const result = computePageRank({
      pages: ["https://example.com/a", "https://example.com/b"],
      edges: [],
    });

    expect(result.scores.get("https://example.com/a")).toBeCloseTo(0.5, 5);
    expect(result.scores.get("https://example.com/b")).toBeCloseTo(0.5, 5);
  });

  it("ranks linked target higher than source in simple chain", () => {
    const pages = ["https://example.com/a", "https://example.com/b"];
    const edges = [{ source: "https://example.com/a", target: "https://example.com/b" }];

    const result = computePageRank({ pages, edges });

    const scoreA = result.scores.get("https://example.com/a") ?? 0;
    const scoreB = result.scores.get("https://example.com/b") ?? 0;
    expect(scoreB).toBeGreaterThan(scoreA);
  });

  it("gives hub page higher rank when many pages link to it", () => {
    const pages = [
      "https://example.com/hub",
      "https://example.com/p1",
      "https://example.com/p2",
      "https://example.com/p3",
    ];
    const edges = [
      { source: "https://example.com/p1", target: "https://example.com/hub" },
      { source: "https://example.com/p2", target: "https://example.com/hub" },
      { source: "https://example.com/p3", target: "https://example.com/hub" },
      { source: "https://example.com/hub", target: "https://example.com/p1" },
    ];

    const result = computePageRank({ pages, edges });
    const hubScore = result.scores.get("https://example.com/hub") ?? 0;
    const p2Score = result.scores.get("https://example.com/p2") ?? 0;

    expect(hubScore).toBeGreaterThan(p2Score);
  });

  it("normalizes scores to 0-100 range", () => {
    const result = computePageRank({
      pages: ["https://example.com/a", "https://example.com/b"],
      edges: [{ source: "https://example.com/a", target: "https://example.com/b" }],
    });

    const normalizedA = result.normalizedScores.get("https://example.com/a") ?? 0;
    const normalizedB = result.normalizedScores.get("https://example.com/b") ?? 0;

    expect(normalizedA).toBeGreaterThanOrEqual(0);
    expect(normalizedB).toBeGreaterThanOrEqual(0);
    expect(normalizedA).toBeLessThanOrEqual(100);
    expect(normalizedB).toBeLessThanOrEqual(100);
    expect(normalizedB).toBeGreaterThan(normalizedA);
  });
});
