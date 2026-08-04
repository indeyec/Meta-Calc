import { stemRussianWord } from "./snowball-russian";

const CYRILLIC_PATTERN = /[а-яё]/i;

/**
 * Returns Snowball Russian stem for a lowercase Cyrillic word.
 * Non-Cyrillic input is returned unchanged.
 */
export function stemRussian(word: string): string {
  if (!CYRILLIC_PATTERN.test(word)) {
    return word;
  }

  return stemRussianWord(word);
}
