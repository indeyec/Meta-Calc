import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Window } from "happy-dom";
import {
  initWordstatMinusovkaPage,
  WORDSTAT_MINUSOVKA_SELECTORS,
} from "./wordstat-minusovka-page";
import { WORDSTAT_MINUSOVKA_STORAGE_KEY } from "./wordstat-minusovka-session";

function setFileInput(input: HTMLInputElement, file: File): void {
  const dataTransfer = new DataTransfer();
  dataTransfer.items.add(file);
  input.files = dataTransfer.files;
}

function calculate(pageContainer: HTMLElement, window: Window, text: string): void {
  const textarea = pageContainer.querySelector<HTMLTextAreaElement>(
    WORDSTAT_MINUSOVKA_SELECTORS.textarea,
  )!;
  const calculateBtn = pageContainer.querySelector<HTMLButtonElement>(
    WORDSTAT_MINUSOVKA_SELECTORS.calculateBtn,
  )!;

  textarea.value = text;
  textarea.dispatchEvent(new window.Event("input", { bubbles: true }));
  calculateBtn.click();
}

describe("wordstat minusovka page", () => {
  let window: Window;
  let pageContainer: HTMLElement;

  beforeEach(() => {
    window = new Window({ url: "https://localhost/wordstat-minusovka" });
    vi.stubGlobal("window", window);
    vi.stubGlobal("document", window.document);
    vi.stubGlobal("localStorage", window.localStorage);
    window.localStorage.clear();
    pageContainer = window.document.createElement("div");
    window.document.body.append(pageContainer);
  });

  afterEach(() => {
    vi.restoreAllMocks();
    window.close();
  });

  it("renders nav link and page shell", () => {
    initWordstatMinusovkaPage(pageContainer);

    expect(pageContainer.querySelector('[data-testid="site-nav"]')).not.toBeNull();
    expect(
      pageContainer.querySelector(WORDSTAT_MINUSOVKA_SELECTORS.page),
    ).not.toBeNull();

    const navLink = pageContainer.querySelector<HTMLAnchorElement>(
      'a[href="/wordstat-minusovka"]',
    );
    expect(navLink?.textContent).toBe("Минусовка Вордстат");
    expect(navLink?.classList.contains("site-nav__link--active")).toBe(true);
  });

  it("calculates word frequency and toggles minus words on click", () => {
    initWordstatMinusovkaPage(pageContainer);
    calculate(pageContainer, window, "диван\nкупить\nдиван");

    const middleRows = pageContainer.querySelectorAll(
      WORDSTAT_MINUSOVKA_SELECTORS.middleColumn +
        ' [data-testid="wordstat-minusovka-middle-row"]',
    );
    expect(middleRows).toHaveLength(2);

    const firstRow = middleRows[0] as HTMLButtonElement;
    expect(firstRow.querySelector('[data-testid="phrase-count"]')?.textContent).toBe(
      "2",
    );
    expect(firstRow.querySelector('[data-testid="phrase-text"]')?.textContent).toBe(
      "диван",
    );

    firstRow.click();

    const minusRows = pageContainer.querySelectorAll(
      '[data-testid="wordstat-minusovka-minus-row"]',
    );
    expect(minusRows).toHaveLength(1);
    expect(minusRows[0]?.textContent).toContain("-диван");

    const selectedRow = pageContainer.querySelector<HTMLButtonElement>(
      `${WORDSTAT_MINUSOVKA_SELECTORS.middleColumn} .phrase-row--selected`,
    );
    expect(
      selectedRow?.querySelector('[data-testid="phrase-text"]')?.textContent,
    ).toBe("диван");

    selectedRow?.click();
    expect(
      pageContainer.querySelectorAll('[data-testid="wordstat-minusovka-minus-row"]'),
    ).toHaveLength(0);
  });

  it("loads file content into textarea", async () => {
    initWordstatMinusovkaPage(pageContainer);

    const fileInput = pageContainer.querySelector<HTMLInputElement>(
      WORDSTAT_MINUSOVKA_SELECTORS.fileInput,
    )!;
    setFileInput(
      fileInput,
      new window.File(
        ["купить диван\t120\nдиван угловой 80"],
        "wordstat.txt",
        { type: "text/plain" },
      ),
    );
    fileInput.dispatchEvent(new window.Event("change", { bubbles: true }));

    await vi.waitFor(() => {
      const textarea = pageContainer.querySelector<HTMLTextAreaElement>(
        WORDSTAT_MINUSOVKA_SELECTORS.textarea,
      );
      expect(textarea?.value).toContain("купить диван");
    });
  });

  it("copies minus words for Wordstat on button click", async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    vi.stubGlobal("navigator", {
      clipboard: { writeText },
    });

    initWordstatMinusovkaPage(pageContainer);
    calculate(pageContainer, window, "диван\nкупить");

    pageContainer
      .querySelector<HTMLButtonElement>(
        `${WORDSTAT_MINUSOVKA_SELECTORS.middleColumn} [data-testid="wordstat-minusovka-middle-row"]`,
      )!
      .click();

    const copyBtn = pageContainer.querySelector<HTMLButtonElement>(
      WORDSTAT_MINUSOVKA_SELECTORS.copyBtn,
    )!;
    expect(copyBtn.disabled).toBe(false);
    copyBtn.click();

    await vi.waitFor(() => {
      expect(writeText).toHaveBeenCalledWith("-диван");
    });
  });

  it("restores session from localStorage", () => {
    window.localStorage.setItem(
      WORDSTAT_MINUSOVKA_STORAGE_KEY,
      JSON.stringify({
        version: 1,
        phraseText: "диван\nкупить",
        minusWords: ["диван"],
        mode: "result",
      }),
    );

    initWordstatMinusovkaPage(pageContainer);

    expect(
      pageContainer.querySelector(WORDSTAT_MINUSOVKA_SELECTORS.resultView)?.hidden,
    ).toBe(false);
    expect(
      pageContainer.querySelectorAll('[data-testid="wordstat-minusovka-minus-row"]'),
    ).toHaveLength(1);
  });
});
