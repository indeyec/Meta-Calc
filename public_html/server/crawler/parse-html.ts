const META_TAG_PATTERN = /<meta\b[^>]*>/gi;
const LINK_TAG_PATTERN = /<link\b[^>]*>/gi;
const ATTR_PATTERN = /([\w-]+)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/gi;
const JSON_LD_PATTERN =
  /<script\b[^>]*type\s*=\s*["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi;
const IMG_PATTERN = /<img\b[^>]*>/gi;
const VIDEO_PATTERN = /<video\b[^>]*>/gi;
const TABLE_PATTERN = /<table\b/i;
const LIST_PATTERN = /<(?:ul|ol)\b/i;
const FAQ_PATTERN = /faq|часто задаваем|вопрос/i;
const CTA_PATTERN =
  /(?:купить|заказать|оставить заявку|подписаться|скачать|получить|записаться|связаться)/i;
const PHONE_PATTERN = /(?:\+7|8)[\s(-]?\d{3}[\s)-]?\d{3}[\s-]?\d{2}[\s-]?\d{2}/;
const EMAIL_PATTERN = /[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}/i;
const DATE_PATTERN =
  /\d{4}-\d{2}-\d{2}|\d{1,2}\.\d{1,2}\.\d{4}|\d{1,2}\s+(?:январ|феврал|март|апрел|ма|июн|июл|август|сентябр|октябр|ноябр|декабр)/i;
const AUTHOR_PATTERN = /(?:author|автор|написал|by)\s*[:-]?\s*\w/i;
const TLDR_PATTERN = /tldr|кратко|резюме|коротко о/i;
const QA_PATTERN = /вопрос|ответ|question|answer/i;
const SOURCE_LINK_PATTERN = /источник|source|reference|по данным/i;
const MAP_PATTERN = /<iframe[^>]*(?:maps\.google|yandex\.ru\/map)/i;

export type ParsedHtmlDetails = {
  canonical: string;
  robotsMeta: string;
  viewport: boolean;
  og: Record<string, string>;
  twitterCard: string;
  schemaTypes: string[];
  h1Count: number;
  h2Count: number;
  h3Count: number;
  images: Array<{ src: string; alt: string; loading: string }>;
  hasVideo: boolean;
  hasTable: boolean;
  hasList: boolean;
  hasFaq: boolean;
  hasCta: boolean;
  hasPhone: boolean;
  hasEmail: boolean;
  hasDate: boolean;
  hasAuthor: boolean;
  hasTldr: boolean;
  hasQaStructure: boolean;
  hasSourceLinks: boolean;
  hasMap: boolean;
  hasChat: boolean;
  hasForm: boolean;
  mixedContentUrls: string[];
  scriptSources: string[];
  linkHrefs: string[];
  stylesheetHrefs: string[];
  preloadFonts: boolean;
  lazyLoadImages: boolean;
  modernImageFormats: boolean;
  bodyText: string;
  bodyTextLength: number;
  charsetUtf8: boolean;
  headingHierarchyValid: boolean;
  hasAnswerFirstBlocks: boolean;
  altCoverageRatio: number;
  avgParagraphWords: number;
  hasQuestionHeadings: boolean;
  hasWebSiteSearchAction: boolean;
  hasPersonSameAs: boolean;
  hasFaqPageSchema: boolean;
  hasJsonLd: boolean;
  hasNav: boolean;
  internalLinksCount: number;
  hasDataNosnippet: boolean;
  hasStatistics: boolean;
  htmlLang: string;
  hasSemanticMain: boolean;
  hasSemanticArticle: boolean;
  hasHreflang: boolean;
  hasDetailsSummary: boolean;
  hasAnchorLinks: boolean;
  hasFeedLink: boolean;
  textHtmlRatio: number;
  hasRobotsSnippetDirectives: boolean;
  hasArticlePublisher: boolean;
  hasDateModifiedSchema: boolean;
  hasOrganizationSameAs: boolean;
};

function parseTagAttributes(tag: string): Record<string, string> {
  const attrs: Record<string, string> = {};
  for (const match of tag.matchAll(ATTR_PATTERN)) {
    const key = match[1]?.toLowerCase();
    const value = (match[2] ?? match[3] ?? match[4] ?? "").trim();
    if (key) {
      attrs[key] = value;
    }
  }
  return attrs;
}

function countTags(html: string, tag: string): number {
  const pattern = new RegExp(`<${tag}\\b`, "gi");
  return [...html.matchAll(pattern)].length;
}

function extractJsonLdTypes(html: string): string[] {
  const types = new Set<string>();
  for (const match of html.matchAll(JSON_LD_PATTERN)) {
    const raw = match[1]?.trim();
    if (!raw) {
      continue;
    }
    try {
      const data: unknown = JSON.parse(raw);
      collectSchemaTypes(data, types);
    } catch {
      const typeMatches = raw.matchAll(/"@type"\s*:\s*"([^"]+)"/gi);
      for (const typeMatch of typeMatches) {
        const typeName = typeMatch[1]?.trim();
        if (typeName) {
          types.add(typeName);
        }
      }
    }
  }
  return [...types];
}

