import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { Window } from "happy-dom";
import { initApp } from "./app";
import { SELECTORS } from "./layout";
import { APP_STYLES } from "./styles";

function calculate(container: HTMLElement, window: Window, text: string): void {
  const textarea = container.querySelector<HTMLTextAreaElement>(
    SELECTORS.textarea,
  );
  const calculateBtn = container.querySelector<HTMLButtonElement>(
    SELECTORS.calculateBtn,
  );

  textarea!.value = text;
  textarea!.dispatchEvent(new window.Event("input", { bubbles: true }));
  calculateBtn!.click();
}

describe("UI styles", () => {
  let window: Window;
  let container: HTMLElement;

  beforeEach(() => {
    window = new Window();
    document.body.innerHTML = "";
    container = document.createElement("div");
    document.body.appendChild(container);
  });

  afterEach(() => {
    window.close();
  });

  it("injects app stylesheet on init", () => {
    initApp(container);

    const style = document.head.querySelector('[data-testid="app-styles"]');
    expect(style).not.toBeNull();
    expect(style?.textContent).toContain(".mark-t");
    expect(style?.textContent).toContain(".mark-d");
    expect(style?.textContent).toContain(".keyword-highlight");
  });

  it("styles mark-t as green and mark-d as blue", () => {
    initApp(container);

    const title = container.querySelector<HTMLInputElement>(SELECTORS.metaTitle);
    const description = container.querySelector<HTMLTextAreaElement>(
      SELECTORS.metaDescription,
    );

    title!.value = "диван";
    description!.value = "диван";

    calculate(container, window, "диван");

    const markT = container.querySelector('[data-testid="mark-t"]');
    const markD = container.querySelector('[data-testid="mark-d"]');

    expect(markT).not.toBeNull();
    expect(markD).not.toBeNull();

    const tStyle = window.getComputedStyle(markT!);
    const dStyle = window.getComputedStyle(markD!);

    expect(tStyle.backgroundColor).toBe("#228b22");
    expect(dStyle.backgroundColor).toBe("#1e90ff");
  });

  it("styles selected keyword phrase with primary-soft background", () => {
    initApp(container);

    const keywords = container.querySelector<HTMLInputElement>(
      SELECTORS.metaKeywords,
    );
    keywords!.value = "диван";

    calculate(container, window, "диван");

    const row = container.querySelector('[data-testid="left-phrase-row"]');
    expect(row).not.toBeNull();
    expect(row?.classList.contains("keyword-highlight")).toBe(true);
    expect(row?.classList.contains("phrase-row--selected")).toBe(true);

    const rowStyle = window.getComputedStyle(row!);
    expect(rowStyle.backgroundColor).toBe("#dbeafe");
  });

  it("includes responsive rule for stacked columns", () => {
    expect(APP_STYLES).toContain("@media");
    expect(APP_STYLES).toMatch(/max-width:\s*640px/);
    expect(APP_STYLES).toContain("grid-template-columns: 1fr");
  });

  it("defines grid layout for columns in base styles", () => {
    expect(APP_STYLES).toMatch(/\.columns\s*\{[^}]*display:\s*grid/);
  });
});
