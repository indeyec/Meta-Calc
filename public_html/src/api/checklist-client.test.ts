import { afterEach, describe, expect, it, vi } from "vitest";
import { downloadChecklistReport } from "./checklist-client";

describe("checklist-client", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("downloads checklist PDF blob", async () => {
    const blob = new Blob(["%PDF-checklist"], { type: "application/pdf" });
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      headers: { get: () => "application/pdf" },
      blob: async () => blob,
    });
    vi.stubGlobal("fetch", fetchMock);

    const result = await downloadChecklistReport({
      siteUrl: "https://example.com/",
      checkedAt: "2026-01-01T00:00:00.000Z",
      summary: { pass: 1, fail: 0, warning: 0, manual: 0, total: 1 },
      sections: [],
    });

    expect(result).toBe(blob);
    expect(fetchMock).toHaveBeenCalledWith(
      expect.stringContaining("/api/audit/checklist-report"),
      expect.objectContaining({ method: "POST" }),
    );
  });
});
