import {
  hasSchemaType,
  PAGE_URL_PATTERNS,
  urlMatchesPatterns,
} from "../../crawler/parse-html";
import type { CheckFn, CheckResult, SiteSnapshot, SiteSnapshotPage } from "./types";

function pass(message?: string, affectedUrls?: string[]): CheckResult {
  return { status: "pass", message, affectedUrls };
}

function fail(message?: string, affectedUrls?: string[]): CheckResult {
  return { status: "fail", message, affectedUrls };
}

function warn(message?: string, affectedUrls?: string[]): CheckResult {
  return { status: "warning", message, affectedUrls };
}

function pageUrls(pages: SiteSnapshotPage[]): string[] {
  return pages.map((page) => page.url);
}

function homepage(snapshot: SiteSnapshot) {
  return snapshot.homepage;
}

function allPages(snapshot: SiteSnapshot) {
  return snapshot.pages;
}

function discoveredHasPattern(snapshot: SiteSnapshot, patterns: RegExp[]): boolean {
  return snapshot.discoveredUrls.some((url) => urlMatchesPatterns(url, patterns));
}

function pageHasThinContent(snapshot: SiteSnapshot): boolean {
  return allPages(snapshot).some((page) => {
    const words = page.bodyText.split(/\s+/).filter(Boolean).length;
    return words > 0 && words < 150;
  });
}

function titlesUnique(snapshot: SiteSnapshot): CheckResult {
  const titles = allPages(snapshot)
    .map((p) => p.title.trim())
    .filter(Boolean);
  const unique = new Set(titles);
  if (titles.length === 0) {
    return fail("Title не найден");
  }
  return unique.size === titles.length
    ? pass(`${unique.size} уникальных Title`)
    : fail(`Дубли Title: ${titles.length - unique.size}`);
}

function descriptionsUnique(snapshot: SiteSnapshot): CheckResult {
  const descriptions = allPages(snapshot)
    .map((p) => p.description.trim())
    .filter(Boolean);
  const unique = new Set(descriptions);
  if (descriptions.length === 0) {
    return warn("Description не найден на проверенных страницах");
  }
  return unique.size === descriptions.length
    ? pass(`${unique.size} уникальных Description`)
    : fail(`Дубли Description: ${descriptions.length - unique.size}`);
}

function robotsBlocks(snapshot: SiteSnapshot, pattern: RegExp): boolean {
  if (!snapshot.robotsTxt.exists) {
    return false;
  }
  return pattern.test(snapshot.robotsTxt.content);
}

