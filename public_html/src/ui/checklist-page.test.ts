import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Window } from "happy-dom";
import { CHECKLIST_SELECTORS, initChecklistPage } from "./checklist-page";

const mockRunChecklistAudit = vi.fn();
const mockDownloadChecklistReport = vi.fn();

vi.mock("../api/checklist-client", () => ({
  ChecklistApiError: class ChecklistApiError extends Error {
    constructor(message: string) {
      super(message);
      this.name = "ChecklistApiError";
    }
  },
  runChecklistAudit: (...args: unknown[]) => mockRunChecklistAudit(...args),
  downloadChecklistReport: (...args: unknown[]) =>
    mockDownloadChecklistReport(...args),
}));

describe("checklist page", () => {
  let window: Window;
  let container: HTMLElement;

  beforeEach(() => {
    window = new Window({
      url: "https://localhost/checklist?url=https%3A%2F%2Fexample.com",
    });
    vi.stubGlobal("window", window);
    vi.stubGlobal("document", window.document);
    container = window.document.createElement("div");
    window.document.body.appendChild(container);

    mockRunChecklistAudit.mockResolvedValue({
      siteUrl: "https://example.com/",
      checkedAt: "2026-01-01T00:00:00.000Z",
      summary: { pass: 10, fail: 2, warning: 5, manual: 20, total: 37 },
      sections: [
        {
          id: "domain",
          title: "Домен и хостинг",
          items: [
            { id: "d1", label: "HTTPS включен", status: "pass" },
            {
              id: "d2",
              label: "История домена",
              status: "manual",
              message: "Требует ручной проверки",
            },
          ],
        },
      ],
    });
    mockDownloadChecklistReport.mockResolvedValue(
      new Blob(["%PDF"], { type: "application/pdf" }),
    );
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    window.close();
    mockRunChecklistAudit.mockReset();
    mockDownloadChecklistReport.mockReset();
  });

  it("renders summary after successful audit", async () => {
    initChecklistPage(container);

    await vi.waitFor(() => {
      const summary = container.querySelector(CHECKLIST_SELECTORS.summary);
      expect(summary?.hasAttribute("hidden")).toBe(false);
      expect(summary?.textContent).toContain("Пройдено");
    });

    expect(mockRunChecklistAudit).toHaveBeenCalledWith("https://example.com");
  });

  it("keeps PDF download button hidden until audit succeeds", async () => {
    window.location.href = "https://localhost/checklist";
    let resolveAudit: ((value: unknown) => void) | undefined;
    mockRunChecklistAudit.mockImplementation(
      () =>
        new Promise((resolve) => {
          resolveAudit = resolve;
        }),
    );

    initChecklistPage(container);

    const siteUrlInput = container.querySelector<HTMLInputElement>(
      CHECKLIST_SELECTORS.siteUrl,
    )!;
    siteUrlInput.value = "https://example.com";
    siteUrlInput.dispatchEvent(new window.Event("input", { bubbles: true }));

    const downloadBtn = container.querySelector<HTMLButtonElement>(
      CHECKLIST_SELECTORS.downloadPdfBtn,
    );
    expect(downloadBtn?.disabled).toBe(true);

    container
      .querySelector<HTMLButtonElement>(CHECKLIST_SELECTORS.runBtn)!
      .click();

    expect(downloadBtn?.disabled).toBe(true);

    resolveAudit?.({
      siteUrl: "https://example.com/",
      checkedAt: "2026-01-01T00:00:00.000Z",
      summary: { pass: 10, fail: 2, warning: 5, manual: 20, total: 37 },
      sections: [],
    });

    await vi.waitFor(() => {
      expect(downloadBtn?.hidden).toBe(false);
      expect(downloadBtn?.disabled).toBe(false);
    });
  });

  it("downloads checklist PDF on button click", async () => {
    const createObjectURL = vi.fn(() => "blob:checklist-pdf");
    const revokeObjectURL = vi.fn();
    vi.stubGlobal("URL", {
      createObjectURL,
      revokeObjectURL,
    });

    initChecklistPage(container);

    const downloadBtn = container.querySelector<HTMLButtonElement>(
      CHECKLIST_SELECTORS.downloadPdfBtn,
    );
    await vi.waitFor(() => {
      expect(downloadBtn?.disabled).toBe(false);
    });

    const clickSpy = vi.fn();
    const originalCreateElement = window.document.createElement.bind(
      window.document,
    );
    vi.spyOn(window.document, "createElement").mockImplementation((tagName) => {
      const el = originalCreateElement(tagName);
      if (tagName.toLowerCase() === "a") {
        el.click = clickSpy;
      }
      return el;
    });

    downloadBtn?.click();

    await vi.waitFor(() => {
      expect(mockDownloadChecklistReport).toHaveBeenCalledOnce();
      expect(createObjectURL).toHaveBeenCalled();
      expect(clickSpy).toHaveBeenCalled();
      expect(revokeObjectURL).toHaveBeenCalledWith("blob:checklist-pdf");
    });
  });

  it("shows error when PDF download fails", async () => {
    const { ChecklistApiError } = await import("../api/checklist-client");
    mockDownloadChecklistReport.mockRejectedValue(
      new ChecklistApiError("PDF недоступен"),
    );

    initChecklistPage(container);

    const downloadBtn = container.querySelector<HTMLButtonElement>(
      CHECKLIST_SELECTORS.downloadPdfBtn,
    );
    await vi.waitFor(() => {
      expect(downloadBtn?.disabled).toBe(false);
    });

    downloadBtn?.click();

    await vi.waitFor(() => {
      const error = container.querySelector(CHECKLIST_SELECTORS.error);
      expect(error?.hasAttribute("hidden")).toBe(false);
      expect(error?.textContent).toContain("PDF недоступен");
    });
  });

  it("keeps run button disabled until url is entered", () => {
    window.location.href = "https://localhost/checklist";
    initChecklistPage(container);

    const runBtn = container.querySelector<HTMLButtonElement>(
      CHECKLIST_SELECTORS.runBtn,
    );
    expect(runBtn?.disabled).toBe(true);
    expect(mockRunChecklistAudit).not.toHaveBeenCalled();
  });

  it("renders affected page URLs in checklist items", async () => {
    mockRunChecklistAudit.mockResolvedValue({
      siteUrl: "https://example.com/",
      checkedAt: "2026-01-01T00:00:00.000Z",
      summary: { pass: 0, fail: 0, warning: 1, manual: 0, total: 1 },
      sections: [
        {
          id: "metadata",
          title: "Метаданные",
          items: [
            {
              id: "m1",
              label: "Длина Title",
              status: "warning",
              message: "Title вне 40–70 символов: 2 стр.",
              affectedUrls: [
                "https://example.com/page-a",
                "https://example.com/page-b",
              ],
            },
          ],
        },
      ],
    });

    window.location.href = "https://localhost/checklist";
    initChecklistPage(container);

    const siteUrlInput = container.querySelector<HTMLInputElement>(
      CHECKLIST_SELECTORS.siteUrl,
    )!;
    siteUrlInput.value = "https://example.com";
    siteUrlInput.dispatchEvent(new window.Event("input", { bubbles: true }));
    container
      .querySelector<HTMLButtonElement>(CHECKLIST_SELECTORS.runBtn)!
      .click();

    await vi.waitFor(() => {
      const sections = container.querySelector(CHECKLIST_SELECTORS.sections);
      expect(sections?.textContent).toContain("Title вне 40–70 символов: 2 стр.");
      expect(sections?.querySelectorAll(".checklist-item__urls a")).toHaveLength(2);
      expect(sections?.innerHTML).toContain("https://example.com/page-a");
      expect(sections?.innerHTML).toContain("https://example.com/page-b");
    });
  });
});
