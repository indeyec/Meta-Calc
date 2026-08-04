import type { DedupeMode, ImportedPhrase } from "../../../shared/query-clustering/types";

function normalizePhraseKey(phrase: string): string {
  return phrase.trim().toLocaleLowerCase();
}

function mergeSources(left: string, right: string): string {
  const parts = new Set(
    [left, right]
      .flatMap((value) => value.split(",").map((item) => item.trim()))
      .filter(Boolean),
  );
  return [...parts].join(", ");
}

/**
 * Merges duplicate phrases from multiple CSV files.
 */
export function dedupePhrases(
  phrases: ImportedPhrase[],
  mode: DedupeMode,
): ImportedPhrase[] {
  const merged = new Map<string, ImportedPhrase>();

  for (const phrase of phrases) {
    const key = normalizePhraseKey(phrase.phrase);
    const existing = merged.get(key);

    if (!existing) {
      merged.set(key, { ...phrase });
      continue;
    }

    const leftFrequency = existing.frequency ?? 0;
    const rightFrequency = phrase.frequency ?? 0;
    const nextFrequency =
      mode === "sum"
        ? leftFrequency + rightFrequency
        : Math.max(leftFrequency, rightFrequency);

    merged.set(key, {
      phrase: existing.phrase,
      frequency: nextFrequency > 0 ? nextFrequency : null,
      source: mergeSources(existing.source, phrase.source),
    });
  }

  return [...merged.values()];
}
