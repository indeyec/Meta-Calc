import { afterEach, describe, expect, it } from "vitest";
import type { ChecklistAuditResult } from "../../shared/checklist/types";
import { generateChecklistReportPdf } from "./checklist-report";

const sampleResult: ChecklistAuditResult = {
  siteUrl: "https://example.com",
  checkedAt: "2026-07-24T10:00:00.000Z",
  summary: {
    pass: 1,
    fail: 1,
    warning: 0,
    manual: 1,
    total: 3,
  },
  sections: [
    {
      id: "domain",
      title: "Домен и хостинг",
      items: [
        {
          id: "domain-https",
          label: "HTTPS включен",
          status: "pass",
          message: "Сайт отдаётся по HTTPS",
        },
        {
          id: "domain-ssl",
          label: "SSL действующий",
          status: "fail",
          message: "Сертификат недействителен",
        },
        {
          id: "domain-history",
          label: "Проверена история домена",
          status: "manual",
          message: "Требует ручной проверки",
        },
      ],
    },
  ],
};

describe("generateChecklistReportPdf", () => {
  const contactKeys = [
    "REPORT_CONTACT_EMAIL",
    "REPORT_CONTACT_PHONE",
    "REPORT_CONTACT_SITE",
  ] as const;
  const originalContacts = Object.fromEntries(
    contactKeys.map((key) => [key, process.env[key]]),
  );

  afterEach(() => {
    for (const key of contactKeys) {
      const value = originalContacts[key];
      if (value === undefined) {
        delete process.env[key];
      } else {
        process.env[key] = value;
      }
    }
  });

  it("returns a valid PDF buffer with checklist content", async () => {
    const pdf = await generateChecklistReportPdf(sampleResult);

    expect(pdf.subarray(0, 4).toString("utf8")).toBe("%PDF");
    expect(pdf.length).toBeGreaterThan(1000);
  });

  it("generates PDF when contacts env is empty", async () => {
    for (const key of contactKeys) {
      delete process.env[key];
    }

    const pdf = await generateChecklistReportPdf(sampleResult);

    expect(pdf.subarray(0, 4).toString("utf8")).toBe("%PDF");
  });

  it("generates PDF with contact env values", async () => {
    process.env.REPORT_CONTACT_EMAIL = "team@example.com";
    process.env.REPORT_CONTACT_PHONE = "+7 000 000-00-00";
    process.env.REPORT_CONTACT_SITE = "https://meta.example";

    const pdf = await generateChecklistReportPdf(sampleResult);

    expect(pdf.subarray(0, 4).toString("utf8")).toBe("%PDF");
    expect(pdf.length).toBeGreaterThan(1000);
  });
});
