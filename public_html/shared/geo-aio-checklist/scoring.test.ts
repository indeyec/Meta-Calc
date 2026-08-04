import { describe, expect, it } from "vitest";
import {
  buildTotalScore,
  computeScoreSummary,
  gradeFromScore,
  itemEarnedPoints,
  priorityWeight,
} from "./scoring";
import { GEO_AIO_ITEMS } from "./definitions";
import type { GeoAioItemResult } from "./types";

describe("geo-aio scoring", () => {
  it("assigns priority weights P0=3 P1=2 P2=1", () => {
    expect(priorityWeight("P0")).toBe(3);
    expect(priorityWeight("P1")).toBe(2);
    expect(priorityWeight("P2")).toBe(1);
  });

  it("grades by docx thresholds", () => {
    expect(gradeFromScore(71)).toBe("good");
    expect(gradeFromScore(70.9)).toBe("medium");
    expect(gradeFromScore(41)).toBe("medium");
    expect(gradeFromScore(40.9)).toBe("critical");
  });

  it("computes earned points with warning as half", () => {
    expect(itemEarnedPoints("P0", "pass")).toBe(3);
    expect(itemEarnedPoints("P0", "warning")).toBe(1.5);
    expect(itemEarnedPoints("P0", "fail")).toBe(0);
  });

  it("builds total score with manual overrides", () => {
    const items: GeoAioItemResult[] = [
      {
        id: "OFF-01",
        label: "Яндекс Бизнес",
        priority: "P1",
        automation: "manual",
        status: "manual",
        weight: 2,
        earnedPoints: 0,
      },
      {
        id: "TECH-03",
        label: "HTTPS",
        priority: "P0",
        automation: "auto",
        status: "pass",
        weight: 3,
        earnedPoints: 3,
      },
    ];

    const total = buildTotalScore(items, { "OFF-01": true });
    expect(total.earned).toBe(5);
    expect(total.max).toBe(5);
    expect(total.grade).toBe("critical");
  });

  it("max score for all pass matches definitions", () => {
    const summary = computeScoreSummary(
      GEO_AIO_ITEMS.map((item) => ({
        priority: item.priority,
        status: "pass" as const,
        earnedPoints: itemEarnedPoints(item.priority, "pass"),
      })),
    );
    expect(summary.max).toBeGreaterThan(100);
    expect(summary.earned).toBe(summary.max);
    expect(summary.grade).toBe("good");
  });
});
