import { describe, expect, it } from "vitest";
import { generateAuditReportPdf } from "./report";

describe("generateAuditReportPdf", () => {
  it("returns a valid PDF buffer with Cyrillic content", async () => {
    const pdf = await generateAuditReportPdf({
      siteUrl: "https://example.com",
      phrases: ["диван", "цена"],
      pages: [
        {
          url: "https://example.com/",
          title: "Купить диваны",
          description: "Низкие цены",
          keywords: "мебель",
        },
      ],
    });

    expect(pdf.subarray(0, 4).toString("utf8")).toBe("%PDF");
    expect(pdf.length).toBeGreaterThan(1000);
  });

  it("generates report without siteUrl", async () => {
    const pdf = await generateAuditReportPdf({
      phrases: ["стол"],
      pages: [
        {
          url: "https://example.com/catalog",
          title: "Каталог",
          description: "Мебель",
          keywords: "",
        },
      ],
    });

    expect(pdf.subarray(0, 4).toString("utf8")).toBe("%PDF");
  });
});
