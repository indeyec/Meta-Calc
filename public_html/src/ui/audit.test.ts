import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { Window } from "happy-dom";
import {
  AUDIT_SELECTORS,
  renderAuditSummary,
  renderAuditTable,
  setAuditError,
} from "./audit";

function renderAuditFixture(container: HTMLElement): void {
  container.innerHTML = `
    <div data-testid="audit-summary" class="audit-summary" hidden></div>
    <div data-testid="audit-table" class="audit-table-wrap" hidden></div>
    <p data-testid="audit-error" class="audit-error" hidden role="alert"></p>
  `;
}

describe("audit UI", () => {
  let window: Window;
  let container: HTMLElement;

  beforeEach(() => {
    window = new Window();
    document.body.innerHTML = "";
    container = document.createElement("div");
    document.body.appendChild(container);
    renderAuditFixture(container);
  });

  afterEach(() => {
    window.close();
  });

  it("renders audit summary and table", () => {
    renderAuditSummary(container, {
      averageScore: 50,
      phraseCount: 2,
      pageCount: 1,
    });

    renderAuditTable(container, [
      {
        url: "https://example.com/",
        score: 50,
        coverage: { title: 0.5, description: 0.5, keywords: 0 },
        phrases: [],
      },
    ]);

    const summary = container.querySelector(AUDIT_SELECTORS.auditSummary);
    const table = container.querySelector(".audit-table");

    expect(summary?.textContent).toContain("50");
    expect(table?.querySelectorAll("tbody tr")).toHaveLength(1);
  });

  it("shows audit error message", () => {
    setAuditError(container, "Ошибка аудита");

    const error = container.querySelector<HTMLElement>(AUDIT_SELECTORS.auditError);
    expect(error?.hidden).toBe(false);
    expect(error?.textContent).toBe("Ошибка аудита");
  });
});
