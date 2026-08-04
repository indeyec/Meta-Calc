import { describe, expect, it } from "vitest";
import {
  classifyIntent,
  classifyPageIntent,
  intentsMatch,
  type Intent,
} from "./intent";

describe("classifyIntent", () => {
  it.each<[string, Intent]>([
    ["купить диван недорого", "commercial"],
    ["цена дивана в москве", "commercial"],
    ["заказать доставку мебели", "commercial"],
    ["как выбрать диван", "informational"],
    ["что такое ортопедический матрас", "informational"],
    ["обзор лучших диванов", "informational"],
    ["икеа официальный сайт", "navigational"],
    ["контакты магазина мебели", "navigational"],
  ])('"%s" → %s', (phrase, expected) => {
    expect(classifyIntent(phrase)).toBe(expected);
  });

  it("defaults to informational for neutral phrases", () => {
    expect(classifyIntent("диван угловой")).toBe("informational");
  });
});

describe("classifyPageIntent", () => {
  it("detects commercial intent from catalog URL and meta", () => {
    expect(
      classifyPageIntent("https://shop.example/catalog/divany", {
        title: "Каталог диванов — купить",
        description: "Большой выбор мебели",
        h1: "Диваны",
      }),
    ).toBe("commercial");
  });

  it("detects informational intent from blog article", () => {
    expect(
      classifyPageIntent("https://shop.example/blog/kak-vybrat-divan", {
        title: "Как выбрать диван: советы",
        description: "Руководство по выбору",
        h1: "Как выбрать диван",
      }),
    ).toBe("informational");
  });

  it("detects navigational intent from contacts page", () => {
    expect(
      classifyPageIntent("https://shop.example/contacts", {
        title: "Контакты",
        description: "Адрес и телефон",
        h1: "Связаться с нами",
      }),
    ).toBe("navigational");
  });
});

describe("intentsMatch", () => {
  it("returns true when intents are equal", () => {
    expect(intentsMatch("commercial", "commercial")).toBe(true);
  });

  it("returns false for different intents", () => {
    expect(intentsMatch("commercial", "informational")).toBe(false);
  });
});
