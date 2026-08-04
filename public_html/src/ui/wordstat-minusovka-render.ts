import { computePhraseResult } from "../core/parse";
import {
  formatMinusWordsForWordstat,
  isMinusWordSelected,
} from "../core/wordstat-minus";
import type { PhraseResult } from "../core/types";
import { WORDSTAT_MINUSOVKA_SELECTORS } from "./wordstat-minusovka-render-shell";

function escapeHtml(text: string): string {
  return text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

export function renderWordstatMinusovkaColumns(
  container: HTMLElement,
  phraseText: string,
  minusWords: string[],
): PhraseResult {
  const result = computePhraseResult(phraseText);
  const leftColumn = container.querySelector(WORDSTAT_MINUSOVKA_SELECTORS.leftColumn);
  const middleColumn = container.querySelector(
    WORDSTAT_MINUSOVKA_SELECTORS.middleColumn,
  );
  const minusColumn = container.querySelector(
    WORDSTAT_MINUSOVKA_SELECTORS.minusColumn,
  );
  const copyBtn = container.querySelector<HTMLButtonElement>(
    WORDSTAT_MINUSOVKA_SELECTORS.copyBtn,
  );

  if (!leftColumn || !middleColumn || !minusColumn) {
    return result;
  }

  leftColumn.innerHTML = result.originalPhrases
    .map(
      (phrase) =>
        `<div class="phrase-row" data-testid="wordstat-minusovka-left-row"><span class="phrase-text">${escapeHtml(phrase)}</span></div>`,
    )
    .join("");

  middleColumn.innerHTML = result.rankedPhrases
    .map(({ text, count }) => {
      const selected = isMinusWordSelected(minusWords, text);
      const selectedClass = selected ? " phrase-row--selected" : "";
      const ariaPressed = selected ? ' aria-pressed="true"' : ' aria-pressed="false"';

      return `<button type="button" class="phrase-row ranked phrase-row--selectable${selectedClass}" data-testid="wordstat-minusovka-middle-row" data-word="${escapeHtml(text)}"${ariaPressed}><span class="phrase-count" data-testid="phrase-count">${count}</span> <span class="phrase-text" data-testid="phrase-text">${escapeHtml(text)}</span></button>`;
    })
    .join("");

  minusColumn.innerHTML = minusWords
    .map(
      (word) =>
        `<div class="wordstat-minusovka__minus-row" data-testid="wordstat-minusovka-minus-row" data-word="${escapeHtml(word)}"><span class="phrase-text">-${escapeHtml(word)}</span><button type="button" class="wordstat-minusovka__minus-remove" data-testid="wordstat-minusovka-minus-remove" aria-label="Удалить ${escapeHtml(word)}">×</button></div>`,
    )
    .join("");

  if (copyBtn) {
    copyBtn.disabled = minusWords.length === 0;
    copyBtn.dataset.exportText = formatMinusWordsForWordstat(minusWords);
  }

  return result;
}

export function applyWordstatMinusovkaViewMode(
  container: HTMLElement,
  mode: "input" | "result",
): void {
  const inputView = container.querySelector<HTMLElement>(
    WORDSTAT_MINUSOVKA_SELECTORS.inputView,
  );
  const resultView = container.querySelector<HTMLElement>(
    WORDSTAT_MINUSOVKA_SELECTORS.resultView,
  );

  if (inputView) {
    inputView.hidden = mode === "result";
  }
  if (resultView) {
    resultView.hidden = mode === "input";
  }
}

export function setWordstatMinusovkaFeedback(
  container: HTMLElement,
  message: string,
): void {
  const feedback = container.querySelector<HTMLElement>(
    WORDSTAT_MINUSOVKA_SELECTORS.feedback,
  );
  if (!feedback) {
    return;
  }

  if (!message) {
    feedback.hidden = true;
    feedback.textContent = "";
    return;
  }

  feedback.hidden = false;
  feedback.textContent = message;
}
