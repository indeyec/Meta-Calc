import { stemRussian } from "./stem/russian";
import { tokenizeWords } from "./tokenize";

export interface PhraseMarks {
  title: boolean;
  description: boolean;
}

function stemToken(token: string): string {
  return stemRussian(token.toLocaleLowerCase());
}

/**
 * Returns true when two word tokens match by stem or stem/word overlap.
 */
function tokensMorphologicallyMatch(phraseToken: string, textToken: string): boolean {
  const phraseLower = phraseToken.toLocaleLowerCase();
  const textLower = textToken.toLocaleLowerCase();

  if (phraseLower === textLower) {
    return true;
  }

  const phraseStem = stemToken(phraseLower);
  const textStem = stemToken(textLower);

  if (phraseStem === textStem) {
    return true;
  }

  return phraseLower === textStem || textLower === phraseStem;
}

function stemsMatchConsecutively(
  textTokens: string[],
  phraseTokens: string[],
): boolean {
  if (phraseTokens.length === 0 || textTokens.length < phraseTokens.length) {
    return false;
  }

  const windowSize = phraseTokens.length;

  for (let index = 0; index <= textTokens.length - windowSize; index += 1) {
    let allMatch = true;

    for (let phraseIndex = 0; phraseIndex < windowSize; phraseIndex += 1) {
      if (
        !tokensMorphologicallyMatch(
          phraseTokens[phraseIndex],
          textTokens[index + phraseIndex],
        )
      ) {
        allMatch = false;
        break;
      }
    }

    if (allMatch) {
      return true;
    }
  }

  return false;
}

/**
 * Returns true when phrase appears in text by word roots (Snowball Russian for Cyrillic).
 */
export function phraseMatchesInText(text: string, phrase: string): boolean {
  if (!text || !phrase) {
    return false;
  }

  const phraseTokens = tokenizeWords(phrase);
  const textTokens = tokenizeWords(text);

  if (phraseTokens.length === 0 || textTokens.length === 0) {
    return false;
  }

  if (phraseTokens.length === 1) {
    return textTokens.some((textToken) =>
      tokensMorphologicallyMatch(phraseTokens[0], textToken),
    );
  }

  return stemsMatchConsecutively(textTokens, phraseTokens);
}

function stemsMatchUnordered(
  textTokens: string[],
  phraseTokens: string[],
): boolean {
  if (phraseTokens.length === 0 || textTokens.length === 0) {
    return false;
  }

  const usedTextIndices = new Set<number>();

  for (const phraseToken of phraseTokens) {
    let matched = false;

    for (let index = 0; index < textTokens.length; index += 1) {
      if (usedTextIndices.has(index)) {
        continue;
      }

      if (tokensMorphologicallyMatch(phraseToken, textTokens[index])) {
        usedTextIndices.add(index);
        matched = true;
        break;
      }
    }

    if (!matched) {
      return false;
    }
  }

  return true;
}

/**
 * Returns true when all phrase tokens appear in text regardless of word order.
 */
export function phraseMatchesInTextUnordered(
  text: string,
  phrase: string,
): boolean {
  if (!text || !phrase) {
    return false;
  }

  const phraseTokens = tokenizeWords(phrase);
  const textTokens = tokenizeWords(text);

  if (phraseTokens.length === 0 || textTokens.length === 0) {
    return false;
  }

  if (phraseTokens.length === 1) {
    return textTokens.some((textToken) =>
      tokensMorphologicallyMatch(phraseTokens[0], textToken),
    );
  }

  return stemsMatchUnordered(textTokens, phraseTokens);
}

/**
 * Returns indices of text word tokens that match a phrase (unordered).
 * For single-word phrases returns all matching indices in the text.
 */
