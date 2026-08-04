import { computePhraseResult } from "../core/parse";
import {
  getKeywordHighlightedIndices,
  getPhraseMarks,
  isKeywordPhraseSelected,
  type PhraseMarks,
} from "../core/matchers";
import type { PhraseResult } from "../core/types";
import { SELECTORS } from "./layout";

export interface MetaFieldValues {
  title: string;
  description: string;
  keywords: string;
}

function renderMarks(marks: PhraseMarks): string {
  const markT = marks.title
    ? '<span class="mark mark-t" data-testid="mark-t">t</span>'
    : "";
  const markD = marks.description
    ? '<span class="mark mark-d" data-testid="mark-d">d</span>'
    : "";

  return `${markT}${markD}`;
}

export function renderColumns(
  container: HTMLElement,
  phraseText: string,
  meta: MetaFieldValues,
): PhraseResult {
  const result = computePhraseResult(phraseText);
  const highlightedIndices = getKeywordHighlightedIndices(
    result.originalPhrases,
    meta.keywords,
  );
  const highlightedSet = new Set(highlightedIndices);

  const leftColumn = container.querySelector(SELECTORS.leftColumn);
  const middleColumn = container.querySelector(SELECTORS.middleColumn);

  if (!leftColumn || !middleColumn) {
    return result;
  }

  leftColumn.innerHTML = result.originalPhrases
    .map((phrase, index) => {
      const marks = getPhraseMarks(phrase, meta.title, meta.description);
      const selected = isKeywordPhraseSelected(meta.keywords, phrase);
      const highlightClass = highlightedSet.has(index) ? " keyword-highlight" : "";
      const selectedClass = selected ? " phrase-row--selected" : "";
      const ariaPressed = selected
        ? ' aria-pressed="true"'
        : ' aria-pressed="false"';

      return `<button type="button" class="phrase-row phrase-row--selectable${highlightClass}${selectedClass}" data-testid="left-phrase-row" data-phrase-index="${index}" data-phrase="${escapeHtml(phrase)}"${ariaPressed}><span class="phrase-text">${escapeHtml(phrase)}</span><span class="marks">${renderMarks(marks)}</span></button>`;
    })
    .join("");

  middleColumn.innerHTML = result.rankedPhrases
    .map(({ text, count }) => {
      const marks = getPhraseMarks(text, meta.title, meta.description);

      return `<div class="phrase-row ranked" data-testid="middle-phrase-row"><span class="phrase-count" data-testid="phrase-count">${count}</span> <span class="phrase-text" data-testid="phrase-text">${escapeHtml(text)}</span><span class="marks">${renderMarks(marks)}</span></div>`;
    })
    .join("");

  return result;
}

function escapeHtml(text: string): string {
  return text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}
