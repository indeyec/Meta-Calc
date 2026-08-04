import type { ImportedPhrase } from "../../../shared/query-clustering/types";

/**
 * Suggests seed phrases from the highest-frequency items in the corpus.
 */
export function suggestSeeds(phrases: ImportedPhrase[], limit: number): string[] {
  if (limit <= 0) {
    return [];
  }

  return [...phrases]
    .sort((left, right) => (right.frequency ?? 0) - (left.frequency ?? 0))
    .slice(0, limit)
    .map((item) => item.phrase);
}
