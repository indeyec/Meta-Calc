import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { Window } from "happy-dom";
import { initApp } from "./app";
import { SELECTORS } from "./layout";

describe("UI layout", () => {
  let window: Window;
  let container: HTMLElement;
  let app: ReturnType<typeof initApp> | undefined;

  beforeEach(() => {
    window = new Window();
    document.body.innerHTML = "";
    container = document.createElement("div");
    document.body.appendChild(container);
    app = undefined;
  });

  afterEach(() => {
    app?.destroy();
    window.close();
  });

  it("shows calculator home with site navigation", () => {
    app = initApp(container);

    const inputLayout = container.querySelector(SELECTORS.inputLayout);
    const inputView = container.querySelector(SELECTORS.inputView);
    const auditInputPanel = container.querySelector(
      '[data-testid="audit-input-panel"]',
    );
    const resultView = container.querySelector(SELECTORS.resultView);
    const textarea = container.querySelector<HTMLTextAreaElement>(
      SELECTORS.textarea,
    );
    const calculateBtn = container.querySelector<HTMLButtonElement>(
      SELECTORS.calculateBtn,
    );
    const siteNav = container.querySelector('[data-testid="site-nav"]');

    expect(inputLayout).not.toBeNull();
    expect(inputView?.hasAttribute("hidden")).toBe(false);
    expect(auditInputPanel).toBeNull();
    expect(resultView?.hasAttribute("hidden")).toBe(true);
    expect(textarea).not.toBeNull();
    expect(calculateBtn?.textContent).toBe("Рассчитать");
    expect(siteNav).not.toBeNull();
    expect(siteNav?.querySelectorAll(".site-nav__link")).toHaveLength(11);
    expect(container.querySelector('[data-testid="positon-link"]')?.getAttribute("href")).toBe(
      "/positon/",
    );
  });

  it("disables calculate button when input has no phrases", () => {
    app = initApp(container);

    const calculateBtn = container.querySelector<HTMLButtonElement>(
      SELECTORS.calculateBtn,
    );
    const textarea = container.querySelector<HTMLTextAreaElement>(
      SELECTORS.textarea,
    );

    expect(calculateBtn?.disabled).toBe(true);

    textarea!.value = "  \n\n  ";
    textarea!.dispatchEvent(new window.Event("input", { bubbles: true }));
    expect(calculateBtn?.disabled).toBe(true);

    textarea!.value = "купить диван";
    textarea!.dispatchEvent(new window.Event("input", { bubbles: true }));
    expect(calculateBtn?.disabled).toBe(false);
  });

  it("switches to three-column result view after calculate", () => {
    app = initApp(container);
    const textarea = container.querySelector<HTMLTextAreaElement>(
      SELECTORS.textarea,
    );
    const calculateBtn = container.querySelector<HTMLButtonElement>(
      SELECTORS.calculateBtn,
    );

    textarea!.value = "диван\nкупить";
    textarea!.dispatchEvent(new window.Event("input", { bubbles: true }));
    calculateBtn!.click();

    const inputView = container.querySelector(SELECTORS.inputView);
    const inputLayout = container.querySelector(SELECTORS.inputLayout);
    const resultView = container.querySelector(SELECTORS.resultView);

    expect(inputLayout?.hasAttribute("hidden")).toBe(false);
    expect(inputView?.hasAttribute("hidden")).toBe(false);
    expect(resultView?.hasAttribute("hidden")).toBe(false);
    expect(textarea!.value).toBe("диван\nкупить");
    expect(container.querySelector(SELECTORS.leftColumn)).not.toBeNull();
    expect(container.querySelector(SELECTORS.middleColumn)).not.toBeNull();
    expect(container.querySelector(SELECTORS.metaPanel)).not.toBeNull();
    expect(container.querySelector(SELECTORS.metaTitle)).not.toBeNull();
    expect(container.querySelector(SELECTORS.metaDescription)).not.toBeNull();
    expect(container.querySelector(SELECTORS.metaKeywords)).not.toBeNull();
    expect(app.getState()).toEqual({
      mode: "result",
      phraseText: "диван\nкупить",
    });
  });

  it("returns to textarea with preserved text via edit list button", () => {
    app = initApp(container);
    const textarea = container.querySelector<HTMLTextAreaElement>(
      SELECTORS.textarea,
    );
    const calculateBtn = container.querySelector<HTMLButtonElement>(
      SELECTORS.calculateBtn,
    );

    textarea!.value = "диван\nкупить";
    textarea!.dispatchEvent(new window.Event("input", { bubbles: true }));
    calculateBtn!.click();

    const editListBtn = container.querySelector<HTMLButtonElement>(
      SELECTORS.editListBtn,
    );
    expect(editListBtn?.textContent).toBe("Скрыть результаты");
    editListBtn!.click();

    const inputView = container.querySelector(SELECTORS.inputView);
    const inputLayout = container.querySelector(SELECTORS.inputLayout);
    const resultView = container.querySelector(SELECTORS.resultView);

    expect(inputLayout?.hasAttribute("hidden")).toBe(false);
    expect(inputView?.hasAttribute("hidden")).toBe(false);
    expect(resultView?.hasAttribute("hidden")).toBe(true);
    expect(textarea!.value).toBe("диван\nкупить");
    expect(app.getState()).toEqual({
      mode: "input",
      phraseText: "диван\nкупить",
    });
  });
});
