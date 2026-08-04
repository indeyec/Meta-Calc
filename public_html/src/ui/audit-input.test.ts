import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { Window } from "happy-dom";
import { renderSiteAuditPageShell } from "./site-audit-render";
import { AUDIT_INPUT_SELECTORS, renderAuditPhrasePreview } from "./audit-input";

describe("audit input preview", () => {
  let window: Window;
  let container: HTMLElement;

  beforeEach(() => {
    window = new Window();
    document.body.innerHTML = "";
    container = document.createElement("div");
    document.body.appendChild(container);
    container.innerHTML = renderSiteAuditPageShell();
  });

  afterEach(() => {
    window.close();
  });

  it("renders sorted phrase preview with formatted frequency", () => {
    renderAuditPhrasePreview(container, [
      { phrase: "купить диван недорого", frequency: 85545 },
      { phrase: "купить диван", frequency: 694225 },
    ]);

    const preview = container.querySelector(AUDIT_INPUT_SELECTORS.auditPhrasePreview);
    const items = preview?.querySelectorAll(".audit-phrase-preview__item");

    expect(preview?.hasAttribute("hidden")).toBe(false);
    expect(items?.[0]?.textContent).toContain("купить диван");
    expect(items?.[0]?.textContent).toContain("694");
  });
});
