import { describe, expect, it } from "vitest";
import { parseHtmlDetails, hasSchemaType } from "./parse-html";

const SAMPLE_HTML = `<!doctype html>
<html lang="ru">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <meta name="robots" content="index, follow" />
  <meta property="og:title" content="Тест" />
  <meta property="og:description" content="Описание" />
  <meta property="og:image" content="https://example.com/img.jpg" />
  <meta property="og:url" content="https://example.com/" />
  <meta name="twitter:card" content="summary_large_image" />
  <link rel="canonical" href="https://example.com/" />
  <script type="application/ld+json">{"@type":"Organization","name":"Test"}</script>
  <title>Тестовая страница</title>
</head>
<body>
  <h1>Заголовок</h1>
  <h2>Раздел</h2>
  <p>Купить диван недорого. Телефон: +79991234567</p>
  <p>info@example.com</p>
  <img src="/photo.webp" alt="Фото" loading="lazy" />
  <img src="http://old.example.com/img.jpg" alt="" />
  <table><tr><td>1</td></tr></table>
  <ul><li>Пункт</li></ul>
  <form><input type="text" /></form>
</body>
</html>`;

describe("parseHtmlDetails", () => {
  it("extracts canonical, og tags and schema", () => {
    const details = parseHtmlDetails(SAMPLE_HTML, "https://example.com/");

    expect(details.canonical).toBe("https://example.com/");
    expect(details.og.title).toBe("Тест");
    expect(details.og.description).toBe("Описание");
    expect(details.twitterCard).toBe("summary_large_image");
    expect(hasSchemaType(details.schemaTypes, "Organization")).toBe(true);
  });

  it("counts headings and detects content signals", () => {
    const details = parseHtmlDetails(SAMPLE_HTML, "https://example.com/");

    expect(details.h1Count).toBe(1);
    expect(details.h2Count).toBe(1);
    expect(details.hasTable).toBe(true);
    expect(details.hasList).toBe(true);
    expect(details.hasPhone).toBe(true);
    expect(details.hasEmail).toBe(true);
    expect(details.hasForm).toBe(true);
    expect(details.lazyLoadImages).toBe(true);
    expect(details.modernImageFormats).toBe(true);
  });

  it("detects mixed content on HTTPS pages", () => {
    const details = parseHtmlDetails(SAMPLE_HTML, "https://example.com/");
    expect(details.mixedContentUrls.length).toBeGreaterThan(0);
  });

  it("extracts lang and semantic signals", () => {
    const details = parseHtmlDetails(SAMPLE_HTML, "https://example.com/");

    expect(details.htmlLang).toBe("ru");
    expect(details.textHtmlRatio).toBeGreaterThan(0);
  });
});
