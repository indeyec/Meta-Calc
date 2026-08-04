import { getPhraseMatchingWordIndices } from "./matchers";
import { tokenizeWords } from "./tokenize";

const WORD_PUNCTUATION_PATTERN = /^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu;

type WordSpan = {
  start: number;
  end: number;
};

function getWordSpans(text: string): WordSpan[] {
  const spans: WordSpan[] = [];
  let index = 0;

  while (index < text.length) {
    while (index < text.length && /\s/.test(text[index]!)) {
      index += 1;
    }

    if (index >= text.length) {
      break;
    }

    const chunkStart = index;
    while (index < text.length && !/\s/.test(text[index]!)) {
      index += 1;
    }

    const chunk = text.slice(chunkStart, index);
    const token = chunk
      .replace(WORD_PUNCTUATION_PATTERN, "")
      .toLocaleLowerCase();

    if (token.length > 0) {
      const leading = chunk.match(/^[^\p{L}\p{N}]*/u)?.[0]?.length ?? 0;
      const trailing = chunk.match(/[^\p{L}\p{N}]*$/u)?.[0]?.length ?? 0;
      spans.push({
        start: chunkStart + leading,
        end: index - trailing,
      });
    }
  }

  return spans;
}

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function mergeRanges(ranges: WordSpan[]): WordSpan[] {
  if (ranges.length === 0) {
    return [];
  }

  const sorted = [...ranges].sort((left, right) => left.start - right.start);
  const merged: WordSpan[] = [sorted[0]!];

  for (let index = 1; index < sorted.length; index += 1) {
    const current = sorted[index]!;
    const last = merged[merged.length - 1]!;

    if (current.start <= last.end) {
      last.end = Math.max(last.end, current.end);
      continue;
    }

    merged.push(current);
  }

  return merged;
}

function collectHighlightedIndices(text: string, phrases: string[]): Set<number> {
  const highlighted = new Set<number>();
  const sortedPhrases = [...phrases]
    .map((phrase) => phrase.trim())
    .filter((phrase) => phrase.length > 0)
    .sort(
      (left, right) =>
        tokenizeWords(right).length - tokenizeWords(left).length,
    );

  for (const phrase of sortedPhrases) {
    for (const index of getPhraseMatchingWordIndices(text, phrase)) {
      highlighted.add(index);
    }
  }

  return highlighted;
}

/**
 * Highlights audit phrases in plain text using morphological unordered matching.
 */
export function highlightPhrasesInText(text: string, phrases: string[]): string {
  if (!text) {
    return "";
  }

  const wordSpans = getWordSpans(text);
  if (wordSpans.length === 0) {
    return escapeHtml(text);
  }

  const highlightedIndices = collectHighlightedIndices(text, phrases);
  const ranges = mergeRanges(
    [...highlightedIndices]
      .map((index) => wordSpans[index])
      .filter((span): span is WordSpan => span !== undefined),
  );

  if (ranges.length === 0) {
    return escapeHtml(text);
  }

  let html = "";
  let cursor = 0;

  for (const range of ranges) {
    if (cursor < range.start) {
      html += escapeHtml(text.slice(cursor, range.start));
    }

    html += `<mark class="page-audit-highlight">${escapeHtml(text.slice(range.start, range.end))}</mark>`;
    cursor = range.end;
  }

  if (cursor < text.length) {
    html += escapeHtml(text.slice(cursor));
  }

  return html;
}
