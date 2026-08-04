import { describe, expect, it } from "vitest";
import { CHECK_FUNCTIONS } from "./checks";
import type { SiteSnapshot } from "./types";

function createSnapshot(overrides: Partial<SiteSnapshot> = {}): SiteSnapshot {
  return {
    siteUrl: "https://example.com/",
    origin: "https://example.com",
    homepage: {
      url: "https://example.com/",
      title: "Тестовая страница с достаточно длинным заголовком для SEO",
      description:
        "Описание страницы достаточной длины для проверки метаданных и SEO чеклиста на сайте example.com с полезным контентом.",
      keywords: "тест",
      h1: "Заголовок H1",
      bodyText: "Контент страницы с достаточным количеством слов для проверки.",
      status: 200,
      error: null,
      html: "<html></html>",
      responseTimeMs: 120,
      details: {
        canonical: "https://example.com/",
        robotsMeta: "index, follow",
        viewport: true,
        og: {
          title: "OG",
          description: "OG desc",
          image: "https://example.com/img.jpg",
          url: "https://example.com/",
        },
        twitterCard: "summary",
        schemaTypes: ["Organization", "WebSite"],
        h1Count: 1,
        h2Count: 2,
        h3Count: 0,
        images: [{ src: "/a.webp", alt: "alt", loading: "lazy" }],
        hasVideo: false,
        hasTable: true,
        hasList: true,
        hasFaq: true,
        hasCta: true,
        hasPhone: true,
        hasEmail: true,
        hasDate: true,
        hasAuthor: true,
        hasTldr: false,
        hasQaStructure: true,
        hasSourceLinks: false,
        hasMap: false,
        hasChat: false,
        hasForm: true,
        mixedContentUrls: [],
        scriptSources: ["/app.min.js"],
        linkHrefs: ["/about", "/contacts"],
        stylesheetHrefs: ["/style.min.css"],
        preloadFonts: true,
        lazyLoadImages: true,
        modernImageFormats: true,
        bodyText: "контент",
        bodyTextLength: 7,
        charsetUtf8: true,
        headingHierarchyValid: true,
        hasAnswerFirstBlocks: false,
        altCoverageRatio: 1,
        avgParagraphWords: 10,
        hasQuestionHeadings: false,
        hasWebSiteSearchAction: false,
        hasPersonSameAs: false,
        hasFaqPageSchema: false,
        hasJsonLd: true,
        hasNav: true,
        internalLinksCount: 2,
        hasDataNosnippet: false,
        hasStatistics: false,
        htmlLang: "ru",
        hasSemanticMain: false,
        hasSemanticArticle: false,
        hasHreflang: false,
        hasDetailsSummary: false,
        hasAnchorLinks: false,
        hasFeedLink: false,
        textHtmlRatio: 0.05,
        hasRobotsSnippetDirectives: false,
        hasArticlePublisher: false,
        hasDateModifiedSchema: false,
        hasOrganizationSameAs: false,
      },
    },
    pages: [],
    discoveredUrls: [
      "https://example.com/",
      "https://example.com/about",
      "https://example.com/contacts",
      "https://example.com/privacy",
    ],
    robotsTxt: { exists: true, content: "User-agent: *\nDisallow: /admin/", error: null },
    sitemap: {
      exists: true,
      urls: ["https://example.com/"],
      nestedSitemaps: [],
      lastmods: ["2026-01-15"],
      hasRecentLastmod: true,
      error: null,
    },
    headers: {
      "content-encoding": "gzip",
      "cache-control": "public, max-age=3600",
      "strict-transport-security": "max-age=31536000",
    },
    httpRedirect: {
      httpUrl: "http://example.com/",
      httpsUrl: "https://example.com/",
      redirectsToHttps: true,
      status: 301,
    },
    wwwRedirect: { hasWww: false, hasNonWww: true, consistent: true },
    brokenLinks: [],
    linkStatuses: [],
    ...overrides,
  };
}

describe("checklist checks", () => {
  it("passes HTTPS check for secure sites", () => {
    const result = CHECK_FUNCTIONS["domain.https"]!(createSnapshot());
    expect(result.status).toBe("pass");
  });

  it("fails HTTPS check for insecure sites", () => {
    const result = CHECK_FUNCTIONS["domain.https"]!(
      createSnapshot({ siteUrl: "http://example.com/" }),
    );
    expect(result.status).toBe("fail");
  });

  it("detects missing robots.txt", () => {
    const result = CHECK_FUNCTIONS["indexing.robots-exists"]!(
      createSnapshot({
        robotsTxt: { exists: false, content: "", error: null },
      }),
    );
    expect(result.status).toBe("fail");
  });

  it("detects missing og:title", () => {
    const snapshot = createSnapshot();
    if (snapshot.homepage) {
      snapshot.homepage.details.og.title = "";
    }
    const result = CHECK_FUNCTIONS["og.title"]!(snapshot);
    expect(result.status).toBe("fail");
  });

  it("returns affected URLs for title length warnings", () => {
    const snapshot = createSnapshot({
      pages: [
        {
          url: "https://example.com/short",
          title: "Короткий",
          description: "Описание достаточной длины для проверки метаданных и SEO чеклиста на сайте example.com с полезным контентом.",
          keywords: "",
          h1: "H1",
          bodyText: "контент",
          status: 200,
          error: null,
          html: "<html></html>",
          responseTimeMs: 100,
          details: createSnapshot().homepage!.details,
        },
        {
          url: "https://example.com/also-short",
          title: "Тоже короткий",
          description: "Описание достаточной длины для проверки метаданных и SEO чеклиста на сайте example.com с полезным контентом.",
          keywords: "",
          h1: "H1",
          bodyText: "контент",
          status: 200,
          error: null,
          html: "<html></html>",
          responseTimeMs: 100,
          details: createSnapshot().homepage!.details,
        },
      ],
    });

    const result = CHECK_FUNCTIONS["metadata.title-length"]!(snapshot);
    expect(result.status).toBe("warning");
    expect(result.message).toContain("2 стр.");
    expect(result.affectedUrls).toEqual([
      "https://example.com/short",
      "https://example.com/also-short",
    ]);
  });
});
