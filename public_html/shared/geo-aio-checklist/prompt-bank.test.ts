import { describe, expect, it } from "vitest";
import { exportPromptBankText, fillPromptTemplate } from "./prompt-bank";

describe("prompt-bank", () => {
  it("fills template placeholders", () => {
    const result = fillPromptTemplate("Лучший [ПРОДУКТ] в [ГОРОД]", {
      ПРОДУКТ: "диван",
      ГОРОД: "Москве",
    });
    expect(result).toBe("Лучший диван в Москве");
  });

  it("exports prompt bank text", () => {
    const text = exportPromptBankText(
      [{ id: "brand", category: "Бренд", template: "О [БРЕНД]" }],
      "https://example.com/",
    );
    expect(text).toContain("https://example.com/");
    expect(text).toContain("## Бренд");
  });
});