function collectSchemaTypes(data: unknown, types: Set<string>): void {
  if (!data) {
    return;
  }
  if (Array.isArray(data)) {
    for (const item of data) {
      collectSchemaTypes(item, types);
    }
    return;
  }
  if (typeof data !== "object") {
    return;
  }
  const record = data as Record<string, unknown>;
  if (typeof record["@type"] === "string") {
    types.add(record["@type"]);
  }
  if (Array.isArray(record["@graph"])) {
    collectSchemaTypes(record["@graph"], types);
  }
  for (const value of Object.values(record)) {
    if (typeof value === "object" && value !== null) {
      collectSchemaTypes(value, types);
    }
  }
}

function extractMetaByProperty(html: string): Record<string, string> {
  const result: Record<string, string> = {};
  for (const match of html.matchAll(META_TAG_PATTERN)) {
    const attrs = parseTagAttributes(match[0]);
    const property = attrs.property?.toLowerCase();
    const name = attrs.name?.toLowerCase();
    const content = attrs.content ?? "";
    if (property?.startsWith("og:")) {
      result[property] = content;
    }
    if (name === "twitter:card") {
      result["twitter:card"] = content;
    }
    if (name === "robots") {
      result.robots = content;
    }
    if (name === "viewport") {
      result.viewport = content;
    }
  }
  return result;
}

function extractCanonical(html: string): string {
  for (const match of html.matchAll(LINK_TAG_PATTERN)) {
    const attrs = parseTagAttributes(match[0]);
    if (attrs.rel?.toLowerCase() === "canonical" && attrs.href) {
      return attrs.href;
    }
  }
  return "";
}

function extractImages(html: string): ParsedHtmlDetails["images"] {
  const images: ParsedHtmlDetails["images"] = [];
  for (const match of html.matchAll(IMG_PATTERN)) {
    const attrs = parseTagAttributes(match[0]);
    images.push({
      src: attrs.src ?? "",
      alt: attrs.alt ?? "",
      loading: attrs.loading ?? "",
    });
  }
  return images;
}

function extractScripts(html: string): string[] {
  const pattern = /<script\b[^>]*\bsrc\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/gi;
  const sources: string[] = [];
  for (const match of html.matchAll(pattern)) {
    const src = (match[1] ?? match[2] ?? match[3] ?? "").trim();
    if (src) {
      sources.push(src);
    }
  }
  return sources;
}

function extractStylesheets(html: string): string[] {
  const hrefs: string[] = [];
  for (const match of html.matchAll(LINK_TAG_PATTERN)) {
    const attrs = parseTagAttributes(match[0]);
    if (attrs.rel?.toLowerCase() === "stylesheet" && attrs.href) {
      hrefs.push(attrs.href);
    }
    if (attrs.rel?.toLowerCase() === "preload" && attrs.as === "font") {
      hrefs.push(attrs.href);
    }
  }
  return hrefs;
}

function extractLinkHrefs(html: string): string[] {
  const pattern = /<a\b[^>]*\bhref\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/gi;
  const hrefs: string[] = [];
  for (const match of html.matchAll(pattern)) {
    const href = (match[1] ?? match[2] ?? match[3] ?? "").trim();
    if (href) {
      hrefs.push(href);
    }
  }
  return hrefs;
}

