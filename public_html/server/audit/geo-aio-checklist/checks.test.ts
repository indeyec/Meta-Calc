import { describe, expect, it } from "vitest";
import { GEO_AIO_CHECK_FUNCTIONS } from "./checks";
import type { GeoAioSnapshot } from "./types";

function baseSnapshot(overrides: Partial<GeoAioSnapshot> = {}): GeoAioSnapshot {
  const snapshot: GeoAioSnapshot = {
    siteUrl: "https://example.com/",
    origin: "https://example.com",
    homepage: {
      url: "https://example.com/",
      title: "Example",
      description: "Description",
      keywords: "",
      h1: "H1",
      bodyText: "x".repeat(600),
      status: 200,
      error: null,
      html: '<html><head><meta charset="utf-8"></head><body><h1>H1</h1></body></html>',
      responseTimeMs: 500,
      details: {
        canonical: "https://example.com/",
        robotsMeta: "index, follow",
        viewport: true,
        og: { title: "t", description: "d", image: "i", url: "u" },
        twitterCard: "",
        schemaTypes: ["Organization", "FAQPage"],
        h1Count: 1,
        h2Count: 2,
        h3Count: 1,
        images: [{ src: "/a.jpg", alt: "alt", loading: "" }],
        hasVideo: false,
        hasTable: true,
        hasList: true,
        hasFaq: true,
        hasCta: false,
        hasPhone: true,
        hasEmail: true,
        hasDate: true,
        hasAuthor: true,
        hasTldr: false,
        hasQaStructure: true,
        hasSourceLinks: false,
        hasMap: false,
        hasChat: false,
        hasForm: false,
        mixedContentUrls: [],
        scriptSources: [],
        linkHrefs: Array.from({ length: 12 }, (_, i) => `/page-${i}`),
        stylesheetHrefs: [],
        preloadFonts: false,
        lazyLoadImages: false,
        modernImageFormats: false,
        bodyText: "x".repeat(600),
        bodyTextLength: 600,
        charsetUtf8: true,
        headingHierarchyValid: true,
        hasAnswerFirstBlocks: true,
        altCoverageRatio: 1,
        avgParagraphWords: 80,
        hasQuestionHeadings: true,
        hasWebSiteSearchAction: true,
        hasPersonSameAs: false,
        hasFaqPageSchema: true,
        hasJsonLd: true,
        hasNav: true,
        internalLinksCount: 12,
        hasDataNosnippet: false,
        hasStatistics: true,
        htmlLang: "ru",
        hasSemanticMain: true,
        hasSemanticArticle: false,
        hasHreflang: false,
        hasDetailsSummary: false,
        hasAnchorLinks: false,
        hasFeedLink: false,
        textHtmlRatio: 0.08,
        hasRobotsSnippetDirectives: false,
        hasArticlePublisher: false,
        hasDateModifiedSchema: false,
        hasOrganizationSameAs: false,
      },
    },
    pages: [],
    discoveredUrls: ["https://example.com/", "https://example.com/about"],
    robotsTxt: {
      exists: true,
      content: "User-agent: GPTBot\nAllow: /\nUser-agent: *\nAllow: /",
      error: null,
    },
    sitemap: {
      exists: true,
      urls: [],
      nestedSitemaps: [],
      lastmods: [],
      hasRecentLastmod: false,
      error: null,
    },
    headers: {},
    httpRedirect: {
      httpUrl: "http://example.com/",
      httpsUrl: "https://example.com/",
      redirectsToHttps: true,
      status: 301,
    },
    wwwRedirect: { hasWww: false, hasNonWww: true, consistent: true },
    brokenLinks: [],
    linkStatuses: [],
    llmsTxt: {
      exists: true,
      content: "# Site\n\nDescription\n\n- [Home](https://example.com/)",
      hasHeading: true,
      hasDescription: true,
      hasLinks: true,
      hasSections: true,
      hasFullLink: false,
      error: null,
    },
    aiDataJson: {
      exists: false,
      valid: false,
      fields: [],
      error: "HTTP 404",
    },
    pagesChecked: 1,
    markdownMirrors: [],
    ...overrides,
  };
  if (snapshot.homepage && snapshot.pages.length === 0) {
    snapshot.pages = [snapshot.homepage];
  }
  return snapshot;
}

describe("geo-aio checks", () => {
  it("passes HTTPS check", () => {
    const result = GEO_AIO_CHECK_FUNCTIONS["tech.https"]!(baseSnapshot());
    expect(result.status).toBe("pass");
  });

  it("fails SPA content check", () => {
    const snapshot = baseSnapshot();
    if (snapshot.homepage) {
      snapshot.homepage.details.bodyTextLength = 100;
      snapshot.pages = [snapshot.homepage];
    }
    const result = GEO_AIO_CHECK_FUNCTIONS["tech.html-content"]!(snapshot);
    expect(result.status).toBe("fail");
  });

  it("detects blocked AI crawlers", () => {
    const snapshot = baseSnapshot({
      robotsTxt: {
        exists: true,
        content: "User-agent: GPTBot\nDisallow: /",
        error: null,
      },
    });
    const result = GEO_AIO_CHECK_FUNCTIONS["tech.ai-crawlers"]!(snapshot);
    expect(result.status).toBe("fail");
  });

  it("passes TL;DR check when present", () => {
    const snapshot = baseSnapshot();
    if (snapshot.homepage) {
      snapshot.homepage.details.hasTldr = true;
      snapshot.pages = [snapshot.homepage];
    }
    const result = GEO_AIO_CHECK_FUNCTIONS["content.tldr"]!(snapshot);
    expect(result.status).toBe("pass");
  });

  it("fails broken links check", () => {
    const result = GEO_AIO_CHECK_FUNCTIONS["tech.broken-links"]!(
      baseSnapshot({ brokenLinks: ["https://example.com/missing"] }),
    );
    expect(result.status).toBe("fail");
  });

  it("passes html lang check", () => {
    const result = GEO_AIO_CHECK_FUNCTIONS["tech.html-lang"]!(baseSnapshot());
    expect(result.status).toBe("pass");
  });

  it("reports markdown mirror coverage", () => {
    const result = GEO_AIO_CHECK_FUNCTIONS["llm.markdown-mirrors"]!(
      baseSnapshot({
        markdownMirrors: [
          { pageUrl: "https://example.com/", mirrorUrl: null, found: false },
          {
            pageUrl: "https://example.com/about",
            mirrorUrl: "https://example.com/about.md",
            found: true,
          },
        ],
      }),
    );
    expect(result.status).toBe("warning");
    expect(result.message).toContain("1/2");
  });
});
