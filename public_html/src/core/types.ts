export interface PhraseEntry {
  text: string;
  count: number;
}

export interface PhraseResult {
  /** Left column: phrases in input order, including duplicates. */
  originalPhrases: string[];
  /** Middle column: unique words sorted by count descending, stable by first appearance. */
  rankedPhrases: PhraseEntry[];
}
