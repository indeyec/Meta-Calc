import { phraseMatchesInText } from "./matchers";
import { stemRussian } from "./stem/russian";
import { tokenizeWords } from "./tokenize";

export type CooccurrenceIndex = Map<string, Map<string, number>>;

const LSI_STOP_WORDS = new Set(
  [
    "как",
    "что",
    "для",
    "или",
    "при",
    "это",
    "все",
    "где",
    "купить",
    "заказать",
    "цена",
    "сайт",
    "контакт",
  ].map((word) => stemRussian(word)),
);

function uniqueStems(tokens: string[]): string[] {
  return [...new Set(tokens.map((token) => stemRussian(token)))];
}

/**
 * Builds stem co-occurrence counts from phrases in the corpus.
 */
export function buildCooccurrenceIndex(phrases: string[]): CooccurrenceIndex {
  const index: CooccurrenceIndex = new Map();

  for (const phrase of phrases) {
    const stems = uniqueStems(tokenizeWords(phrase));

    for (let left = 0; left < stems.length; left += 1) {
      for (let right = 0; right < stems.length; right += 1) {
        if (left === right) {
          continue;
        }

        const sourceStem = stems[left];
        const targetStem = stems[right];
        const neighbors = index.get(sourceStem) ?? new Map<string, number>();
        neighbors.set(targetStem, (neighbors.get(targetStem) ?? 0) + 1);
        index.set(sourceStem, neighbors);
      }
    }
  }

  return index;
}

function findRepresentativeWord(stem: string, phrases: string[]): string | null {
  for (const phrase of phrases) {
    for (const token of tokenizeWords(phrase)) {
      if (stemRussian(token) === stem) {
        return token;
      }
    }
  }

  return null;
}

/**
 * Returns LSI terms for a phrase: co-occurring stems mapped to corpus words.
 */
export function getLsiTerms(
  phrase: string,
  index: CooccurrenceIndex,
  allPhrases: string[],
): string[] {
  const phraseStems = new Set(uniqueStems(tokenizeWords(phrase)));
  const rankedTerms = new Map<string, number>();

  for (const stem of phraseStems) {
    const neighbors = index.get(stem);
    if (!neighbors) {
      continue;
    }

    for (const [neighborStem, count] of neighbors) {
      if (phraseStems.has(neighborStem)) {
        continue;
      }

      if (LSI_STOP_WORDS.has(neighborStem) || neighborStem.length < 3) {
        continue;
      }

      const word = findRepresentativeWord(neighborStem, allPhrases);
      if (!word || word.length < 4) {
        continue;
      }

      rankedTerms.set(word, (rankedTerms.get(word) ?? 0) + count);
    }
  }

  return [...rankedTerms.entries()]
    .sort((left, right) => right[1] - left[1])
    .map(([word]) => word);
}

/**
 * Returns true when an LSI-expanded term from the phrase appears in text.
 */
export function phraseMatchesViaLsi(
  text: string,
  phrase: string,
  allPhrases: string[],
): boolean {
  const index = buildCooccurrenceIndex(allPhrases);
  const terms = getLsiTerms(phrase, index, allPhrases);

  return terms.some((term) => phraseMatchesInText(text, term));
}
