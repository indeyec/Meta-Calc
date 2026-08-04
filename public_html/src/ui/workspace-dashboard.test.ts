import { describe, expect, it } from "vitest";
import type { WorkspaceProjectData } from "../../shared/workspace/types";
import { computeWorkspaceDashboardMetrics } from "./workspace-dashboard";

const emptyData = (): WorkspaceProjectData => ({
  siteUrl: "",
  calculatorPhraseText: "",
  auditPhraseText: "",
  metaTitle: "",
  metaDescription: "",
  metaKeywords: "",
});

describe("workspace-dashboard", () => {
  it("returns null coverage when calculator phrases are empty", () => {
    const metrics = computeWorkspaceDashboardMetrics(emptyData());

    expect(metrics.calculatorPhraseCount).toBe(0);
    expect(metrics.uniqueWordCount).toBe(0);
    expect(metrics.auditPhraseCount).toBe(0);
    expect(metrics.titleCoverage).toBeNull();
    expect(metrics.descriptionCoverage).toBeNull();
  });

  it("counts calculator and audit phrases", () => {
    const metrics = computeWorkspaceDashboardMetrics({
      ...emptyData(),
      calculatorPhraseText: "купить диван\nдиван недорого",
      auditPhraseText: "купить диван\t100\nмебель\t50",
    });

    expect(metrics.calculatorPhraseCount).toBe(2);
    expect(metrics.uniqueWordCount).toBe(3);
    expect(metrics.auditPhraseCount).toBe(2);
  });

  it("computes title and description coverage from phrase marks", () => {
    const metrics = computeWorkspaceDashboardMetrics({
      ...emptyData(),
      calculatorPhraseText: "диван\nкупить",
      metaTitle: "Купить диван",
      metaDescription: "диван",
    });

    expect(metrics.titleCoverage).toBe(1);
    expect(metrics.descriptionCoverage).toBe(0.5);
  });
});
