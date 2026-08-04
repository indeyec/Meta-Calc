import {
  hasSchemaType,
  PAGE_URL_PATTERNS,
  urlMatchesPatterns,
} from "../../crawler/parse-html";
import { allAiCrawlersAllowed } from "./ai-robots";
import type { GeoAioSnapshot } from "./types";

export type GeoAioCheckResult = {
  status: "pass" | "fail" | "warning";
  message?: string;
};

export type GeoAioCheckFn = (snapshot: GeoAioSnapshot) => GeoAioCheckResult;

function pass(message?: string): GeoAioCheckResult {
  return { status: "pass", message };
}

function fail(message?: string): GeoAioCheckResult {
  return { status: "fail", message };
}

function warn(message?: string): GeoAioCheckResult {
  return { status: "warning", message };
}

function homepage(snapshot: GeoAioSnapshot) {
  return snapshot.homepage;
}

function allPages(snapshot: GeoAioSnapshot) {
  return snapshot.pages;
}

function discoveredHasPattern(snapshot: GeoAioSnapshot, patterns: RegExp[]): boolean {
  return snapshot.discoveredUrls.some((url) => urlMatchesPatterns(url, patterns));
}

function pagesWithSingleH1(snapshot: GeoAioSnapshot): GeoAioCheckResult {
  const invalid = allPages(snapshot).filter((page) => page.details.h1Count !== 1);
  if (allPages(snapshot).length === 0) {
    return fail("Страницы не загружены");
  }
  return invalid.length === 0
    ? pass(`Проверено ${allPages(snapshot).length} стр.`)
    : fail(`H1 ≠ 1 на ${invalid.length} стр.`);
}

function hasExternalLinks(snapshot: GeoAioSnapshot): boolean {
  const hp = homepage(snapshot);
  if (!hp) {
    return false;
  }
  return hp.details.linkHrefs.some((href) => href.startsWith("http"));
}

