import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { Window } from "happy-dom";
import { initApp } from "./app";
import { SELECTORS } from "./layout";

function getLeftRows(container: HTMLElement): HTMLElement[] {
  const column = container.querySelector(SELECTORS.leftColumn);
  return column
    ? [...column.querySelectorAll<HTMLElement>('[data-testid="left-phrase-row"]')]
    : [];
}

function getMiddleRows(container: HTMLElement): HTMLElement[] {
  const column = container.querySelector(SELECTORS.middleColumn);
  return column
    ? [
        ...column.querySelectorAll<HTMLElement>(
          '[data-testid="middle-phrase-row"]',
        ),
      ]
    : [];
}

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

describe("UI meta panel live updates", () => {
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

  it("updates t/d marks when title or description changes in result mode", () => {
    app = initApp(container);
    calculate(container, window, "диван\nкупить");

    const title = container.querySelector<HTMLInputElement>(SELECTORS.metaTitle);
    const description = container.querySelector<HTMLTextAreaElement>(
      SELECTORS.metaDescription,
    );

    title!.value = "Купить диван";
    title!.dispatchEvent(new window.Event("input", { bubbles: true }));

    let leftRows = getLeftRows(container);
    let middleRows = getMiddleRows(container);
    let divanLeftRow = leftRows[0];
    let divanMiddleRow = middleRows.find(
      (row) =>
        row.querySelector('[data-testid="phrase-text"]')?.textContent ===
        "диван",
    );
    const kupitMiddleRow = middleRows.find(
      (row) =>
        row.querySelector('[data-testid="phrase-text"]')?.textContent ===
        "купить",
    );

    expect(
      divanLeftRow?.querySelector('[data-testid="mark-t"]')?.textContent,
    ).toBe("t");
    expect(
      divanMiddleRow?.querySelector('[data-testid="mark-t"]')?.textContent,
    ).toBe("t");
    expect(divanLeftRow?.querySelector('[data-testid="mark-d"]')).toBeNull();
    expect(divanMiddleRow?.querySelector('[data-testid="mark-d"]')).toBeNull();
    expect(
      kupitMiddleRow?.querySelector('[data-testid="mark-t"]')?.textContent,
    ).toBe("t");

    description!.value = "Доставка диванов";
    description!.dispatchEvent(new window.Event("input", { bubbles: true }));

    leftRows = getLeftRows(container);
    middleRows = getMiddleRows(container);
    divanLeftRow = leftRows[0];
    divanMiddleRow = middleRows.find(
      (row) =>
        row.querySelector('[data-testid="phrase-text"]')?.textContent ===
        "диван",
    );

    expect(
      divanLeftRow?.querySelector('[data-testid="mark-d"]')?.textContent,
    ).toBe("d");
    expect(
      divanMiddleRow?.querySelector('[data-testid="mark-d"]')?.textContent,
    ).toBe("d");
  });

  it("updates keyword highlight when keywords change in result mode", () => {
    app = initApp(container);
    calculate(container, window, "диван\nкупить\nдиван");

    const keywords = container.querySelector<HTMLInputElement>(
      SELECTORS.metaKeywords,
    );
    keywords!.value = "диван";
    keywords!.dispatchEvent(new window.Event("input", { bubbles: true }));

    const rows = getLeftRows(container);
    expect(rows[0]?.classList.contains("keyword-highlight")).toBe(true);
    expect(rows[1]?.classList.contains("keyword-highlight")).toBe(false);
    expect(rows[2]?.classList.contains("keyword-highlight")).toBe(true);

    keywords!.value = "купить";
    keywords!.dispatchEvent(new window.Event("input", { bubbles: true }));

    const updatedRows = getLeftRows(container);
    expect(updatedRows[0]?.classList.contains("keyword-highlight")).toBe(false);
    expect(updatedRows[1]?.classList.contains("keyword-highlight")).toBe(true);
    expect(updatedRows[2]?.classList.contains("keyword-highlight")).toBe(false);
  });

  it("does not render columns when meta fields change in input mode", () => {
    app = initApp(container);

    const title = container.querySelector<HTMLInputElement>(SELECTORS.metaTitle);
    title!.value = "Купить диван";
    title!.dispatchEvent(new window.Event("input", { bubbles: true }));

    expect(getLeftRows(container)).toHaveLength(0);
    expect(getMiddleRows(container)).toHaveLength(0);
  });

  it("recalculate keeps live meta values", () => {
    app = initApp(container);
    calculate(container, window, "диван");

    const title = container.querySelector<HTMLInputElement>(SELECTORS.metaTitle);
    const keywords = container.querySelector<HTMLInputElement>(
      SELECTORS.metaKeywords,
    );

    title!.value = "диван для дома";
    title!.dispatchEvent(new window.Event("input", { bubbles: true }));
    keywords!.value = "диван";
    keywords!.dispatchEvent(new window.Event("input", { bubbles: true }));

    calculate(container, window, "диван\nстол");

    const middleRows = getMiddleRows(container);
    const divanRow = middleRows.find(
      (row) =>
        row.querySelector('[data-testid="phrase-text"]')?.textContent ===
        "диван",
    );
    const leftRows = getLeftRows(container);

    expect(
      divanRow?.querySelector('[data-testid="mark-t"]')?.textContent,
    ).toBe("t");
    expect(leftRows[0]?.classList.contains("keyword-highlight")).toBe(true);
    expect(leftRows[1]?.classList.contains("keyword-highlight")).toBe(false);
  });
});
