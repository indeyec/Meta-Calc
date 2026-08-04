import { computePhraseResult } from "./parse.js";
import {
  getKeywordHighlightedIndices,
  getPhraseMarks,
} from "./matchers.js";
import { SELECTORS } from "./layout.js";

function renderMarks(marks) {
  const markT = marks.title
    ? '<span class="mark mark-t" data-testid="mark-t">t</span>'
    : "";
  const markD = marks.description
    ? '<span class="mark mark-d" data-testid="mark-d">d</span>'
    : "";

  return `${markT}${markD}`;
}

function escapeHtml(text) {
  return text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

export function renderColumns(container, phraseText, meta) {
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
      const highlightClass = highlightedSet.has(index)
        ? " keyword-highlight"
        : "";
      return `<div class="phrase-row${highlightClass}" data-testid="left-phrase-row" data-phrase-index="${index}"><span class="phrase-text">${escapeHtml(phrase)}</span><span class="marks">${renderMarks(marks)}</span></div>`;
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