function stripHtmlTags(value: string): string {
  return value.replace(/<[^>]+>/g, " ");
}

function extractBodyText(html: string): string {
  const bodyMatch = /<body\b[^>]*>([\s\S]*?)<\/body>/i.exec(html);
  if (!bodyMatch?.[1]) {
    return "";
  }
  return stripHtmlTags(bodyMatch[1]).replace(/\s+/g, " ").trim();
}

function hasUtf8Charset(html: string): boolean {
  return (
    /<meta\b[^>]*charset\s*=\s*["']?utf-8["']?/i.test(html) ||
    /charset=utf-8/i.test(html)
  );
}

function validateHeadingHierarchy(html: string): boolean {
  const levels: number[] = [];
  const pattern = /<h([1-6])\b[^>]*>([\s\S]*?)<\/h\1>/gi;
  for (const match of html.matchAll(pattern)) {
    const level = Number(match[1]);
    if (level >= 1 && level <= 6) {
      levels.push(level);
    }
  }
  if (levels.length === 0) {
    return true;
  }
  let prev = 0;
  for (const level of levels) {
    if (prev > 0 && level > prev + 1) {
      return false;
    }
    prev = level;
  }
  return true;
}

function countWords(text: string): number {
  return text.split(/\s+/).filter(Boolean).length;
}

function detectAnswerFirstBlocks(html: string): boolean {
  const bodyMatch = /<body\b[^>]*>([\s\S]*?)<\/body>/i.exec(html);
  const body = bodyMatch?.[1] ?? html;
  const sections = body.split(/<h2\b[^>]*>/i).slice(1);
  if (sections.length === 0) {
    return false;
  }
  return sections.some((section) => {
    const paragraphMatch = /<p\b[^>]*>([\s\S]*?)<\/p>/i.exec(section);
    if (!paragraphMatch?.[1]) {
      return false;
    }
    const words = countWords(stripHtmlTags(paragraphMatch[1]));
    return words >= 40 && words <= 120;
  });
}

function computeAltCoverageRatio(
  images: ParsedHtmlDetails["images"],
): number {
  if (images.length === 0) {
    return 1;
  }
  const withAlt = images.filter((img) => img.alt.trim().length > 0).length;
  return withAlt / images.length;
}

function computeAvgParagraphWords(html: string): number {
  const bodyMatch = /<body\b[^>]*>([\s\S]*?)<\/body>/i.exec(html);
  const body = bodyMatch?.[1] ?? html;
  const paragraphs: number[] = [];
  for (const match of body.matchAll(/<p\b[^>]*>([\s\S]*?)<\/p>/gi)) {
    const words = countWords(stripHtmlTags(match[1] ?? ""));
    if (words > 0) {
      paragraphs.push(words);
    }
  }
  if (paragraphs.length === 0) {
    return 0;
  }
  return paragraphs.reduce((sum, value) => sum + value, 0) / paragraphs.length;
}

function detectQuestionHeadings(html: string): boolean {
  const pattern = /<h[23]\b[^>]*>([\s\S]*?)<\/h[23]>/gi;
  for (const match of html.matchAll(pattern)) {
    const text = stripHtmlTags(match[1] ?? "").toLowerCase();
    if (
      text.includes("?") ||
      text.startsWith("как ") ||
      text.startsWith("что ") ||
      text.startsWith("how ") ||
      text.startsWith("what ")
    ) {
      return true;
    }
  }
  return false;
}

function countInternalLinks(linkHrefs: string[], pageUrl: string): number {
  let origin = "";
  try {
    origin = new URL(pageUrl).origin;
  } catch {
    return linkHrefs.filter((href) => href.startsWith("/") && href !== "/").length;
  }
  return linkHrefs.filter((href) => {
    if (href.startsWith("#") || href.startsWith("mailto:") || href.startsWith("tel:")) {
      return false;
    }
    if (href.startsWith("/")) {
      return href !== "/";
    }
    try {
      const parsed = new URL(href, pageUrl);
      return parsed.origin === origin && parsed.pathname !== "/";
    } catch {
      return false;
    }
  }).length;
}

function jsonLdBlocks(html: string): unknown[] {
  const blocks: unknown[] = [];
  for (const match of html.matchAll(JSON_LD_PATTERN)) {
    const raw = match[1]?.trim();
    if (!raw) {
      continue;
    }
    try {
      blocks.push(JSON.parse(raw));
    } catch {
      // ignore invalid JSON-LD
    }
  }
  return blocks;
}

function walkJsonLd(
  data: unknown,
  visitor: (node: Record<string, unknown>) => void,
): void {
  if (!data) {
    return;
  }
  if (Array.isArray(data)) {
    for (const item of data) {
      walkJsonLd(item, visitor);
    }
    return;
  }
  if (typeof data !== "object") {
    return;
  }
  const record = data as Record<string, unknown>;
  visitor(record);
  for (const value of Object.values(record)) {
    if (typeof value === "object" && value !== null) {
      walkJsonLd(value, visitor);
    }
  }
}

function schemaHasWebSiteSearchAction(html: string): boolean {
  let found = false;
  for (const block of jsonLdBlocks(html)) {
    walkJsonLd(block, (node) => {
      const type = String(node["@type"] ?? "").toLowerCase();
      if (type === "website" && node.potentialAction) {
        const action = node.potentialAction;
        const actions = Array.isArray(action) ? action : [action];
        for (const item of actions) {
          if (item && typeof item === "object") {
            const actionType = String(
              (item as Record<string, unknown>)["@type"] ?? "",
            ).toLowerCase();
            if (actionType === "searchaction") {
              found = true;
            }
          }
        }
      }
    });
  }
  return found;
}

function schemaHasPersonSameAs(html: string): boolean {
  let found = false;
  for (const block of jsonLdBlocks(html)) {
    walkJsonLd(block, (node) => {
      const type = String(node["@type"] ?? "").toLowerCase();
      if (type === "person" && node.sameAs) {
        const sameAs = node.sameAs;
        if (Array.isArray(sameAs) ? sameAs.length > 0 : Boolean(sameAs)) {
          found = true;
        }
      }
    });
  }
  return found;
}

function schemaHasFaqPage(html: string): boolean {
  let found = false;
  for (const block of jsonLdBlocks(html)) {
    walkJsonLd(block, (node) => {
      const type = String(node["@type"] ?? "").toLowerCase();
      if (type === "faqpage") {
        const mainEntity = node.mainEntity;
        const entities = Array.isArray(mainEntity)
          ? mainEntity
          : mainEntity
            ? [mainEntity]
            : [];
        const hasQa = entities.some((entity) => {
          if (!entity || typeof entity !== "object") {
            return false;
          }
          const record = entity as Record<string, unknown>;
          const entityType = String(record["@type"] ?? "").toLowerCase();
          return entityType === "question" && Boolean(record.acceptedAnswer);
        });
        if (hasQa) {
          found = true;
        }
      }
    });
  }
  return found;
}

function hasStatisticsInText(text: string): boolean {
  return (
    /\d+\s*%/.test(text) ||
    /20\d{2}/.test(text) ||
    /по данным/i.test(text) ||
    /statistics|statistic/i.test(text)
  );
}

function extractHtmlLang(html: string): string {
  const match = /<html\b[^>]*\blang\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/i.exec(
    html,
  );
  return (match?.[1] ?? match?.[2] ?? match?.[3] ?? "").trim();
}

function hasHreflangLinks(html: string): boolean {
  for (const match of html.matchAll(LINK_TAG_PATTERN)) {
    const attrs = parseTagAttributes(match[0]);
    if (attrs.rel?.toLowerCase() === "alternate" && attrs.hreflang) {
      return true;
    }
  }
  return false;
}

function hasFeedAlternateLink(html: string): boolean {
  for (const match of html.matchAll(LINK_TAG_PATTERN)) {
    const attrs = parseTagAttributes(match[0]);
    const rel = attrs.rel?.toLowerCase() ?? "";
    const type = attrs.type?.toLowerCase() ?? "";
    if (
      rel.includes("alternate") &&
      (type.includes("rss") || type.includes("atom"))
    ) {
      return true;
    }
  }
  return /\/(?:feed|rss\.xml|atom\.xml)(?:\?|$)/i.test(html);
}

function hasInPageAnchorLinks(html: string): boolean {
  const pattern = /<a\b[^>]*\bhref\s*=\s*(?:"#([^"]+)"|'#([^']+)'|#([^\s>]+))/gi;
  for (const match of html.matchAll(pattern)) {
    const anchor = (match[1] ?? match[2] ?? match[3] ?? "").trim();
    if (anchor.length > 0) {
      return true;
    }
  }
  return false;
}