export const GEO_AIO_CHECK_FUNCTIONS: Record<string, GeoAioCheckFn> = {
  "tech.ai-crawlers": (s) => {
    if (!s.robotsTxt.exists) {
      return warn("robots.txt отсутствует — проверьте доступ AI-ботов вручную");
    }
    const { allowed, blocked } = allAiCrawlersAllowed(s.robotsTxt.content);
    return allowed
      ? pass("AI-краулеры не заблокированы")
      : fail(`Заблокированы: ${blocked.join(", ")}`);
  },

  "tech.sitemap": (s) =>
    s.sitemap.exists ? pass() : fail("sitemap.xml не найден"),

  "tech.https": (s) =>
    s.siteUrl.startsWith("https://") ? pass() : fail("Сайт не на HTTPS"),

  "tech.viewport": (s) => {
    const hp = homepage(s);
    return hp?.details.viewport ? pass() : fail("meta viewport не найден");
  },

  "tech.html-content": (s) => {
    const hp = homepage(s);
    const len = hp?.details.bodyTextLength ?? 0;
    if (len >= 500) {
      return pass(`${len} символов в HTML`);
    }
    return fail(
      `${len} символов — возможна SPA без SSR/prerender (нужно >500)`,
    );
  },

  "tech.ttfb": (s) => {
    const ms = s.homepage?.responseTimeMs;
    if (ms === null || ms === undefined) {
      return warn("Не удалось измерить TTFB");
    }
    if (ms < 800) {
      return pass(`${ms} мс`);
    }
    if (ms <= 2000) {
      return warn(`${ms} мс (рекомендуется < 800)`);
    }
    return fail(`${ms} мс (> 2000)`);
  },

  "tech.robots": (s) => {
    if (!s.robotsTxt.exists) {
      return fail("robots.txt не найден");
    }
    const valid = /User-agent\s*:/i.test(s.robotsTxt.content);
    return valid ? pass() : warn("Нестандартный формат robots.txt");
  },

  "tech.sitemap-in-robots": (s) => {
    if (!s.robotsTxt.exists) {
      return fail("robots.txt отсутствует");
    }
    return /Sitemap:\s*https?:\/\//i.test(s.robotsTxt.content)
      ? pass()
      : warn("Sitemap не указан в robots.txt");
  },

  "tech.no-noindex": (s) => {
    const hp = homepage(s);
    if (!hp) {
      return fail("Главная не загружена");
    }
    return /noindex/i.test(hp.details.robotsMeta)
      ? fail("Главная с noindex")
      : pass();
  },

  "tech.charset": (s) => {
    const hp = homepage(s);
    return hp?.details.charsetUtf8 ? pass() : warn("charset=utf-8 не найден");
  },

  "tech.broken-links": (s) =>
    s.brokenLinks.length === 0
      ? pass()
      : fail(`Битые ссылки: ${s.brokenLinks.length}`),

  "tech.html-lang": (s) => {
    const hp = homepage(s);
    const lang = hp?.details.htmlLang ?? "";
    return lang.length >= 2 ? pass(`lang="${lang}"`) : fail("Атрибут lang не найден");
  },

  "llm.file": (s) =>
    s.llmsTxt.exists ? pass() : warn("llms.txt не найден (рекомендуется)"),

  "llm.structure": (s) => {
    if (!s.llmsTxt.exists) {
      return warn("llms.txt отсутствует");
    }
    const { hasHeading, hasDescription, hasLinks } = s.llmsTxt;
    if (hasHeading && hasDescription && hasLinks) {
      return pass();
    }
    const missing: string[] = [];
    if (!hasHeading) {
      missing.push("заголовок #");
    }
    if (!hasDescription) {
      missing.push("описание");
    }
    if (!hasLinks) {
      missing.push("ссылки");
    }
    return warn(`Не хватает: ${missing.join(", ")}`);
  },

  "llm.ai-data": (s) => {
    if (!s.aiDataJson.exists) {
      return warn("ai-data.json не найден (опционально)");
    }
    return s.aiDataJson.valid
      ? pass(`Поля: ${s.aiDataJson.fields.join(", ")}`)
      : warn(`Не все поля: ${s.aiDataJson.fields.join(", ") || "нет"}`);
  },

  "llm.sections": (s) => {
    if (!s.llmsTxt.exists) {
      return warn("llms.txt отсутствует");
    }
    return s.llmsTxt.hasSections ? pass() : warn("Нет секций ## в llms.txt");
  },

  "llm.full-link": (s) => {
    if (!s.llmsTxt.exists) {
      return warn("llms.txt отсутствует");
    }
    return s.llmsTxt.hasFullLink
      ? pass()
      : warn("Ссылка на llms-full.txt не найдена");
  },

  "llm.markdown-mirrors": (s) => {
    const mirrors = s.markdownMirrors;
    if (mirrors.length === 0) {
      return warn("Страницы не проверены");
    }
    const found = mirrors.filter((mirror) => mirror.found).length;
    const total = mirrors.length;
    if (found === 0) {
      return warn(`Markdown-зеркала не найдены (0/${total})`);
    }
    if (found < total) {
      return warn(`Найдено ${found}/${total} .md-зеркал`);
    }
    return pass(`${found}/${total} страниц с .md-зеркалом`);
  },

  "schema.organization": (s) => {
    const hp = homepage(s);
    if (!hp) {
      return fail("Главная не загружена");
    }
    const types = hp.details.schemaTypes;
    const ok =
      hasSchemaType(types, "Organization") ||
      hasSchemaType(types, "LocalBusiness") ||
      hasSchemaType(types, "Corporation");
    return ok ? pass() : fail("Organization/LocalBusiness не найдена");
  },

  "schema.website": (s) => {
    const hp = homepage(s);
    if (!hp) {
      return fail("Главная не загружена");
    }
    if (!hasSchemaType(hp.details.schemaTypes, "WebSite")) {
      return warn("WebSite schema не найдена");
    }
    return hp.details.hasWebSiteSearchAction
      ? pass("WebSite + SearchAction")
      : warn("WebSite без SearchAction");
  },

  "schema.article": (s) => {
    const blogPages = allPages(s).filter((page) =>
      urlMatchesPatterns(page.url, PAGE_URL_PATTERNS.blog),
    );
    if (blogPages.length === 0) {
      return warn("Страницы блога не найдены в выборке");
    }
    const withArticle = blogPages.filter(
      (page) =>
        hasSchemaType(page.details.schemaTypes, "Article") ||
        hasSchemaType(page.details.schemaTypes, "BlogPosting"),
    );
    return withArticle.length > 0
      ? pass(`${withArticle.length} стр. с Article/BlogPosting`)
      : warn("Article/BlogPosting не найдена на страницах блога");
  },

  "schema.faq": (s) => {
    const hasFaq = allPages(s).some(
      (page) =>
        page.details.hasFaqPageSchema ||
        page.details.hasFaq ||
        hasSchemaType(page.details.schemaTypes, "FAQPage"),
    );
    return hasFaq ? pass() : fail("FAQPage или FAQ-блок не найден");
  },

  "schema.howto": (s) => {
    const hasHowTo = allPages(s).some((page) =>
      hasSchemaType(page.details.schemaTypes, "HowTo"),
    );
    return hasHowTo ? pass() : warn("HowTo schema не найдена");
  },

  "schema.person": (s) => {
    const hasPerson = allPages(s).some(
      (page) =>
        hasSchemaType(page.details.schemaTypes, "Person") ||
        page.details.hasPersonSameAs,
    );
    return hasPerson ? pass() : warn("Person schema не найдена");
  },

  "schema.product": (s) => {
    const productPages = allPages(s).filter((page) =>
      urlMatchesPatterns(page.url, PAGE_URL_PATTERNS.prices),
    );
    if (productPages.length === 0) {
      return warn("Товарные страницы не найдены в выборке");
    }
    const withProduct = productPages.filter((page) =>
      hasSchemaType(page.details.schemaTypes, "Product"),
    );
    return withProduct.length > 0 ? pass() : warn("Product schema не найдена");
  },

  "schema.jsonld": (s) => {
    const hasJsonLd = allPages(s).some((page) => page.details.hasJsonLd);
    return hasJsonLd ? pass() : fail("JSON-LD не найден");
  },

  "schema.publisher": (s) => {
    const hasPublisher = allPages(s).some((page) => page.details.hasArticlePublisher);
    return hasPublisher ? pass() : warn("publisher в Article/BlogPosting не найден");
  },

  "schema.date-modified": (s) => {
    const hasModified = allPages(s).some((page) => page.details.hasDateModifiedSchema);
    return hasModified ? pass() : warn("dateModified в schema не найден");
  },

  "schema.org-sameas": (s) => {
    const hp = homepage(s);
    if (!hp) {
      return fail("Главная не загружена");
    }
    return hp.details.hasOrganizationSameAs
      ? pass()
      : warn("sameAs у Organization не найден");
  },

  "schema.qapage": (s) => {
    const hasQa = allPages(s).some((page) =>
      hasSchemaType(page.details.schemaTypes, "QAPage"),
    );
    return hasQa ? pass() : warn("QAPage schema не найдена");
  },

  "schema.itemlist": (s) => {
    const hasList = allPages(s).some((page) =>
      hasSchemaType(page.details.schemaTypes, "ItemList"),
    );
    return hasList ? pass() : warn("ItemList schema не найдена");
  },

  "schema.video": (s) => {
    const hasVideo = allPages(s).some(
      (page) =>
        page.details.hasVideo ||
        hasSchemaType(page.details.schemaTypes, "VideoObject"),
    );
    return hasVideo ? pass() : warn("VideoObject / video не найдены");
  },

  "schema.service": (s) => {
    const hasService = allPages(s).some(
      (page) =>
        hasSchemaType(page.details.schemaTypes, "Service") ||
        hasSchemaType(page.details.schemaTypes, "SoftwareApplication"),
    );
    return hasService ? pass() : warn("Service/SoftwareApplication не найдены");
  },

  "content.single-h1": pagesWithSingleH1,

  "content.heading-hierarchy": (s) => {
    const invalid = allPages(s).filter((page) => !page.details.headingHierarchyValid);
    if (allPages(s).length === 0) {
      return fail("Страницы не загружены");
    }
    return invalid.length === 0
      ? pass()
      : warn(`Пропуски уровней на ${invalid.length} стр.`);
  },

  "content.faq": (s) => {
    const hasFaq = allPages(s).some(
      (page) =>
        page.details.hasFaq ||
        page.details.hasFaqPageSchema ||
        page.details.hasQaStructure,
    );
    return hasFaq ? pass() : fail("FAQ-блок не найден");
  },

  "content.answer-first": (s) => {
    const hp = homepage(s);
    return hp?.details.hasAnswerFirstBlocks
      ? pass()
      : warn("Answer-first блоки после H2 не найдены");
  },

  "content.tables": (s) => {
    const hasTable = allPages(s).some((page) => page.details.hasTable);
    return hasTable ? pass() : warn("HTML-таблицы не найдены");
  },

  "content.lists": (s) => {
    const hasList = allPages(s).some((page) => page.details.hasList);
    return hasList ? pass() : warn("Списки ul/ol не найдены");
  },

  "content.alt": (s) => {
    const pagesWithImages = allPages(s).filter((page) => page.details.images.length > 0);
    if (pagesWithImages.length === 0) {
      return warn("Изображения не найдены");
    }
    const lowAlt = pagesWithImages.filter(
      (page) => page.details.altCoverageRatio < 0.8,
    );
    return lowAlt.length === 0
      ? pass("≥80% alt на проверенных стр.")
      : warn(`<80% alt на ${lowAlt.length} стр.`);
  },

  "content.dates": (s) => {
    const hasDates = allPages(s).some(
      (page) => page.details.hasDate || /datepublished|datemodified/i.test(page.html),
    );
    return hasDates ? pass() : warn("Даты публикации/обновления не найдены");
  },

  "content.paragraphs": (s) => {
    const pages = allPages(s).filter((page) => page.details.avgParagraphWords > 0);
    if (pages.length === 0) {
      return warn("Абзацы не найдены");
    }
    const long = pages.filter((page) => page.details.avgParagraphWords >= 150);
    return long.length === 0
      ? pass("Средняя длина абзаца < 150 слов")
      : warn(`Длинные абзацы на ${long.length} стр.`);
  },

  "content.question-headings": (s) => {
    const hasQuestions = allPages(s).some((page) => page.details.hasQuestionHeadings);
    return hasQuestions ? pass() : warn("Вопросные заголовки H2/H3 не найдены");
  },

  "content.tldr": (s) => {
    const hp = homepage(s);
    return hp?.details.hasTldr ? pass() : warn("TL;DR / краткое резюме не найдено");
  },

  "content.qa-structure": (s) => {
    const hasQa = allPages(s).some((page) => page.details.hasQaStructure);
    return hasQa ? pass() : warn("Структура «вопрос — ответ» не найдена");
  },

  "content.logical-blocks": (s) => {
    const hp = homepage(s);
    const blocks = hp?.details.h2Count ?? 0;
    return blocks >= 2 ? pass(`${blocks} H2`) : warn("Мало логических блоков (<2 H2)");
  },

  "eeat.about": (s) =>
    discoveredHasPattern(s, PAGE_URL_PATTERNS.about)
      ? pass()
      : fail('Страница «О нас» не найдена'),

  "eeat.contacts": (s) => {
    const hp = homepage(s);
    const hasContactsPage = discoveredHasPattern(s, PAGE_URL_PATTERNS.contacts);
    const hasContactBlock =
      Boolean(hp?.details.hasPhone) || Boolean(hp?.details.hasEmail);
    return hasContactsPage || hasContactBlock
      ? pass()
      : fail("Контакты не найдены");
  },

  "eeat.authors": (s) => {
    const hasAuthor = allPages(s).some((page) => page.details.hasAuthor);
    const hasAuthorPage = discoveredHasPattern(s, PAGE_URL_PATTERNS.authors);
    return hasAuthor || hasAuthorPage ? pass() : fail("Информация об авторах не найдена");
  },

  "eeat.sources": (s) => {
    const hp = homepage(s);
    if (hasExternalLinks(s)) {
      return pass();
    }
    return hp?.details.hasSourceLinks
      ? pass()
      : warn("Ссылки на первоисточники не найдены");
  },

  "arch.internal-links": (s) => {
    const hp = homepage(s);
    const count = hp?.details.internalLinksCount ?? 0;
    return count >= 10 ? pass(`${count} внутренних ссылок`) : warn(`${count} ссылок (нужно ≥10)`);
  },

  "arch.canonical": (s) => {
    const missing = allPages(s).filter((page) => !page.details.canonical);
    if (allPages(s).length === 0) {
      return fail("Страницы не загружены");
    }
    return missing.length === 0
      ? pass()
      : warn(`Без canonical: ${missing.length} стр.`);
  },

  "arch.title-description": (s) => {
    const missing = allPages(s).filter(
      (page) => !page.title.trim() || !page.description.trim(),
    );
    if (allPages(s).length === 0) {
      return fail("Страницы не загружены");
    }
    return missing.length === 0
      ? pass()
      : fail(`Без title/description: ${missing.length} стр.`);
  },

  "arch.nav": (s) => {
    const hp = homepage(s);
    return hp?.details.hasNav ? pass() : warn("<nav> или меню не найдено");
  },

  "arch.privacy": (s) =>
    discoveredHasPattern(s, PAGE_URL_PATTERNS.privacy)
      ? pass()
      : warn("Страница политики конфиденциальности не найдена"),

  "arch.terms": (s) =>
    discoveredHasPattern(s, PAGE_URL_PATTERNS.terms)
      ? pass()
      : warn("Пользовательское соглашение не найдено"),

  "sem.semantic-tags": (s) => {
    const hp = homepage(s);
    const ok = Boolean(hp?.details.hasSemanticMain || hp?.details.hasSemanticArticle);
    return ok ? pass() : warn("Теги <main> или <article> не найдены");
  },

  "sem.anchor-links": (s) => {
    const hasAnchors = allPages(s).some((page) => page.details.hasAnchorLinks);
    return hasAnchors ? pass() : warn("Якорные ссылки не найдены");
  },

  "sem.details-summary": (s) => {
    const hasDetails = allPages(s).some((page) => page.details.hasDetailsSummary);
    return hasDetails ? pass() : warn("<details>/<summary> не найдены");
  },

  "sem.text-ratio": (s) => {
    const hp = homepage(s);
    const ratio = hp?.details.textHtmlRatio ?? 0;
    const percent = Math.round(ratio * 1000) / 10;
    if (ratio >= 0.05) {
      return pass(`${percent}%`);
    }
    if (ratio >= 0.02) {
      return warn(`${percent}% (рекомендуется ≥5%)`);
    }
    return fail(`${percent}% — возможен thin content`);
  },

  "sem.hreflang": (s) => {
    const hasHreflang = allPages(s).some((page) => page.details.hasHreflang);
    return hasHreflang ? pass() : warn("hreflang не найден (нужен для мультиязычности)");
  },

  "sem.feed": (s) => {
    const hasFeed = allPages(s).some((page) => page.details.hasFeedLink);
    return hasFeed ? pass() : warn("RSS/Atom feed не найден");
  },

  "sem.robots-snippet": (s) => {
    const hasDirectives = allPages(s).some(
      (page) => page.details.hasRobotsSnippetDirectives,
    );
    return hasDirectives
      ? pass()
      : warn("max-snippet / max-image-preview не заданы");
  },

  "sem.sitemap-freshness": (s) => {
    if (!s.sitemap.exists) {
      return fail("sitemap.xml не найден");
    }
    if (s.sitemap.lastmods.length === 0) {
      return warn("lastmod в sitemap не найден");
    }
    return s.sitemap.hasRecentLastmod
      ? pass(`lastmod: ${s.sitemap.lastmods.length} URL`)
      : warn("Нет свежих lastmod (<90 дней)");
  },

  "extra.speakable": (s) => {
    const hasSpeakable = allPages(s).some((page) =>
      hasSchemaType(page.details.schemaTypes, "SpeakableSpecification"),
    );
    return hasSpeakable ? pass() : warn("Speakable schema не найдена");
  },

  "extra.breadcrumb": (s) => {
    const hasBreadcrumb = allPages(s).some((page) =>
      hasSchemaType(page.details.schemaTypes, "BreadcrumbList"),
    );
    return hasBreadcrumb ? pass() : warn("BreadcrumbList не найдена");
  },

  "extra.og": (s) => {
    const hp = homepage(s);
    if (!hp) {
      return fail("Главная не загружена");
    }
    const { og } = hp.details;
    const complete = Boolean(og.title && og.description && og.image);
    return complete ? pass() : warn("Не все og:title/description/image");
  },

  "extra.nosnippet": (s) => {
    const hasNosnippet = allPages(s).some((page) => page.details.hasDataNosnippet);
    return hasNosnippet ? pass() : warn("data-nosnippet не используется");
  },

  "extra.statistics": (s) => {
    const hasStats = allPages(s).some((page) => page.details.hasStatistics);
    return hasStats ? pass() : warn("Статистика/цифры в тексте не найдены");
  },

  "extra.reviews": (s) => {
    const hasReviews = allPages(s).some(
      (page) =>
        hasSchemaType(page.details.schemaTypes, "Review") ||
        hasSchemaType(page.details.schemaTypes, "AggregateRating"),
    );
    const hasReviewPage = discoveredHasPattern(s, PAGE_URL_PATTERNS.reviews);
    return hasReviews || hasReviewPage ? pass() : warn("Review/Rating не найдены");
  },

  "extra.twitter": (s) => {
    const hp = homepage(s);
    if (!hp) {
      return fail("Главная не загружена");
    }
    return hp.details.twitterCard.trim()
      ? pass(hp.details.twitterCard)
      : warn("twitter:card не найден");
  },

  "extra.defined-term": (s) => {
    const hasTerm = allPages(s).some((page) =>
      hasSchemaType(page.details.schemaTypes, "DefinedTerm"),
    );
    return hasTerm ? pass() : warn("DefinedTerm schema не найдена");
  },
};
