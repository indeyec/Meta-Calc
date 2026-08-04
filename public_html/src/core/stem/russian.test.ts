import { describe, expect, it } from "vitest";
import { stemRussian } from "./russian";

describe("stemRussian", () => {
  it("stems Russian word forms to a shared root", () => {
    expect(stemRussian("цена")).toBe("цен");
    expect(stemRussian("цены")).toBe("цен");
    expect(stemRussian("цену")).toBe("цен");
  });

  it("stems verb and noun forms used in meta examples", () => {
    expect(stemRussian("диван")).toBe("дива");
    expect(stemRussian("диваны")).toBe("дива");
    expect(stemRussian("диванов")).toBe("диван");
    expect(stemRussian("купить")).toBe("куп");
  });

  it("returns non-Cyrillic tokens unchanged", () => {
    expect(stemRussian("iphone")).toBe("iphone");
    expect(stemRussian("seo")).toBe("seo");
  });
});