function schemaHasArticlePublisher(html: string): boolean {
  let found = false;
  for (const block of jsonLdBlocks(html)) {
    walkJsonLd(block, (node) => {
      const type = String(node["@type"] ?? "").toLowerCase();
      if (
        (type === "article" || type === "blogposting" || type === "newsarticle") &&
        node.publisher
      ) {
        found = true;
      }
    });
  }
  return found;
}

function schemaHasDateModified(html: string): boolean {
  let found = false;
  for (const block of jsonLdBlocks(html)) {
    walkJsonLd(block, (node) => {
      const type = String(node["@type"] ?? "").toLowerCase();
      if (
        type === "article" ||
        type === "blogposting" ||
        type === "newsarticle" ||
        type === "webpage"
      ) {
        if (node.dateModified) {
          found = true;
        }
      }
    });
  }
  return found;
}

function schemaHasOrganizationSameAs(html: string): boolean {
  let found = false;
  for (const block of jsonLdBlocks(html)) {
    walkJsonLd(block, (node) => {
      const type = String(node["@type"] ?? "").toLowerCase();
      if (
        (type === "organization" ||
          type === "localbusiness" ||
          type === "corporation") &&
        node.sameAs
      ) {
        const sameAs = node.sameAs;
        if (Array.isArray(sameAs) ? sameAs.length > 0 : Boolean(sameAs)) {
          found = true;
        }
      }
    });
  }
  return found;
}

