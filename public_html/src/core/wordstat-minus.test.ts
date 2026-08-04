import { describe, expect, it } from "vitest";
import {
  formatMinusWordsForWordstat,
  isMinusWordSelected,
  toggleMinusWord,
} from "./wordstat-minus";

describe("wordstat-minus", () => {
  it("toggleMinusWord adds a new word", () => {
    expect(toggleMinusWord([], "бесплатно")).toEqual(["бесплатно"]);
  });

  it("toggleMinusWord removes an existing word (case-insensitive)", () => {
    expect(toggleMinusWord(["бесплатно"], "Бесплатно")).toEqual([]);
  });

  it("toggleMinusWord strips leading minus from input", () => {
    expect(toggleMinusWord([], "-скачать")).toEqual(["скачать"]);
  });

  it("toggleMinusWord ignores empty input", () => {
    expect(toggleMinusWord(["бесплатно"], "   ")).toEqual(["бесплатно"]);
  });

  it("isMinusWordSelected checks case-insensitively", () => {
    expect(isMinusWordSelected(["бесплатно"], "Бесплатно")).toBe(true);
    expect(isMinusWordSelected(["бесплатно"], "скачать")).toBe(false);
  });

  it("formatMinusWordsForWordstat joins with space and minus prefix", () => {
    expect(formatMinusWordsForWordstat(["бесплатно", "скачать"])).toBe(
      "-бесплатно -скачать",
    );
  });

  it("formatMinusWordsForWordstat normalizes existing minus prefixes", () => {
    expect(formatMinusWordsForWordstat(["-бесплатно", "скачать"])).toBe(
      "-бесплатно -скачать",
    );
  });
});
