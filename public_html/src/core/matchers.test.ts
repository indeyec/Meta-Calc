import { describe, expect, it } from "vitest";
import {
  getKeywordHighlightedIndices,
  getPhraseMarks,
  parseKeywordsText,
  phraseMatchesInText,
  phraseMatchesInTextUnordered,
  phraseMatchesKeyword,
  toggleKeywordPhrase,
} from "./matchers";

describe("phraseMatchesInText", () => {
  it("matches phrase as case-insensitive substring via shared stems", () => {
    expect(phraseMatchesInText("Купить ДИВАН недорого", "диван")).toBe(true);
    expect(phraseMatchesInText("Купить ДИВАН недорого", "ДИВАН")).toBe(true);
  });

  it("matches Russian word forms by root", () => {
    expect(phraseMatchesInText("Низкие цены", "цена")).toBe(true);
    expect(phraseMatchesInText("Узнать цену", "цена")).toBe(true);
    expect(phraseMatchesInText("Низкие ЦЕНЫ", "цена")).toBe(true);
  });

  it("matches multi-word phrases by consecutive roots", () => {
    expect(phraseMatchesInText("Купить диваны недорого", "купить диван")).toBe(
      true,
    );
  });

  it("matches genitive forms when phrase equals text word stem", () => {
    expect(phraseMatchesInText("Доставка диванов", "диван")).toBe(true);
  });

  it("tokenizes punctuation around words", () => {
    expect(phraseMatchesInText("Цены, акции!", "цена")).toBe(true);
    expect(phraseMatchesInText("(цена) на товар", "цена")).toBe(true);
  });

  it("does not match unrelated words", () => {
    expect(phraseMatchesInText("купить стол", "диван")).toBe(false);
    expect(phraseMatchesInText("пенал для ручек", "цена")).toBe(false);
  });

  it("returns false for empty field or phrase", () => {
    expect(phraseMatchesInText("", "диван")).toBe(false);
    expect(phraseMatchesInText("диван", "")).toBe(false);
  });
});

describe("phraseMatchesInTextUnordered", () => {
  it("matches multi-word phrases regardless of word order", () => {
    expect(
      phraseMatchesInTextUnordered("диван купить недорого", "купить диван"),
    ).toBe(true);
    expect(
      phraseMatchesInTextUnordered("Купить диван недорого", "купить диван"),
    ).toBe(true);
  });

  it("matches Russian word forms by root", () => {
    expect(phraseMatchesInTextUnordered("Низкие цены", "цена")).toBe(true);
    expect(phraseMatchesInTextUnordered("Узнать цену", "цена")).toBe(true);
  });

  it("does not match when a phrase token is missing", () => {
    expect(phraseMatchesInTextUnordered("купить стол", "купить диван")).toBe(
      false,
    );
  });

  it("returns false for empty field or phrase", () => {
    expect(phraseMatchesInTextUnordered("", "диван")).toBe(false);
    expect(phraseMatchesInTextUnordered("диван", "")).toBe(false);
  });
});

describe("parseKeywordsText", () => {
  it("splits by comma, trims elements, drops empty parts", () => {
    expect(parseKeywordsText("  слово1 , слово2,  ,слово3 ")).toEqual([
      "слово1",
      "слово2",
      "слово3",
    ]);
  });

  it("returns empty array for empty or whitespace input", () => {
    expect(parseKeywordsText("")).toEqual([]);
    expect(parseKeywordsText("  ,  , ")).toEqual([]);
  });
});

describe("phraseMatchesKeyword", () => {
  it("matches exact phrase with case sensitivity", () => {
    expect(phraseMatchesKeyword("Слово", ["Слово", "слово"])).toBe(true);
    expect(phraseMatchesKeyword("слово", ["Слово", "слово"])).toBe(true);
    expect(phraseMatchesKeyword("Слово", ["слово"])).toBe(false);
  });
});

describe("getPhraseMarks", () => {
  it("returns t and d when phrase appears in both fields", () => {
    expect(getPhraseMarks("диван", "купить диван", "диван недорого")).toEqual({
      title: true,
      description: true,
    });
  });

  it("returns marks for morphological word forms", () => {
    expect(getPhraseMarks("цена", "Низкие цены", "Узнать цену")).toEqual({
      title: true,
      description: true,
    });
  });

  it("returns only title mark when phrase is only in title", () => {
    expect(getPhraseMarks("диван", "купить ДИВАН", "стол")).toEqual({
      title: true,
      description: false,
    });
  });

  it("returns no marks when phrase is absent", () => {
    expect(getPhraseMarks("диван", "стол", "стул")).toEqual({
      title: false,
      description: false,
    });
  });
});

describe("getKeywordHighlightedIndices", () => {
  it("returns indices of left column rows with exact keyword match", () => {
    const phrases = ["слово1", "слово2", "Слово1", "слово1"];
    expect(getKeywordHighlightedIndices(phrases, "слово1, слово2")).toEqual([
      0, 1, 3,
    ]);
  });

  it("returns empty array when keywords field is empty", () => {
    expect(getKeywordHighlightedIndices(["слово1"], "")).toEqual([]);
  });

  it("does not highlight morphological variants in keywords", () => {
    const phrases = ["цена", "цены"];
    expect(getKeywordHighlightedIndices(phrases, "цена")).toEqual([0]);
  });
});

describe("toggleKeywordPhrase", () => {
  it("adds phrase separated by comma", () => {
    expect(toggleKeywordPhrase("", "диван")).toEqual({
      text: "диван",
      changed: true,
      atLimit: false,
    });
    expect(toggleKeywordPhrase("диван", "купить")).toEqual({
      text: "диван, купить",
      changed: true,
      atLimit: false,
    });
  });

  it("removes phrase on second click", () => {
    expect(toggleKeywordPhrase("диван, купить", "диван")).toEqual({
      text: "купить",
      changed: true,
      atLimit: false,
    });
  });

  it("blocks adding more than MAX_META_KEYWORDS phrases", () => {
    const full = "a, b, c, d";
    expect(toggleKeywordPhrase(full, "e")).toEqual({
      text: full,
      changed: false,
      atLimit: true,
    });
  });

  it("allows removing phrase when list is full", () => {
    expect(toggleKeywordPhrase("a, b, c, d", "b")).toEqual({
      text: "a, c, d",
      changed: true,
      atLimit: false,
    });
  });
});