function findMixedContent(html: string, pageUrl: string): string[] {
  if (!pageUrl.startsWith("https://")) {
    return [];
  }
  const httpResources: string[] = [];
  const pattern = /(?:src|href)\s*=\s*["'](http:\/\/[^"']+)["']/gi;
  for (const match of html.matchAll(pattern)) {
    const url = match[1]?.trim();
    if (url) {
      httpResources.push(url);
    }
  }
  return httpResources;
}

export function parseHtmlDetails(html: string, pageUrl = ""): ParsedHtmlDetails {
  const meta = extractMetaByProperty(html);
  const images = extractImages(html);
  const bodyText = extractBodyText(html);
  const scriptSources = extractScripts(html);
  const stylesheetHrefs = extractStylesheets(html);
  const linkHrefs = extractLinkHrefs(html);
  const schemaTypes = extractJsonLdTypes(html);

  return {
    canonical: extractCanonical(html),
    robotsMeta: meta.robots ?? "",
    viewport: Boolean(meta.viewport),
    og: {
      title: meta["og:title"] ?? "",
      description: meta["og:description"] ?? "",
      image: meta["og:image"] ?? "",
      url: meta["og:url"] ?? "",
    },
    twitterCard: meta["twitter:card"] ?? "",
    schemaTypes,
    h1Count: countTags(html, "h1"),
    h2Count: countTags(html, "h2"),
    h3Count: countTags(html, "h3"),
    images,
    hasVideo: VIDEO_PATTERN.test(html),
    hasTable: TABLE_PATTERN.test(html),
    hasList: LIST_PATTERN.test(html),
    hasFaq: FAQ_PATTERN.test(bodyText) || FAQ_PATTERN.test(html),
    hasCta: CTA_PATTERN.test(bodyText),
    hasPhone: PHONE_PATTERN.test(bodyText) || PHONE_PATTERN.test(html),
    hasEmail: EMAIL_PATTERN.test(bodyText),
    hasDate: DATE_PATTERN.test(bodyText),
    hasAuthor: AUTHOR_PATTERN.test(bodyText) || AUTHOR_PATTERN.test(html),
    hasTldr: TLDR_PATTERN.test(bodyText),
    hasQaStructure: QA_PATTERN.test(bodyText),
    hasSourceLinks: SOURCE_LINK_PATTERN.test(bodyText),
    hasMap: MAP_PATTERN.test(html),
    hasChat:
      /(?:jivo|carrot|livechat|intercom|tawk|chat2desk|online-chat|виджет чата)/i.test(
        html,
      ),
    hasForm: /<form\b/i.test(html),
    mixedContentUrls: findMixedContent(html, pageUrl),
    scriptSources,
    linkHrefs,
    stylesheetHrefs,
    preloadFonts: /rel\s*=\s*["']preload["'][^>]*as\s*=\s*["']font["']/i.test(
      html,
    ),
    lazyLoadImages: images.some((img) => img.loading === "lazy"),
    modernImageFormats: images.some((img) =>
      /\.(?:webp|avif)(?:\?|$)/i.test(img.src),
    ),
    bodyText,
    bodyTextLength: bodyText.length,
    charsetUtf8: hasUtf8Charset(html),
    headingHierarchyValid: validateHeadingHierarchy(html),
    hasAnswerFirstBlocks: detectAnswerFirstBlocks(html),
    altCoverageRatio: computeAltCoverageRatio(images),
    avgParagraphWords: computeAvgParagraphWords(html),
    hasQuestionHeadings: detectQuestionHeadings(html),
    hasWebSiteSearchAction: schemaHasWebSiteSearchAction(html),
    hasPersonSameAs: schemaHasPersonSameAs(html),
    hasFaqPageSchema: schemaHasFaqPage(html),
    hasJsonLd: JSON_LD_PATTERN.test(html),
    hasNav: /<nav\b/i.test(html),
    internalLinksCount: countInternalLinks(linkHrefs, pageUrl),
    hasDataNosnippet: /data-nosnippet/i.test(html),
    hasStatistics: hasStatisticsInText(bodyText),
    htmlLang: extractHtmlLang(html),
    hasSemanticMain: /<main\b/i.test(html),
    hasSemanticArticle: /<article\b/i.test(html),
    hasHreflang: hasHreflangLinks(html),
    hasDetailsSummary:
      /<details\b/i.test(html) && /<summary\b/i.test(html),
    hasAnchorLinks: hasInPageAnchorLinks(html),
    hasFeedLink: hasFeedAlternateLink(html),
    textHtmlRatio: html.length > 0 ? bodyText.length / html.length : 0,
    hasRobotsSnippetDirectives: /max-snippet|max-image-preview/i.test(
      meta.robots ?? html,
    ),
    hasArticlePublisher: schemaHasArticlePublisher(html),
    hasDateModifiedSchema: schemaHasDateModified(html),
    hasOrganizationSameAs: schemaHasOrganizationSameAs(html),
  };
}

