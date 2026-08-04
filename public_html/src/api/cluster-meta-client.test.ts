import { describe, expect, it } from "vitest";
import {
  buildClusterMetaReportPath,
  formatClusterMetaProgressMessage,
} from "./cluster-meta-client";

describe("buildClusterMetaReportPath", () => {
  it("builds cluster-meta-report path with sheet only", () => {
    expect(
      buildClusterMetaReportPath("https://docs.google.com/spreadsheets/d/abc/edit"),
    ).toBe("/cluster-meta-report?sheet=https%3A%2F%2Fdocs.google.com%2Fspreadsheets%2Fd%2Fabc%2Fedit");
  });

  it("includes site when provided", () => {
    expect(
      buildClusterMetaReportPath(
        "https://docs.google.com/spreadsheets/d/abc/edit",
        "https://example.com",
      ),
    ).toBe(
      "/cluster-meta-report?sheet=https%3A%2F%2Fdocs.google.com%2Fspreadsheets%2Fd%2Fabc%2Fedit&site=https%3A%2F%2Fexample.com",
    );
  });

  it("formats progress message with page and cluster counts", () => {
    expect(
      formatClusterMetaProgressMessage({
        message: "Загрузка страниц…",
        pagesAnalyzed: 20,
        pagesTotal: 30,
        clustersMatched: 10,
        clustersTotal: 15,
      }),
    ).toBe("в анализе 20 из 30 страниц. кластеры соотнесены 10 из 15");
  });
});
