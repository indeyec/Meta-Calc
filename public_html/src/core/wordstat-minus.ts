function normalizeForCompare(word: string): string {
  return word.trim().replace(/^-+/, "").toLocaleLowerCase();
}

function stripMinusPrefix(word: string): string {
  return word.trim().replace(/^-+/, "");
}

/**
 * Toggles a word in the minus-words list (case-insensitive dedupe).
 */
export function toggleMinusWord(list: string[], word: string): string[] {
  const normalized = normalizeForCompare(word);
  if (!normalized) {
    return list;
  }

  const existingIndex = list.findIndex(
    (item) => normalizeForCompare(item) === normalized,
  );
  if (existingIndex >= 0) {
    return list.filter((_, index) => index !== existingIndex);
  }

  return [...list, stripMinusPrefix(word)];
}

/** Whether the word is already in the minus-words list. */
export function isMinusWordSelected(list: string[], word: string): boolean {
  const normalized = normalizeForCompare(word);
  if (!normalized) {
    return false;
  }

  return list.some((item) => normalizeForCompare(item) === normalized);
}

/**
 * Formats minus-words for pasting into Yandex Wordstat: `-word1 -word2`.
 */
export function formatMinusWordsForWordstat(words: string[]): string {
  return words
    .map(stripMinusPrefix)
    .filter(Boolean)
    .map((word) => `-${word}`)
    .join(" ");
}
