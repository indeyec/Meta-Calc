import { describe, expect, it } from "vitest";
import { extractMetaFromHtml } from "./meta";

describe("extractMetaFromHtml", () => {
  it("extracts title, description and keywords", () => {
    const html = `<!DOCTYPE html>
<html>
<head>
  <title>Главная — Example</title>
  <meta name="description" content="Описание страницы">
  <meta name="keywords" content="диван, мебель, купить">
</head>
<body></body>
</html>`;

    expect(extractMetaFromHtml(html)).toEqual({
      title: "Главная — Example",
      description: "Описание страницы",
      keywords: "диван, мебель, купить",
      h1: "",
      bodyText: "",
    });
  });

  it("returns empty strings for missing fields", () => {
    expect(extractMetaFromHtml("<html><body>No head</body></html>")).toEqual({
      title: "",
      description: "",
      keywords: "",
      h1: "",
      bodyText: "No head",
    });
  });

  it("matches meta name case-insensitively and supports reversed attributes", () => {
    const html = `<html><head>
      <meta content="Desc value" name="DESCRIPTION">
      <meta content="kw1, kw2" NAME="Keywords">
    </head></html>`;

    expect(extractMetaFromHtml(html)).toEqual({
      title: "",
      description: "Desc value",
      keywords: "kw1, kw2",
      h1: "",
      bodyText: "",
    });
  });

  it("decodes basic HTML entities in title and meta content", () => {
    const html = `<html><head>
      <title>Shop &amp; Home &quot;Best&quot;</title>
      <meta name="description" content="A &lt;tag&gt; &amp; more">
    </head></html>`;

    expect(extractMetaFromHtml(html)).toEqual({
      title: 'Shop & Home "Best"',
      description: "A <tag> & more",
      keywords: "",
      h1: "",
      bodyText: "",
    });
  });

  it("uses the first title tag when several are present", () => {
    const html = `<html><head>
      <title>First</title>
      <title>Second</title>
    </head></html>`;

    expect(extractMetaFromHtml(html).title).toBe("First");
  });

  it("extracts first h1 tag and strips nested markup", () => {
    const html = `<html><body>
      <h1><span>Купить</span> диван</h1>
      <h1>Second</h1>
    </body></html>`;

    expect(extractMetaFromHtml(html).h1).toBe("Купить диван");
  });

  it("extracts visible body text without script and style blocks", () => {
    const html = `<html><body>
      <script>var x = 1;</script>
      <style>.hidden { display: none; }</style>
      <p>Купить <strong>диван</strong> недорого</p>
      <noscript>Enable JS</noscript>
    </body></html>`;

    expect(extractMetaFromHtml(html).bodyText).toBe(
      "Купить диван недорого",
    );
  });
});
