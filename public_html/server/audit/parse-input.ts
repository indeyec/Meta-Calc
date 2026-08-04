import type { ScoringPageInput } from "../scoring/types";
import type { PhraseWithFrequency } from "../../src/core/parse";

export function parsePhrases(value: unknown): string[] | null {
  if (!Array.isArray(value) || value.length === 0) {
    return null;
  }

  const phrases: string[] = [];
  for (const item of value) {
    if (typeof item !== "string" || item.trim() === "") {
      return null;
    }
    phrases.push(item.trim());
  }

  return phrases;
}

export function parsePhrasesWithFrequencyInput(
  value: unknown,
): PhraseWithFrequency[] | null {
  if (!Array.isArray(value) || value.length === 0) {
    return null;
  }

  const phrases: PhraseWithFrequency[] = [];

  for (const item of value) {
    if (!item || typeof item !== "object") {
      return null;
    }

    const record = item as Record<string, unknown>;
    if (typeof record.phrase !== "string" || record.phrase.trim() === "") {
      return null;
    }

    if (
      record.frequency !== null &&
      (typeof record.frequency !== "number" || Number.isNaN(record.frequency))
    ) {
      return null;
    }

    phrases.push({
      phrase: record.phrase.trim(),
      frequency: record.frequency === null ? null : record.frequency,
    });
  }

  return phrases;
}

export function parsePages(value: unknown): ScoringPageInput[] | null {
  if (!Array.isArray(value) || value.length === 0) {
    return null;
  }

  const pages: ScoringPageInput[] = [];

  for (const item of value) {
    if (!item || typeof item !== "object") {
      return null;
    }

    const page = item as Record<string, unknown>;
    if (typeof page.url !== "string" || page.url.trim() === "") {
      return null;
    }
    if (typeof page.title !== "string" || typeof page.description !== "string") {
      return null;
    }

    pages.push({
      url: page.url.trim(),
      title: page.title,
      description: page.description,
      keywords: typeof page.keywords === "string" ? page.keywords : "",
    });
  }

  return pages;
}

export function parseSiteUrl(value: unknown): string | undefined | null {
  if (value === undefined) {
    return undefined;
  }

  if (typeof value !== "string" || value.trim() === "") {
    return null;
  }

  return value.trim();
}