export function getPhraseMatchingWordIndices(
  text: string,
  phrase: string,
): number[] {
  const phraseTokens = tokenizeWords(phrase);
  const textTokens = tokenizeWords(text);

  if (phraseTokens.length === 0 || textTokens.length === 0) {
    return [];
  }

  if (phraseTokens.length === 1) {
    const indices: number[] = [];
    for (let index = 0; index < textTokens.length; index += 1) {
      if (tokensMorphologicallyMatch(phraseTokens[0], textTokens[index])) {
        indices.push(index);
      }
    }
    return indices;
  }

  if (!stemsMatchUnordered(textTokens, phraseTokens)) {
    return [];
  }

  const usedTextIndices = new Set<number>();
  const matchedIndices: number[] = [];

  for (const phraseToken of phraseTokens) {
    for (let index = 0; index < textTokens.length; index += 1) {
      if (usedTextIndices.has(index)) {
        continue;
      }

      if (tokensMorphologicallyMatch(phraseToken, textTokens[index])) {
        usedTextIndices.add(index);
        matchedIndices.push(index);
        break;
      }
    }
  }

  return matchedIndices.sort((left, right) => left - right);
}

/**
 * Parses keywords field: split by comma, trim each element, drop empty parts.
 */
export function parseKeywordsText(text: string): string[] {
  return text
    .split(",")
    .map((part) => part.trim())
    .filter((part) => part.length > 0);
}

/**
 * Returns true when phrase exactly matches one of the keywords (case-sensitive).
 */
export function phraseMatchesKeyword(
  phrase: string,
  keywords: string[],
): boolean {
  return keywords.includes(phrase);
}

/**
 * Computes title/description marks for a single phrase.
 */
export function getPhraseMarks(
  phrase: string,
  title: string,
  description: string,
): PhraseMarks {
  return {
    title: phraseMatchesInText(title, phrase),
    description: phraseMatchesInText(description, phrase),
  };
}

/**
 * Returns indices of left-column phrases that exactly match any keyword.
 */
export function getKeywordHighlightedIndices(
  originalPhrases: string[],
  keywordsText: string,
): number[] {
  const keywords = parseKeywordsText(keywordsText);
  if (keywords.length === 0) {
    return [];
  }

  return originalPhrases.reduce<number[]>((indices, phrase, index) => {
    if (phraseMatchesKeyword(phrase, keywords)) {
      indices.push(index);
    }
    return indices;
  }, []);
}

export const MAX_META_KEYWORDS = 4;

export type ToggleKeywordPhraseResult = {
  text: string;
  changed: boolean;
  atLimit: boolean;
};

/** Joins keyword phrases for the meta keywords field. */
export function formatKeywordsText(keywords: string[]): string {
  return keywords.join(", ");
}

/** Whether the phrase is already listed in the keywords field. */
export function isKeywordPhraseSelected(
  keywordsText: string,
  phrase: string,
): boolean {
  const trimmedPhrase = phrase.trim();
  if (!trimmedPhrase) {
    return false;
  }

  return phraseMatchesKeyword(trimmedPhrase, parseKeywordsText(keywordsText));
}

/**
 * Toggles a phrase in the keywords field (comma-separated).
 * Adding is blocked when the list already has MAX_META_KEYWORDS entries.
 */
export function toggleKeywordPhrase(
  keywordsText: string,
  phrase: string,
): ToggleKeywordPhraseResult {
  const trimmedPhrase = phrase.trim();
  if (!trimmedPhrase) {
    return { text: keywordsText, changed: false, atLimit: false };
  }

  const keywords = parseKeywordsText(keywordsText);
  const existingIndex = keywords.findIndex((item) => item === trimmedPhrase);

  if (existingIndex >= 0) {
    const next = keywords.filter((_, index) => index !== existingIndex);
    return {
      text: formatKeywordsText(next),
      changed: true,
      atLimit: false,
    };
  }

  if (keywords.length >= MAX_META_KEYWORDS) {
    return { text: keywordsText, changed: false, atLimit: true };
  }

  return {
    text: formatKeywordsText([...keywords, trimmedPhrase]),
    changed: true,
    atLimit: false,
  };
}
