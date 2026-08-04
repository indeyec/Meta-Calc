export const WORDSTAT_MINUSOVKA_STORAGE_KEY = "wordstat-minusovka-session";
export const SESSION_VERSION = 1 as const;

export type WordstatMinusovkaMode = "input" | "result";

export type WordstatMinusovkaSession = {
  version: typeof SESSION_VERSION;
  phraseText: string;
  minusWords: string[];
  mode: WordstatMinusovkaMode;
};

export function createEmptySession(): WordstatMinusovkaSession {
  return {
    version: SESSION_VERSION,
    phraseText: "",
    minusWords: [],
    mode: "input",
  };
}

export function loadWordstatMinusovkaSession(): WordstatMinusovkaSession {
  const raw = localStorage.getItem(WORDSTAT_MINUSOVKA_STORAGE_KEY);
  if (!raw) {
    return createEmptySession();
  }

  try {
    const parsed = JSON.parse(raw) as Partial<WordstatMinusovkaSession>;
    if (parsed.version !== SESSION_VERSION) {
      return createEmptySession();
    }

    return {
      ...createEmptySession(),
      ...parsed,
      minusWords: Array.isArray(parsed.minusWords) ? parsed.minusWords : [],
      mode: parsed.mode === "result" ? "result" : "input",
      phraseText: typeof parsed.phraseText === "string" ? parsed.phraseText : "",
    };
  } catch {
    return createEmptySession();
  }
}

export function saveWordstatMinusovkaSession(
  session: WordstatMinusovkaSession,
): void {
  localStorage.setItem(WORDSTAT_MINUSOVKA_STORAGE_KEY, JSON.stringify(session));
}
