import type { ImportedPhrase } from "../../shared/query-clustering/types";
import { tokenizeWords } from "./tokenize";
import { baseMinusPhrasesText } from "../base-minus-phrases.raw";

function normalizeMinusPhrase(phrase: string): string {
  return phrase.trim().toLocaleLowerCase();
}

/**
 * Parses minus-phrases file content: one phrase per line, # comments skipped.
 */
export function parseMinusPhrasesFileContent(text: string): string[] {
  const result: string[] = [];

  for (const line of text.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) {
      continue;
    }
    result.push(trimmed);
  }

  return result;
}

let cachedBaseMinusPhrases: string[] | null = null;

/** Base minus-phrases from `base-minus-phrases.txt` in the project root. */
export function getBaseMinusPhrases(): string[] {
  if (cachedBaseMinusPhrases === null) {
    cachedBaseMinusPhrases = parseMinusPhrasesFileContent(baseMinusPhrasesText);
  }
  return cachedBaseMinusPhrases;
}

/** Resets cached base minus-phrases (for tests). */
export function resetBaseMinusPhrasesCache(): void {
  cachedBaseMinusPhrases = null;
}

/** Merges base minus-phrases with additional user-defined ones (deduped, order preserved). */
export function getEffectiveMinusPhrases(additional: string[] = []): string[] {
  const seen = new Set<string>();
  const merged: string[] = [];

  for (const phrase of [...getBaseMinusPhrases(), ...additional]) {
    const normalized = normalizeMinusPhrase(phrase);
    if (!normalized || seen.has(normalized)) {
      continue;
    }
    seen.add(normalized);
    merged.push(phrase.trim());
  }

  return merged;
}

function phraseContainsMinusPhrase(phrase: string, minusPhrases: string[]): boolean {
  const normalizedPhrase = phrase.toLocaleLowerCase();
  const tokens = new Set(tokenizeWords(normalizedPhrase).map(normalizeMinusPhrase));

  return minusPhrases.some((item) => {
    const normalized = normalizeMinusPhrase(item);
    if (!normalized) {
      return false;
    }
    if (normalized.includes(" ")) {
      return normalizedPhrase.includes(normalized);
    }
    return tokens.has(normalized);
  });
}

/**
 * Removes plain-text phrases that contain any minus-phrase.
 */
export function filterStringPhrases(
  phrases: string[],
  minusPhrases: string[],
): { kept: string[]; filteredCount: number } {
  const activeMinusPhrases = minusPhrases.map(normalizeMinusPhrase).filter(Boolean);
  if (activeMinusPhrases.length === 0) {
    return { kept: phrases, filteredCount: 0 };
  }

  const kept: string[] = [];
  let filteredCount = 0;

  for (const phrase of phrases) {
    if (phraseContainsMinusPhrase(phrase, activeMinusPhrases)) {
      filteredCount += 1;
      continue;
    }
    kept.push(phrase);
  }

  return { kept, filteredCount };
}

/**
 * Removes imported phrases that contain any minus-phrase (before cluster assignment).
 */
export function filterMinusWords(
  phrases: ImportedPhrase[],
  minusPhrases: string[],
): { kept: ImportedPhrase[]; filteredCount: number } {
  const activeMinusPhrases = minusPhrases.map(normalizeMinusPhrase).filter(Boolean);
  if (activeMinusPhrases.length === 0) {
    return { kept: phrases, filteredCount: 0 };
  }

  const kept: ImportedPhrase[] = [];
  let filteredCount = 0;

  for (const phrase of phrases) {
    if (phraseContainsMinusPhrase(phrase.phrase, activeMinusPhrases)) {
      filteredCount += 1;
      continue;
    }
    kept.push(phrase);
  }

  return { kept, filteredCount };
}
