import { describe, expect, it } from "vitest";
import type { QueryCluster } from "../../../shared/query-clustering/types";
import {
  CLUSTER_TEMPLATE_VERSION,
  exportClusterTemplate,
  importClusterTemplate,
} from "./cluster-template";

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

describe("exportClusterTemplate", () => {
  it("serializes clusters without ids", () => {
    const json = exportClusterTemplate(CLUSTERS);
    const parsed = JSON.parse(json);

    expect(parsed).toEqual({
      version: CLUSTER_TEMPLATE_VERSION,
      clusters: [
        { name: "Диваны", seeds: ["купить диван", "угловой диван"] },
        { name: "Кровати", seeds: ["купить кровать"] },
      ],
    });
  });
});

describe("importClusterTemplate", () => {
  it("imports clusters with generated ids", () => {
    const json = exportClusterTemplate(CLUSTERS);
    const result = importClusterTemplate(json);

    expect(result.errors).toEqual([]);
    expect(result.clusters).toEqual([
      {
        id: "cluster-1",
        name: "Диваны",
        seeds: ["купить диван", "угловой диван"],
      },
      {
        id: "cluster-2",
        name: "Кровати",
        seeds: ["купить кровать"],
      },
    ]);
  });

  it("reports invalid json", () => {
    const result = importClusterTemplate("{");

    expect(result.clusters).toEqual([]);
    expect(result.errors[0]).toMatch(/JSON/);
  });

  it("reports validation errors for malformed clusters", () => {
    const result = importClusterTemplate(
      JSON.stringify({
        version: CLUSTER_TEMPLATE_VERSION,
        clusters: [{ name: "", seeds: "not-array" }],
      }),
    );

    expect(result.clusters).toEqual([]);
    expect(result.errors.length).toBeGreaterThan(0);
  });
});
