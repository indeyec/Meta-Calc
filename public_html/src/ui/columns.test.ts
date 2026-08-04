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

describe("UI columns", () => {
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

  it("renders left column in original order with duplicates", () => {
    initApp(container);
    calculate(container, window, "диван\nкупить\nдиван");

    const rows = getLeftRows(container);
    expect(rows.map((row) => row.textContent?.trim())).toEqual([
      "диван",
      "купить",
      "диван",
    ]);
  });

  it("renders middle column with count and frequency sort", () => {
    initApp(container);
    calculate(container, window, "диван\nкупить\nдиван");

    const rows = getMiddleRows(container);
    expect(rows).toHaveLength(2);

    const firstCount = rows[0]?.querySelector('[data-testid="phrase-count"]');
    const firstText = rows[0]?.querySelector('[data-testid="phrase-text"]');
    const secondCount = rows[1]?.querySelector('[data-testid="phrase-count"]');
    const secondText = rows[1]?.querySelector('[data-testid="phrase-text"]');

    expect(firstCount?.textContent).toBe("2");
    expect(firstText?.textContent).toBe("диван");
    expect(secondCount?.textContent).toBe("1");
    expect(secondText?.textContent).toBe("купить");
  });

  it("shows t and d marks in left column from meta fields", () => {
    initApp(container);

    const title = container.querySelector<HTMLInputElement>(SELECTORS.metaTitle);
    const description = container.querySelector<HTMLTextAreaElement>(
      SELECTORS.metaDescription,
    );

    title!.value = "Купить диван недорого";
    description!.value = "Доставка диванов";

    calculate(container, window, "диван\nкупить");

    const rows = getLeftRows(container);
    expect(
      rows[0]?.querySelector('[data-testid="mark-t"]')?.textContent,
    ).toBe("t");
    expect(
      rows[0]?.querySelector('[data-testid="mark-d"]')?.textContent,
    ).toBe("d");
    expect(
      rows[1]?.querySelector('[data-testid="mark-t"]')?.textContent,
    ).toBe("t");
    expect(rows[1]?.querySelector('[data-testid="mark-d"]')).toBeNull();
  });

  it("shows t and d marks in middle column from meta fields", () => {
    initApp(container);

    const title = container.querySelector<HTMLInputElement>(SELECTORS.metaTitle);
    const description = container.querySelector<HTMLTextAreaElement>(
      SELECTORS.metaDescription,
    );

    title!.value = "Купить диван недорого";
    description!.value = "Доставка диванов";

    calculate(container, window, "диван\nкупить");

    const rows = getMiddleRows(container);
    const divanRow = rows.find(
      (row) =>
        row.querySelector('[data-testid="phrase-text"]')?.textContent ===
        "диван",
    );
    const kupitRow = rows.find(
      (row) =>
        row.querySelector('[data-testid="phrase-text"]')?.textContent ===
        "купить",
    );

    expect(
      divanRow?.querySelector('[data-testid="mark-t"]')?.textContent,
    ).toBe("t");
    expect(
      divanRow?.querySelector('[data-testid="mark-d"]')?.textContent,
    ).toBe("d");
    expect(
      kupitRow?.querySelector('[data-testid="mark-t"]')?.textContent,
    ).toBe("t");
    expect(
      kupitRow?.querySelector('[data-testid="mark-d"]'),
    ).toBeNull();
  });

  it("highlights left column rows matching keywords", () => {
    initApp(container);

    const keywords = container.querySelector<HTMLInputElement>(
      SELECTORS.metaKeywords,
    );
    keywords!.value = "диван";

    calculate(container, window, "диван\nкупить\nдиван");

    const rows = getLeftRows(container);
    expect(rows[0]?.classList.contains("keyword-highlight")).toBe(true);
    expect(rows[1]?.classList.contains("keyword-highlight")).toBe(false);
    expect(rows[2]?.classList.contains("keyword-highlight")).toBe(true);
  });

  it("highlights keywords for Wordstat phrases without frequency suffix", () => {
    initApp(container);

    const keywords = container.querySelector<HTMLInputElement>(
      SELECTORS.metaKeywords,
    );
    keywords!.value = "купить диван";

    calculate(
      container,
      window,
      "купить диван\t694 225\nкупить диван недорого\t85 545",
    );

    const rows = getLeftRows(container);
    expect(rows[0]?.classList.contains("keyword-highlight")).toBe(true);
    expect(rows[1]?.classList.contains("keyword-highlight")).toBe(false);
  });

  it("renders word frequency in middle column for multi-word lines", () => {
    initApp(container);
    calculate(container, window, "купить диван\nкупить\nкупить диван");

    const leftRows = getLeftRows(container);
    expect(leftRows.map((row) => row.textContent?.trim())).toEqual([
      "купить диван",
      "купить",
      "купить диван",
    ]);

    const middleRows = getMiddleRows(container);
    expect(
      middleRows[0]?.querySelector('[data-testid="phrase-count"]')?.textContent,
    ).toBe("3");
    expect(
      middleRows[0]?.querySelector('[data-testid="phrase-text"]')?.textContent,
    ).toBe("купить");
    expect(
      middleRows[1]?.querySelector('[data-testid="phrase-count"]')?.textContent,
    ).toBe("2");
    expect(
      middleRows[1]?.querySelector('[data-testid="phrase-text"]')?.textContent,
    ).toBe("диван");
  });

  it("recalculates columns when phrase list changes", () => {
    initApp(container);
    calculate(container, window, "диван");

    expect(getLeftRows(container)).toHaveLength(1);

    const editListBtn = container.querySelector<HTMLButtonElement>(
      SELECTORS.editListBtn,
    );
    editListBtn!.click();
    calculate(container, window, "стол\nстол\nстул");

    const leftRows = getLeftRows(container);
    const middleRows = getMiddleRows(container);

    expect(leftRows.map((row) => row.textContent?.trim())).toEqual([
      "стол",
      "стол",
      "стул",
    ]);
    expect(
      middleRows[0]?.querySelector('[data-testid="phrase-count"]')?.textContent,
    ).toBe("2");
    expect(
      middleRows[0]?.querySelector('[data-testid="phrase-text"]')?.textContent,
    ).toBe("стол");
  });

  it("adds clicked phrase to keywords separated by comma", () => {
    initApp(container);
    calculate(container, window, "диван\nкупить\nстол");

    const keywords = container.querySelector<HTMLInputElement>(
      SELECTORS.metaKeywords,
    );

    getLeftRows(container)[0]?.click();
    expect(keywords?.value).toBe("диван");

    getLeftRows(container)[1]?.click();
    expect(keywords?.value).toBe("диван, купить");
  });

  it("removes phrase from keywords when clicked again", () => {
    initApp(container);
    calculate(container, window, "диван\nкупить");

    const keywords = container.querySelector<HTMLInputElement>(
      SELECTORS.metaKeywords,
    );

    getLeftRows(container)[0]?.click();
    getLeftRows(container)[1]?.click();
    expect(keywords?.value).toBe("диван, купить");

    getLeftRows(container)[0]?.click();
    expect(keywords?.value).toBe("купить");
  });

  it("does not add more than four keywords from phrase clicks", () => {
    initApp(container);
    calculate(
      container,
      window,
      "a\nb\nc\nd\ne",
    );

    const keywords = container.querySelector<HTMLInputElement>(
      SELECTORS.metaKeywords,
    );

    for (let index = 0; index < 4; index += 1) {
      getLeftRows(container)[index]?.click();
    }
    expect(keywords?.value).toBe("a, b, c, d");

    getLeftRows(container)[4]?.click();
    expect(keywords?.value).toBe("a, b, c, d");
  });
});
