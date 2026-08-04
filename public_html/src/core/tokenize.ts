const WORD_PUNCTUATION_PATTERN = /^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu;

/**
 * Splits text into normalized word tokens (lowercase, punctuation stripped).
 */
export function tokenizeWords(text: string): string[] {
  return text
    .split(/\s+/)
    .map((token) => token.replace(WORD_PUNCTUATION_PATTERN, "").toLocaleLowerCase())
    .filter((token) => token.length > 0);
}
