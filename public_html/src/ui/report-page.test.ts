import { describe, expect, it } from "vitest";
import {
  renderReportProjectRow,
  renderReportProjectsTable,
} from "./report-page-render";
import { buildToolNavigation } from "./report-tool-links";

describe("report page render", () => {
  it("renders project row with tool links", () => {
    const html = renderReportProjectRow({
      siteUrl: "https://zdorovie-mc.ru/",
      label: "https://zdorovie-mc.ru",
      projectPath: "/project/httpszdorovie-mcru/",
    });

    expect(html).toContain('data-testid="report-row"');
    expect(html).toContain("https://zdorovie-mc.ru");
    expect(html).toContain("SEO-чеклист");
    expect(html).toContain("Meta Calculator");
  });

  it("renders empty state when no projects", () => {
    const html = renderReportProjectsTable([]);
    expect(html).toContain('data-testid="report-empty"');
  });
});

describe("report tool links", () => {
  it("builds checklist url with site query", () => {
    expect(buildToolNavigation("https://example.com", "checklist")).toBe(
      "/checklist?url=https%3A%2F%2Fexample.com",
    );
  });

  it("builds wordstat link without site query", () => {
    expect(buildToolNavigation("https://example.com", "wordstat-minusovka")).toBe(
      "/wordstat-minusovka",
    );
  });
});
