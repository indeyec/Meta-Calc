import { describe, expect, it } from "vitest";
import { highlightPhrasesInText } from "./highlight";

describe("highlightPhrasesInText", () => {
  it("highlights single-word phrase occurrences", () => {
    const html = highlightPhrasesInText("Купить диван недорого", ["диван"]);
    expect(html).toContain(
      '<mark class="page-audit-highlight">диван</mark>',
    );
    expect(html).toContain("Купить ");
    expect(html).toContain(" недорого");
  });

  it("highlights unordered multi-word phrase tokens", () => {
    const html = highlightPhrasesInText("диван купить недорого", [
      "купить диван",
    ]);
    expect(html).toContain(
      '<mark class="page-audit-highlight">диван</mark>',
    );
    expect(html).toContain(
      '<mark class="page-audit-highlight">купить</mark>',
    );
  });

  it("escapes HTML in source text", () => {
    const html = highlightPhrasesInText('<script>alert("x")</script>', [
      "script",
    ]);
    expect(html).not.toContain("<script>");
    expect(html).toContain("&lt;script&gt;");
  });

  it("returns escaped text when nothing matches", () => {
    expect(highlightPhrasesInText("купить стол", ["диван"])).toBe("купить стол");
  });

  it("returns empty string for empty input", () => {
    expect(highlightPhrasesInText("", ["диван"])).toBe("");
  });
});
