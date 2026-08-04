import { describe, expect, it } from "vitest";
import { scorePages } from "./score";
import { DESCRIPTION_WEIGHT, TITLE_WEIGHT } from "./types";

describe("scorePages", () => {
  it("scores phrase in title with 90% weight", () => {
    const result = scorePages(
      ["диван"],
      [
        {
          url: "https://example.com/",
          title: "Купить диваны",
          description: "",
          keywords: "",
        },
      ],
    );

    expect(result.pages[0].phrases[0]).toEqual({
      text: "диван",
      marks: { title: true, description: false, keywords: false },
      score: TITLE_WEIGHT,
    });
    expect(result.pages[0].score).toBe(90);
  });

  it("scores phrase only in description with 10% weight", () => {
    const result = scorePages(
      ["цена"],
      [
        {
          url: "https://example.com/",
          title: "Магазин",
          description: "Низкие цены",
          keywords: "",
        },
      ],
    );

    expect(result.pages[0].phrases[0]).toEqual({
      text: "цена",
      marks: { title: false, description: true, keywords: false },
      score: DESCRIPTION_WEIGHT,
    });
    expect(result.pages[0].score).toBe(10);
  });

  it("prefers title weight when phrase is in both title and description", () => {
    const result = scorePages(
      ["диван"],
      [
        {
          url: "https://example.com/",
          title: "Диваны",
          description: "Купить диван",
          keywords: "",
        },
      ],
    );

    expect(result.pages[0].phrases[0].score).toBe(TITLE_WEIGHT);
    expect(result.pages[0].score).toBe(90);
  });

  it("returns zero score for missing phrases", () => {
    const result = scorePages(
      ["стол"],
      [
        {
          url: "https://example.com/",
          title: "Диваны",
          description: "Мебель",
          keywords: "",
        },
      ],
    );

    expect(result.pages[0].phrases[0].score).toBe(0);
    expect(result.pages[0].score).toBe(0);
  });

  it("computes average score across multiple phrases and pages", () => {
    const result = scorePages(
      ["диван", "цена"],
      [
        {
          url: "https://example.com/a",
          title: "Диваны",
          description: "Низкие цены",
          keywords: "",
        },
        {
          url: "https://example.com/b",
          title: "Мебель",
          description: "Мебель",
          keywords: "",
        },
      ],
    );

    expect(result.pages[0].score).toBe(50);
    expect(result.pages[1].score).toBe(0);
    expect(result.summary.averageScore).toBe(25);
    expect(result.summary.phraseCount).toBe(2);
    expect(result.summary.pageCount).toBe(2);
  });

  it("tracks keyword coverage separately from 90/10 score", () => {
    const result = scorePages(
      ["мебель"],
      [
        {
          url: "https://example.com/",
          title: "Каталог",
          description: "Описание",
          keywords: "мебель, диван",
        },
      ],
    );

    expect(result.pages[0].phrases[0].marks.keywords).toBe(true);
    expect(result.pages[0].coverage.keywords).toBe(1);
    expect(result.pages[0].phrases[0].score).toBe(0);
  });

  it("returns empty result for empty phrase list", () => {
    const result = scorePages(
      [],
      [
        {
          url: "https://example.com/",
          title: "Title",
          description: "Description",
          keywords: "",
        },
      ],
    );

    expect(result.pages[0].score).toBe(0);
    expect(result.pages[0].phrases).toEqual([]);
    expect(result.summary.phraseCount).toBe(0);
    expect(result.summary.averageScore).toBe(0);
  });
});