export function hasSchemaType(types: string[], target: string): boolean {
  const normalized = target.toLowerCase();
  return types.some((type) => type.toLowerCase().includes(normalized));
}

export function urlMatchesPatterns(url: string, patterns: RegExp[]): boolean {
  const lower = url.toLowerCase();
  return patterns.some((pattern) => pattern.test(lower));
}

export const PAGE_URL_PATTERNS = {
  about: [/about/, /o-kompanii/, /o-nas/, /company/, /about-us/],
  contacts: [/contact/, /kontakt/, /svyaz/],
  privacy: [/privacy/, /konfiden/, /personal-data/, /pd-policy/],
  terms: [/terms/, /agreement/, /user-agreement/, /oferta/],
  requisites: [/requisites/, /rekvizit/, /legal/],
  reviews: [/review/, /otzyv/, /testimonial/],
  cases: [/case/, /portfolio/, /keysi/, /projects/],
  sitemap: [/sitemap/, /karta-sayta/, /site-map/],
  prices: [/price/, /cena/, /tarif/, /pricing/],
  payment: [/payment/, /oplata/, /pay/],
  delivery: [/delivery/, /dostavka/],
  returnPolicy: [/return/, /vozvrat/, /refund/],
  warranty: [/warranty/, /garanti/],
  blog: [/blog/, /article/, /news/, /post/, /stat/i, /journal/],
  authors: [/author/, /avtor/, /team/, /ekspert/],
};
