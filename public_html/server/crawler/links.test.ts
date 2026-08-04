import { describe, expect, it } from "vitest";
import { extractInternalLinksWithAnchors, extractLinksFromHtml } from "./links";

describe("extractLinksFromHtml", () => {
  it("extracts and normalizes same-site links", () => {
    const html = `
      <a href="/about">About</a>
      <a href='https://example.com/contact'>Contact</a>
      <a href="#section">Skip hash</a>
      <a href="https://other.com/page">External</a>
      <a href="/file.pdf">PDF</a>
    `;

    const links = extractLinksFromHtml(html, "https://example.com/");

    expect(links).toContain("https://example.com/about");
    expect(links).toContain("https://example.com/contact");
    expect(links).not.toContain("https://other.com/page");
    expect(links).not.toContain("https://example.com/file.pdf");
  });
});

describe("extractInternalLinksWithAnchors", () => {
  it("extracts anchor text with same-site links", () => {
    const html = `
      <a href="/about">О компании</a>
      <a href='https://example.com/contact'><strong>Контакты</strong></a>
      <a href="#section">Skip hash</a>
      <a href="https://other.com/page">External</a>
    `;

    const links = extractInternalLinksWithAnchors(html, "https://example.com/");

    expect(links).toEqual([
      { targetUrl: "https://example.com/about", anchor: "О компании" },
      { targetUrl: "https://example.com/contact", anchor: "Контакты" },
    ]);
  });
});
