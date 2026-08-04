import { describe, expect, it } from "vitest";
import {
  generateAiDataJsonTemplate,
  generateLlmsFullTxtTemplate,
  generateLlmsTxtTemplate,
} from "./ai-file-templates";

describe("ai-file-templates", () => {
  it("generates llms.txt with links and full-file reference", () => {
    const text = generateLlmsTxtTemplate("https://example.com/", [
      "https://example.com/about",
    ]);
    expect(text).toContain("# example.com");
    expect(text).toContain("https://example.com/about");
    expect(text).toContain("llms-full.txt");
  });

  it("generates ai-data.json with required fields", () => {
    const text = generateAiDataJsonTemplate("https://example.com/");
    const data = JSON.parse(text) as Record<string, unknown>;
    expect(data.name).toBe("example.com");
    expect(data).toHaveProperty("description");
    expect(data).toHaveProperty("services");
    expect(data).toHaveProperty("contacts");
    expect(data).toHaveProperty("faq");
  });

  it("generates llms-full.txt from page list", () => {
    const text = generateLlmsFullTxtTemplate("https://example.com/", [
      { url: "https://example.com/about", title: "О компании" },
    ]);
    expect(text).toContain("О компании");
    expect(text).toContain("https://example.com/about");
  });
});