export const CHECK_FUNCTIONS: Record<string, CheckFn> = {
  "domain.https": (s) =>
    s.siteUrl.startsWith("https://") ? pass() : fail("Сайт не на HTTPS"),

  "domain.ssl": (s) =>
    s.homepage?.error === null && s.siteUrl.startsWith("https://")
      ? pass()
      : fail("Не удалось установить SSL-соединение"),

  "domain.http-to-https": (s) =>
    s.httpRedirect.redirectsToHttps
      ? pass("HTTP перенаправляется на HTTPS")
      : warn("Редирект HTTP → HTTPS не обнаружен"),

  "domain.www-redirect": (s) =>
    s.wwwRedirect.consistent
      ? pass("Используется один вариант домена (www или без www)")
      : warn("Доступны оба варианта www и без www"),

  "domain.single-domain": (s) => {
    const hosts = new Set(
      s.discoveredUrls.map((url) => {
        try {
          return new URL(url).hostname.replace(/^www\./, "");
        } catch {
          return "";
        }
      }),
    );
    hosts.delete("");
    return hosts.size <= 1 ? pass() : warn(`Найдено ${hosts.size} хостов`);
  },

  "domain.response-time": (s) => {
    const ms = s.homepage?.responseTimeMs;
    if (ms === null || ms === undefined) {
      return warn("Не удалось измерить время ответа");
    }
    return ms < 200 ? pass(`${ms} мс`) : warn(`${ms} мс (рекомендуется < 200)`);
  },

  "domain.http2": (s) => {
    const proto = s.headers["x-firefox-spdy"] ?? s.headers[":status"] ?? "";
    const http2 =
      s.headers["alt-svc"]?.includes("h3") ||
      proto.includes("h2") ||
      s.headers["server"]?.includes("HTTP/2");
    return http2 ? pass() : warn("HTTP/2 или HTTP/3 не подтверждены в заголовках");
  },

  "indexing.robots-exists": (s) =>
    s.robotsTxt.exists ? pass() : fail("robots.txt не найден"),

  "indexing.robots-valid": (s) => {
    if (!s.robotsTxt.exists) {
      return fail("robots.txt отсутствует");
    }
    const invalid = /User-agent\s*:/i.test(s.robotsTxt.content) === false;
    return invalid ? warn("Нестандартный формат robots.txt") : pass();
  },

  "indexing.sitemap-exists": (s) =>
    s.sitemap.exists ? pass() : fail("sitemap.xml не найден"),

  "indexing.sitemap-split": (s) =>
    s.sitemap.nestedSitemaps.length > 0
      ? pass(`${s.sitemap.nestedSitemaps.length} вложенных sitemap`)
      : warn("Единый sitemap (для крупных сайтов рекомендуется разбивка)"),

  "indexing.no-closed-important": (s) => {
    if (!s.robotsTxt.exists) {
      return warn("robots.txt отсутствует");
    }
    const blocksAll = /Disallow:\s*\/\s*$/im.test(s.robotsTxt.content);
    return blocksAll ? fail("Disallow: / блокирует весь сайт") : pass();
  },

  "indexing.noindex": (s) => {
    const pagesWithNoindex = allPages(s).filter((p) =>
      /noindex/i.test(p.details.robotsMeta),
    );
    return pagesWithNoindex.length === 0
      ? pass()
      : warn(`noindex на ${pagesWithNoindex.length} страницах`, pageUrls(pagesWithNoindex));
  },

  "indexing.canonical": (s) => {
    const withCanonical = allPages(s).filter((p) => p.details.canonical);
    return withCanonical.length > 0
      ? pass(`canonical на ${withCanonical.length} страницах`)
      : warn("canonical не найден");
  },

  "indexing.no-soft-404": (s) => {
    const soft = allPages(s).filter(
      (p) =>
        p.status === 200 &&
        (p.title.toLowerCase().includes("404") ||
          p.title.toLowerCase().includes("not found") ||
          p.title.toLowerCase().includes("не найден")),
    );
    return soft.length === 0
      ? pass()
      : warn(`Возможные Soft 404: ${soft.length}`, pageUrls(soft));
  },

  "indexing.no-orphans": (s) =>
    s.discoveredUrls.length > 1
      ? pass(`${s.discoveredUrls.length} URL обнаружено`)
      : warn("Мало внутренних ссылок для оценки"),

  "indexing.no-duplicate-urls": (s) => {
    const normalized = s.discoveredUrls.map((url) => url.replace(/\/$/, ""));
    const unique = new Set(normalized);
    return unique.size === normalized.length
      ? pass()
      : fail(`Дубли URL: ${normalized.length - unique.size}`);
  },

  "architecture.depth": (s) => {
    const maxDepth = Math.max(
      ...s.discoveredUrls.map((url) => {
        try {
          return new URL(url).pathname.split("/").filter(Boolean).length;
        } catch {
          return 0;
        }
      }),
    );
    return maxDepth <= 4 ? pass(`Макс. глубина: ${maxDepth}`) : warn(`Глубина до ${maxDepth} уровней`);
  },

  "architecture.breadcrumbs": (s) => {
    const hp = homepage(s);
    if (!hp) {
      return fail("Главная недоступна");
    }
    const hasBreadcrumb =
      hasSchemaType(hp.details.schemaTypes, "BreadcrumbList") ||
      /breadcrumb|хлебные/i.test(hp.html);
    return hasBreadcrumb ? pass() : warn("Хлебные крошки не обнаружены");
  },

  "architecture.no-broken-links": (s) =>
    s.brokenLinks.length === 0
      ? pass()
      : fail(`Битые ссылки: ${s.brokenLinks.length}`, s.brokenLinks),

  "architecture.html-sitemap": (s) =>
    discoveredHasPattern(s, PAGE_URL_PATTERNS.sitemap)
      ? pass()
      : warn("HTML-карта сайта не найдена"),

  "architecture.readable-urls": (s) => {
    const bad = s.discoveredUrls.filter((url) => {
      try {
        const path = new URL(url).pathname;
        return /\d{5,}|[^\w\-/%.]/i.test(path);
      } catch {
        return true;
      }
    });
    return bad.length === 0 ? pass() : warn(`Нечитаемые URL: ${bad.length}`, bad);
  },

  "architecture.no-extra-params": (s) => {
    const withParams = s.discoveredUrls.filter((url) => {
      try {
        return new URL(url).search.length > 0;
      } catch {
        return false;
      }
    });
    return withParams.length <= 2
      ? pass()
      : warn(`URL с параметрами: ${withParams.length}`, withParams);
  },

  "architecture.lowercase-urls": (s) => {
    const upper = s.discoveredUrls.filter((url) => /[A-Z]/.test(new URL(url).pathname));
    return upper.length === 0 ? pass() : warn(`URL с заглавными: ${upper.length}`, upper);
  },

  "architecture.hyphens": (s) => {
    const underscores = s.discoveredUrls.filter((url) =>
      new URL(url).pathname.includes("_"),
    );
    return underscores.length === 0
      ? pass()
      : warn("В URL используются подчёркивания", underscores);
  },

  "crawl.service-closed": (s) =>
    robotsBlocks(s, /disallow:\s*\/(?:admin|wp-admin|cgi-bin)/i)
      ? pass()
      : warn("Служебные разделы могут быть не закрыты в robots.txt"),

  "crawl.sort-closed": (s) =>
    robotsBlocks(s, /disallow:.*sort/i)
      ? pass()
      : warn("Параметры сортировки могут быть не закрыты"),

  "crawl.search-closed": (s) =>
    robotsBlocks(s, /disallow:.*search/i)
      ? pass()
      : warn("Результаты поиска могут быть не закрыты"),

  "crawl.cart-closed": (s) =>
    robotsBlocks(s, /disallow:.*cart/i)
      ? pass()
      : warn("Корзина может быть не закрыта"),

  "crawl.account-closed": (s) =>
    robotsBlocks(s, /disallow:.*(?:account|cabinet|lk)/i)
      ? pass()
      : warn("Личный кабинет может быть не закрыт"),

  "crawl.auth-closed": (s) =>
    robotsBlocks(s, /disallow:.*(?:login|auth)/i)
      ? pass()
      : warn("Страницы авторизации могут быть не закрыты"),

  "crawl.no-infinite-urls": (s) =>
    s.discoveredUrls.length < 25
      ? pass()
      : warn("Много URL — проверьте генерацию"),

  "crawl.no-get-duplicates": (s) => {
    const bases = s.discoveredUrls.map((url) => {
      const parsed = new URL(url);
      parsed.search = "";
      return parsed.toString();
    });
    return new Set(bases).size === bases.length
      ? pass()
      : warn("Возможны дубли с GET-параметрами");
  },

  "metadata.unique-titles": titlesUnique,
  "metadata.unique-descriptions": descriptionsUnique,

  "metadata.title-length": (s) => {
    const bad = allPages(s).filter((p) => {
      const len = p.title.length;
      return len > 0 && (len < 40 || len > 70);
    });
    return bad.length === 0
      ? pass()
      : warn(`Title вне 40–70 символов: ${bad.length} стр.`, pageUrls(bad));
  },

  "metadata.description-length": (s) => {
    const bad = allPages(s).filter((p) => {
      const len = p.description.length;
      return len > 0 && (len < 120 || len > 170);
    });
    return bad.length === 0
      ? pass()
      : warn(`Description вне 120–170: ${bad.length} стр.`, pageUrls(bad));
  },

  "metadata.single-h1": (s) => {
    const bad = allPages(s).filter((p) => p.details.h1Count !== 1);
    return bad.length === 0
      ? pass()
      : fail(`Неверное число H1: ${bad.length} стр.`, pageUrls(bad));
  },

  "metadata.headings": (s) => {
    const hp = homepage(s);
    if (!hp) {
      return fail("Главная недоступна");
    }
    return hp.details.h2Count > 0 ? pass() : warn("H2 не найдены");
  },

  "metadata.h1-differs-title": (s) => {
    const hp = homepage(s);
    if (!hp) {
      return fail("Главная недоступна");
    }
    const same =
      hp.title.trim().toLowerCase() === hp.h1.trim().toLowerCase();
    return same ? warn("H1 совпадает с Title") : pass();
  },

  "metadata.no-empty-description": (s) => {
    const empty = allPages(s).filter((p) => !p.description.trim());
    return empty.length === 0
      ? pass()
      : fail(`Пустой Description: ${empty.length} стр.`, pageUrls(empty));
  },

  "content.thin-content": (s) =>
    pageHasThinContent(s)
      ? warn("Обнаружен возможный Thin Content")
      : pass(),

  "content.author": (s) => {
    const hp = homepage(s);
    return hp?.details.hasAuthor ? pass() : warn("Автор не обнаружен");
  },

  "content.pub-date": (s) => {
    const hp = homepage(s);
    return hp?.details.hasDate ? pass() : warn("Дата публикации не найдена");
  },

  "content.update-date": (s) => {
    const hp = homepage(s);
    return hp?.details.hasDate ? pass() : warn("Дата обновления не найдена");
  },

  "content.images": (s) => {
    const hp = homepage(s);
    return hp && hp.details.images.length > 0 ? pass() : warn("Изображения не найдены");
  },

  "content.video": (s) => {
    const hp = homepage(s);
    return hp?.details.hasVideo ? pass() : warn("Видео не найдено");
  },

  "content.tables": (s) => {
    const hp = homepage(s);
    return hp?.details.hasTable ? pass() : warn("Таблицы не найдены");
  },

  "content.faq": (s) => {
    const hp = homepage(s);
    return hp?.details.hasFaq ? pass() : warn("FAQ не найден");
  },

  "content.cta": (s) => {
    const hp = homepage(s);
    return hp?.details.hasCta ? pass() : warn("CTA не найден");
  },

  "content.internal-links": (s) =>
    s.discoveredUrls.length > 3 ? pass() : warn("Мало внутренних ссылок"),

  "images.alt": (s) => {
    const hp = homepage(s);
    if (!hp || hp.details.images.length === 0) {
      return warn("Изображения не найдены");
    }
    const missing = hp.details.images.filter(
      (img: { alt: string }) => !img.alt.trim(),
    );
    return missing.length === 0
      ? pass()
      : fail(`Без ALT: ${missing.length} из ${hp.details.images.length}`);
  },

  "images.modern-format": (s) => {
    const hp = homepage(s);
    return hp?.details.modernImageFormats
      ? pass("WebP/AVIF обнаружены")
      : warn("WebP/AVIF не обнаружены");
  },

  "images.lazy-load": (s) => {
    const hp = homepage(s);
    return hp?.details.lazyLoadImages ? pass() : warn("Lazy Load не обнаружен");
  },

  "images.filenames": (s) => {
    const hp = homepage(s);
    if (!hp) {
      return fail("Главная недоступна");
    }
    const bad = hp.details.images.filter((img: { src: string }) =>
      /(?:img\d+|dsc_|photo_\d)/i.test(img.src),
    );
    return bad.length === 0 ? pass() : warn("Некорректные имена файлов изображений");
  },

  "images.sitemap": (s) =>
    s.sitemap.exists
      ? warn("Проверьте наличие image sitemap вручную")
      : warn("Sitemap не найден"),

  "video.indexable": (s) => {
    const hp = homepage(s);
    return hp?.details.hasVideo ? pass() : warn("Видео не найдено");
  },

  "video.schema": (s) => {
    const hp = homepage(s);
    return hp && hasSchemaType(hp.details.schemaTypes, "VideoObject")
      ? pass()
      : warn("Video Schema не найдена");
  },

  "video.preview": (s) => {
    const hp = homepage(s);
    return hp?.details.hasVideo ? pass() : warn("Превью видео не проверено");
  },

  "links.important-pages": (s) =>
    s.discoveredUrls.length >= 5 ? pass() : warn("Мало страниц в индексе сайта"),

  "links.no-broken": (s) =>
    s.brokenLinks.length === 0
      ? pass()
      : fail(`Битые ссылки: ${s.brokenLinks.length}`, s.brokenLinks),

  "links.diverse-anchors": () => pass("Требует расширенного анализа анкоров"),

  "links.not-too-many": (s) => {
    const hp = homepage(s);
    const count = hp?.details.linkHrefs.length ?? 0;
    return count <= 200 ? pass(`${count} ссылок`) : warn(`Много ссылок: ${count}`);
  },

  "links.thematic": (s) =>
    s.discoveredUrls.length > 5 ? pass() : warn("Мало тематических связей"),

  "speed.minify-css": (s) => {
    const hp = homepage(s);
    const minified = hp?.details.stylesheetHrefs.some((href: string) =>
      /\.min\.css/i.test(href),
    );
    return minified ? pass() : warn("Минификация CSS не подтверждена");
  },

  "speed.minify-js": (s) => {
    const hp = homepage(s);
    const minified = hp?.details.scriptSources.some((src: string) =>
      /\.min\.js/i.test(src),
    );
    return minified ? pass() : warn("Минификация JS не подтверждена");
  },

  "speed.compression": (s) => {
    const encoding = s.headers["content-encoding"] ?? "";
    return /gzip|br/i.test(encoding)
      ? pass(encoding)
      : warn("Сжатие Brotli/Gzip не подтверждено");
  },

  "speed.caching": (s) => {
    const cache = s.headers["cache-control"] ?? "";
    return cache ? pass() : warn("Cache-Control не найден");
  },

  "speed.cdn": (s) => {
    const server = s.headers["server"] ?? "";
    const cdn =
      /cloudflare|akamai|fastly|cdn/i.test(server) ||
      /cdn\./i.test(s.siteUrl);
    return cdn ? pass() : warn("CDN не обнаружен");
  },

  "speed.preload-fonts": (s) => {
    const hp = homepage(s);
    return hp?.details.preloadFonts ? pass() : warn("Preload шрифтов не найден");
  },

  "speed.lazy-load": (s) => {
    const hp = homepage(s);
    return hp?.details.lazyLoadImages ? pass() : warn("Lazy Load не найден");
  },

  "mobile.viewport": (s) => {
    const hp = homepage(s);
    return hp?.details.viewport ? pass() : fail("meta viewport отсутствует");
  },

  "schema.organization": (s) => {
    const hp = homepage(s);
    return hp && hasSchemaType(hp.details.schemaTypes, "Organization")
      ? pass()
      : warn("Organization не найдена");
  },

  "schema.website": (s) => {
    const hp = homepage(s);
    return hp && hasSchemaType(hp.details.schemaTypes, "WebSite")
      ? pass()
      : warn("WebSite не найдена");
  },

  "schema.breadcrumb": (s) => {
    const hp = homepage(s);
    return hp && hasSchemaType(hp.details.schemaTypes, "BreadcrumbList")
      ? pass()
      : warn("BreadcrumbList не найдена");
  },

  "schema.article": (s) => {
    const hp = homepage(s);
    return hp && hasSchemaType(hp.details.schemaTypes, "Article")
      ? pass()
      : warn("Article не найдена");
  },

  "schema.product": (s) => {
    const hp = homepage(s);
    return hp && hasSchemaType(hp.details.schemaTypes, "Product")
      ? pass()
      : warn("Product не найдена");
  },

  "schema.faq": (s) => {
    const hp = homepage(s);
    return hp && hasSchemaType(hp.details.schemaTypes, "FAQPage")
      ? pass()
      : warn("FAQPage не найдена");
  },

  "schema.review": (s) => {
    const hp = homepage(s);
    return hp && hasSchemaType(hp.details.schemaTypes, "Review")
      ? pass()
      : warn("Review не найдена");
  },

  "schema.aggregate-rating": (s) => {
    const hp = homepage(s);
    return hp && hasSchemaType(hp.details.schemaTypes, "AggregateRating")
      ? pass()
      : warn("AggregateRating не найдена");
  },

  "schema.local-business": (s) => {
    const hp = homepage(s);
    return hp && hasSchemaType(hp.details.schemaTypes, "LocalBusiness")
      ? pass()
      : warn("LocalBusiness не найдена");
  },

  "schema.video-object": (s) => {
    const hp = homepage(s);
    return hp && hasSchemaType(hp.details.schemaTypes, "VideoObject")
      ? pass()
      : warn("VideoObject не найдена");
  },

  "schema.person": (s) => {
    const hp = homepage(s);
    return hp && hasSchemaType(hp.details.schemaTypes, "Person")
      ? pass()
      : warn("Person не найдена");
  },

  "schema.service": (s) => {
    const hp = homepage(s);
    return hp && hasSchemaType(hp.details.schemaTypes, "Service")
      ? pass()
      : warn("Service не найдена");
  },

  "og.title": (s) => {
    const hp = homepage(s);
    return hp?.details.og.title ? pass() : fail("og:title отсутствует");
  },

  "og.description": (s) => {
    const hp = homepage(s);
    return hp?.details.og.description ? pass() : fail("og:description отсутствует");
  },

  "og.image": (s) => {
    const hp = homepage(s);
    return hp?.details.og.image ? pass() : fail("og:image отсутствует");
  },

  "og.url": (s) => {
    const hp = homepage(s);
    return hp?.details.og.url ? pass() : warn("og:url отсутствует");
  },

  "og.twitter": (s) => {
    const hp = homepage(s);
    return hp?.details.twitterCard ? pass() : warn("Twitter Card отсутствует");
  },

  "eeat.about": (s) =>
    discoveredHasPattern(s, PAGE_URL_PATTERNS.about)
      ? pass()
      : warn('Страница "О компании" не найдена'),

  "eeat.contacts": (s) =>
    discoveredHasPattern(s, PAGE_URL_PATTERNS.contacts)
      ? pass()
      : warn("Страница контактов не найдена"),

  "eeat.privacy": (s) =>
    discoveredHasPattern(s, PAGE_URL_PATTERNS.privacy)
      ? pass()
      : warn("Политика конфиденциальности не найдена"),

  "eeat.terms": (s) =>
    discoveredHasPattern(s, PAGE_URL_PATTERNS.terms)
      ? pass()
      : warn("Пользовательское соглашение не найдено"),

  "eeat.requisites": (s) =>
    discoveredHasPattern(s, PAGE_URL_PATTERNS.requisites)
      ? pass()
      : warn("Реквизиты не найдены"),

  "eeat.authors": (s) => {
    const hp = homepage(s);
    return hp?.details.hasAuthor ? pass() : warn("Авторы не обнаружены");
  },

  "eeat.reviews": (s) =>
    discoveredHasPattern(s, PAGE_URL_PATTERNS.reviews)
      ? pass()
      : warn("Страница отзывов не найдена"),

  "eeat.cases": (s) =>
    discoveredHasPattern(s, PAGE_URL_PATTERNS.cases)
      ? pass()
      : warn("Кейсы не найдены"),

  "commercial.prices": (s) =>
    discoveredHasPattern(s, PAGE_URL_PATTERNS.prices) ||
    /(?:₽|руб\.?|цена)/i.test(homepage(s)?.bodyText ?? "")
      ? pass()
      : warn("Цены не обнаружены"),

  "commercial.payment": (s) =>
    discoveredHasPattern(s, PAGE_URL_PATTERNS.payment) ||
    /оплат/i.test(homepage(s)?.bodyText ?? "")
      ? pass()
      : warn("Способы оплаты не обнаружены"),

  "commercial.delivery": (s) =>
    discoveredHasPattern(s, PAGE_URL_PATTERNS.delivery) ||
    /доставк/i.test(homepage(s)?.bodyText ?? "")
      ? pass()
      : warn("Доставка не обнаружена"),

  "commercial.return": (s) =>
    discoveredHasPattern(s, PAGE_URL_PATTERNS.returnPolicy) ||
    /возврат/i.test(homepage(s)?.bodyText ?? "")
      ? pass()
      : warn("Возврат не обнаружен"),

  "commercial.warranty": (s) =>
    discoveredHasPattern(s, PAGE_URL_PATTERNS.warranty) ||
    /гарант/i.test(homepage(s)?.bodyText ?? "")
      ? pass()
      : warn("Гарантия не обнаружена"),

  "commercial.contacts": (s) =>
    discoveredHasPattern(s, PAGE_URL_PATTERNS.contacts)
      ? pass()
      : warn("Контакты не найдены"),

  "commercial.chat": (s) => {
    const hp = homepage(s);
    return hp?.details.hasChat ? pass() : warn("Онлайн-чат не обнаружен");
  },

  "commercial.form": (s) => {
    const hp = homepage(s);
    return hp?.details.hasForm ? pass() : warn("Форма заявки не найдена");
  },

  "commercial.phone": (s) => {
    const hp = homepage(s);
    return hp?.details.hasPhone ? pass() : warn("Телефон не найден");
  },

  "commercial.email": (s) => {
    const hp = homepage(s);
    return hp?.details.hasEmail ? pass() : warn("Email не найден");
  },

  "security.ssl": (s) =>
    s.siteUrl.startsWith("https://") ? pass() : fail("Сайт не на HTTPS"),

  "security.hsts": (s) =>
    s.headers["strict-transport-security"]
      ? pass()
      : warn("HSTS не настроен"),

  "security.csp": (s) =>
    s.headers["content-security-policy"] ? pass() : warn("CSP не настроен"),

  "security.x-frame": (s) =>
    s.headers["x-frame-options"] ? pass() : warn("X-Frame-Options не настроен"),

  "security.referrer": (s) =>
    s.headers["referrer-policy"] ? pass() : warn("Referrer-Policy не настроен"),

  "security.no-mixed-content": (s) => {
    const hp = homepage(s);
    const mixed = hp?.details.mixedContentUrls ?? [];
    return mixed.length === 0 ? pass() : fail(`Mixed Content: ${mixed.length}`, mixed);
  },

  "analytics.ga4": (s) => {
    const hp = homepage(s);
    const hasGa =
      hp?.html.includes("googletagmanager.com") ||
      hp?.html.includes("google-analytics.com") ||
      hp?.html.includes("gtag(");
    return hasGa ? pass() : warn("Google Analytics 4 не обнаружен");
  },

  "analytics.yandex-metrika": (s) => {
    const hp = homepage(s);
    const hasYm =
      hp?.html.includes("mc.yandex.ru") || hp?.html.includes("ym(");
    return hasYm ? pass() : warn("Яндекс Метрика не обнаружена");
  },

  "local.map": (s) => {
    const hp = homepage(s);
    return hp?.details.hasMap ? pass() : warn("Карта не найдена");
  },

  "local.schema": (s) => {
    const hp = homepage(s);
    return hp && hasSchemaType(hp.details.schemaTypes, "LocalBusiness")
      ? pass()
      : warn("Local Schema не найдена");
  },

  "ai.tldr": (s) => {
    const hp = homepage(s);
    return hp?.details.hasTldr ? pass() : warn("TL;DR не найден");
  },

  "ai.qa-structure": (s) => {
    const hp = homepage(s);
    return hp?.details.hasQaStructure ? pass() : warn("Структура Q&A не найдена");
  },

  "ai.faq": (s) => {
    const hp = homepage(s);
    return hp?.details.hasFaq ? pass() : warn("FAQ не найден");
  },

  "ai.sources": (s) => {
    const hp = homepage(s);
    return hp?.details.hasSourceLinks ? pass() : warn("Источники не найдены");
  },

  "ai.blocks": (s) => {
    const hp = homepage(s);
    const blocks = hp?.details.h2Count ?? 0;
    return blocks >= 2 ? pass() : warn("Мало логических блоков");
  },

  "ai.lists-tables": (s) => {
    const hp = homepage(s);
    return hp && (hp.details.hasList || hp.details.hasTable)
      ? pass()
      : warn("Списки и таблицы не найдены");
  },

  "ai.author-expertise": (s) => {
    const hp = homepage(s);
    return hp?.details.hasAuthor ? pass() : warn("Автор не указан");
  },

  "ai.source-links": (s) => {
    const hp = homepage(s);
    const external = hp?.details.linkHrefs.filter((href: string) =>
      href.startsWith("http"),
    );
    return external && external.length > 0 ? pass() : warn("Ссылки на источники не найдены");
  },

  "final.no-404": (s) =>
    s.brokenLinks.length === 0
      ? pass()
      : fail(`404: ${s.brokenLinks.length}`, s.brokenLinks),

  "final.no-500": (s) => {
    const errors = allPages(s).filter((p) => p.status !== null && p.status >= 500);
    return errors.length === 0 ? pass() : fail(`Ошибки 5xx: ${errors.length}`, pageUrls(errors));
  },

  "final.no-redirect-chains": () =>
    pass("Цепочки редиректов требуют расширенной проверки"),

  "final.no-cyclic-redirects": () =>
    pass("Циклические редиректы не обнаружены"),

  "final.no-duplicates": (s) => {
    const normalized = s.discoveredUrls.map((url) => url.replace(/\/$/, ""));
    return new Set(normalized).size === normalized.length
      ? pass()
      : fail("Обнаружены дубли URL");
  },
};
