import { performance } from "node:perf_hooks";
import { describe, expect, it } from "vitest";
import { assignPhrasesToClusters } from "./assign";

describe("assignPhrasesToClusters performance", () => {
  it("assigns 3000 phrases within a reasonable time budget", () => {
    const phrases = Array.from({ length: 3000 }, (_, index) => ({
      phrase: `купить диван ${index}`,
      frequency: 100 - (index % 100),
      source: "test.csv",
    }));

    const clusters = [
      {
        id: "cluster-1",
        name: "Кластер 1",
        seeds: ["купить диван"],
      },
    ];

    const started = performance.now();
    const result = assignPhrasesToClusters(phrases, clusters, {
      dedupeMode: "sum",
      minusWords: [],
      weakScoreThreshold: 35,
    });
    const elapsed = performance.now() - started;

    expect(result.assignments).toHaveLength(3000);
    // Headroom for slower CI / dev machines (smoke guard, not a hard SLA).
    expect(elapsed).toBeLessThan(5000);
  });
});
