import { describe, expect, it } from "vitest";
import { tokenizeWords } from "./tokenize";

describe("tokenizeWords", () => {
  it("splits on whitespace and lowercases tokens", () => {
    expect(tokenizeWords("Низкие цены")).toEqual(["низкие", "цены"]);
  });

  it("strips leading and trailing punctuation", () => {
    expect(tokenizeWords("(цена), «товары»!")).toEqual(["цена", "товары"]);
  });

  it("returns empty array for whitespace-only input", () => {
    expect(tokenizeWords("   ")).toEqual([]);
  });
});
