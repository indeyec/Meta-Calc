import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Window } from "happy-dom";
import { initApp } from "./app";
import {
  WORKSPACE_PICKER_SELECTORS,
} from "./workspace-picker";
import {
  WORKSPACE_DASHBOARD_SELECTORS,
} from "./workspace-dashboard";
import {
  exportWorkspaceProjectJson,
} from "./workspace-export";
import { WORKSPACE_STORAGE_KEY } from "./workspace-store";

describe("workspace picker in app", () => {
  let window: Window;
  let container: HTMLElement;

  beforeEach(() => {
    window = new Window();
    vi.stubGlobal("window", window);
    vi.stubGlobal("document", window.document);
    vi.stubGlobal("localStorage", window.localStorage);
    window.localStorage.clear();
    container = window.document.createElement("div");
    window.document.body.appendChild(container);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    window.close();
    localStorage.clear();
  });

  it("creates default project and autosaves phrase input", async () => {
    vi.useFakeTimers();
    initApp(container);

    const select = container.querySelector<HTMLSelectElement>(
      WORKSPACE_PICKER_SELECTORS.select,
    )!;
    expect(select.options.length).toBeGreaterThan(0);

    const textarea = container.querySelector<HTMLTextAreaElement>(
      '[data-testid="phrase-input"]',
    )!;
    textarea.value = "купить диван";
    textarea.dispatchEvent(new window.Event("input", { bubbles: true }));

    vi.advanceTimersByTime(500);

    const raw = window.localStorage.getItem(WORKSPACE_STORAGE_KEY);
    expect(raw).not.toBeNull();
    expect(raw).toContain("купить диван");
    vi.useRealTimers();
  });

  it("switches projects and loads fields", () => {
    initApp(container);

    container
      .querySelector<HTMLButtonElement>(WORKSPACE_PICKER_SELECTORS.newBtn)!
      .click();

    const textarea = container.querySelector<HTMLTextAreaElement>(
      '[data-testid="phrase-input"]',
    )!;
    textarea.value = "второй проект";
    textarea.dispatchEvent(new window.Event("input", { bubbles: true }));

    const select = container.querySelector<HTMLSelectElement>(
      WORKSPACE_PICKER_SELECTORS.select,
    )!;
    const firstId = select.options[0].value;
    select.value = firstId;
    select.dispatchEvent(new window.Event("change", { bubbles: true }));

    expect(textarea.value).not.toBe("второй проект");
  });

  it("exports current project as JSON file", () => {
    initApp(container);

    const createObjectURL = vi.fn(() => "blob:workspace-project");
    const revokeObjectURL = vi.fn();
    vi.stubGlobal("URL", { createObjectURL, revokeObjectURL });

    const click = vi.fn();
    const originalCreateElement = window.document.createElement.bind(window.document);
    vi.spyOn(window.document, "createElement").mockImplementation((tagName: string) => {
      if (tagName === "a") {
        return { click } as HTMLAnchorElement;
      }
      return originalCreateElement(tagName);
    });

    const textarea = container.querySelector<HTMLTextAreaElement>(
      '[data-testid="phrase-input"]',
    )!;
    textarea.value = "экспорт фраза";
    textarea.dispatchEvent(new window.Event("input", { bubbles: true }));

    container
      .querySelector<HTMLButtonElement>(WORKSPACE_PICKER_SELECTORS.exportBtn)!
      .click();

    expect(createObjectURL).toHaveBeenCalled();
    expect(click).toHaveBeenCalled();

    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it("imports project from JSON file and loads fields", async () => {
    initApp(container);

    const importJson = exportWorkspaceProjectJson({
      id: "imported-id",
      name: "Импорт",
      createdAt: "2026-07-27T00:00:00.000Z",
      updatedAt: "2026-07-27T00:00:00.000Z",
      siteUrl: "https://imported.example",
      calculatorPhraseText: "импорт фраза",
      auditPhraseText: "",
      metaTitle: "Import title",
      metaDescription: "",
      metaKeywords: "",
    });

    const file = new window.File([importJson], "workspace-import.json", {
      type: "application/json",
    });
    const input = container.querySelector<HTMLInputElement>(
      WORKSPACE_PICKER_SELECTORS.importInput,
    )!;
    Object.defineProperty(input, "files", { value: [file] });

    input.dispatchEvent(new window.Event("change", { bubbles: true }));
    await Promise.resolve();

    const select = container.querySelector<HTMLSelectElement>(
      WORKSPACE_PICKER_SELECTORS.select,
    )!;
    const optionLabels = Array.from(select.options).map((option) => option.textContent);
    expect(optionLabels).toContain("Импорт");

    const textarea = container.querySelector<HTMLTextAreaElement>(
      '[data-testid="phrase-input"]',
    )!;
    expect(textarea.value).toBe("импорт фраза");

    const raw = window.localStorage.getItem(WORKSPACE_STORAGE_KEY);
    expect(raw).toContain("импорт фраза");
  });

  it("shows error when import JSON is invalid", async () => {
    initApp(container);

    const file = new window.File(["{"], "broken.json", { type: "application/json" });
    const input = container.querySelector<HTMLInputElement>(
      WORKSPACE_PICKER_SELECTORS.importInput,
    )!;
    Object.defineProperty(input, "files", { value: [file] });

    input.dispatchEvent(new window.Event("change", { bubbles: true }));
    await Promise.resolve();

    const feedback = container.querySelector<HTMLElement>(
      WORKSPACE_PICKER_SELECTORS.feedback,
    )!;
    expect(feedback.hidden).toBe(false);
    expect(feedback.textContent).toContain("Некорректный JSON");
    expect(feedback.classList.contains("workspace-picker__feedback--error")).toBe(true);
  });

  it("updates dashboard metrics when phrases and meta change", () => {
    initApp(container);

    const textarea = container.querySelector<HTMLTextAreaElement>(
      '[data-testid="phrase-input"]',
    )!;
    textarea.value = "диван\nкупить";
    textarea.dispatchEvent(new window.Event("input", { bubbles: true }));

    const title = container.querySelector<HTMLInputElement>(
      '[data-testid="meta-title"]',
    )!;
    title.value = "Купить диван";
    title.dispatchEvent(new window.Event("input", { bubbles: true }));

    const calculatorCount = container.querySelector<HTMLElement>(
      '[data-testid="workspace-dashboard-calculator-count"]',
    )!;
    const titleCoverage = container.querySelector<HTMLElement>(
      '[data-testid="workspace-dashboard-title-coverage"]',
    )!;
    const descriptionCoverage = container.querySelector<HTMLElement>(
      '[data-testid="workspace-dashboard-description-coverage"]',
    )!;

    expect(calculatorCount.textContent).toBe("2");
    expect(titleCoverage.textContent).toBe("100%");
    expect(descriptionCoverage.textContent).toBe("0%");

    const dashboard = container.querySelector<HTMLElement>(
      WORKSPACE_DASHBOARD_SELECTORS.root,
    );
    expect(dashboard).not.toBeNull();
  });
});
