import { describe, expect, it } from "vitest";
import { normalizePageUrl, parseHttpUrl } from "./url";

describe("normalizePageUrl", () => {
  it("removes hash and trailing slash", () => {
    expect(normalizePageUrl("https://example.com/page/#top")).toBe(
      "https://example.com/page",
    );
    expect(normalizePageUrl("https://example.com/about/")).toBe(
      "https://example.com/about",
    );
  });

  it("resolves relative URLs against base", () => {
    expect(normalizePageUrl("/blog", "https://example.com/docs/")).toBe(
      "https://example.com/blog",
    );
  });

  it("skips non-http protocols and asset extensions", () => {
    expect(normalizePageUrl("mailto:test@example.com")).toBeNull();
    expect(normalizePageUrl("https://example.com/image.png")).toBeNull();
  });
});

describe("parseHttpUrl", () => {
  it("accepts http and https only", () => {
    expect(parseHttpUrl("https://example.com")?.href).toBe("https://example.com/");
    expect(parseHttpUrl("ftp://example.com")).toBeNull();
  });
});
