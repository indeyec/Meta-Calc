import { filterStringPhrases, getBaseMinusPhrases } from "./minus-phrases";
import type { PhraseResult } from "./types";

export type PhraseWithFrequency = {
  phrase: string;
  frequency: number | null;
};

function parseFrequencyToken(token: string): number | null {
  const normalized = token.replace(/\s+/g, "");
  const value = Number.parseInt(normalized, 10);
  return Number.isNaN(value) ? null : value;
}

function parsePhraseLine(line: string): PhraseWithFrequency | null {
  const trimmed = line.trim();
  if (!trimmed) {
    return null;
  }

  const tabIndex = trimmed.indexOf("\t");
  if (tabIndex !== -1) {
    const phrase = trimmed.slice(0, tabIndex).trim();
    if (!phrase) {
      return null;
    }
    return {
      phrase,
      frequency: parseFrequencyToken(trimmed.slice(tabIndex + 1).trim()),
    };
  }

  const trailingNumber = /^(.+?)\s+([\d][\d\s]*)$/.exec(trimmed);
  if (trailingNumber) {
    return {
      phrase: trailingNumber[1].trim(),
      frequency: parseFrequencyToken(trailingNumber[2]),
    };
  }

  return { phrase: trimmed, frequency: null };
}

/**
 * Parses Yandex Webmaster-style lines: phrase[TAB]frequency or phrase + trailing number.
 * Phrases matching base minus-phrases from `base-minus-phrases.txt` are excluded.
 */
export function parsePhrasesWithFrequency(text: string): PhraseWithFrequency[] {
  const result: PhraseWithFrequency[] = [];

  for (const line of text.split("\n")) {
    const parsed = parsePhraseLine(line);
    if (parsed) {
      result.push(parsed);
    }
  }

  const { kept } = filterStringPhrases(
    result.map((item) => item.phrase),
    getBaseMinusPhrases(),
  );
  const keptSet = new Set(kept);

  return result.filter((item) => keptSet.has(item.phrase));
}

/**
 * Parses textarea content: one phrase per line, trim, discard empty lines.
 * Wordstat/Webmaster frequency suffixes are stripped (tab column or trailing number).
 * Phrases matching base minus-phrases from `base-minus-phrases.txt` are excluded.
 */
export function parsePhrasesFromText(text: string): string[] {
  return parsePhrasesWithFrequency(text).map(({ phrase }) => phrase);
}

/**
 * Extracts words from phrase text in reading order (line by line, left to right).
 * Frequency tokens from Wordstat/Webmaster lines are excluded.
 */
export function extractWordsFromText(text: string): string[] {
  const words: string[] = [];

  for (const { phrase } of parsePhrasesWithFrequency(text)) {
    for (const word of phrase.split(/\s+/)) {
      if (word.length > 0) {
        words.push(word);
      }
    }
  }

  return words;
}

function rankByFrequency(items: string[]): PhraseResult["rankedPhrases"] {
  const counts = new Map<string, number>();
  const firstIndex = new Map<string, number>();

  items.forEach((item, index) => {
    counts.set(item, (counts.get(item) ?? 0) + 1);
    if (!firstIndex.has(item)) {
      firstIndex.set(item, index);
    }
  });

  return [...counts.entries()]
    .map(([text, count]) => ({ text, count }))
    .sort((a, b) => {
      if (b.count !== a.count) {
        return b.count - a.count;
      }
      return firstIndex.get(a.text)! - firstIndex.get(b.text)!;
    });
}

/**
 * Left column: original phrases (lines) in input order.
 * Middle column: unique words ranked by frequency across all phrases.
 */
export function computePhraseResult(text: string): PhraseResult {
  const originalPhrases = parsePhrasesFromText(text);
  const words = extractWordsFromText(text);

  return {
    originalPhrases,
    rankedPhrases: rankByFrequency(words),
  };
}
