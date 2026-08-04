import type { PageMeta } from "./meta-types";

const TITLE_PATTERN = /<title\b[^>]*>([\s\S]*?)<\/title>/i;
const H1_PATTERN = /<h1\b[^>]*>([\s\S]*?)<\/h1>/i;
const BODY_PATTERN = /<body\b[^>]*>([\s\S]*?)<\/body>/i;
const META_TAG_PATTERN = /<meta\b[^>]*>/gi;
const ATTR_PATTERN = /([\w-]+)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/gi;
const REMOVABLE_BLOCK_PATTERN =
  /<(script|style|noscript)\b[^>]*>[\s\S]*?<\/\1>/gi;

export function extractMetaFromHtml(html: string): PageMeta {
  return {
    title: extractTitle(html),
    description: extractMetaContent(html, "description"),
    keywords: extractMetaContent(html, "keywords"),
    h1: extractH1(html),
    bodyText: extractBodyTextFromHtml(html),
  };
}

function extractTitle(html: string): string {
  const match = TITLE_PATTERN.exec(html);
  if (!match?.[1]) {
    return "";
  }

  return normalizeText(decodeHtmlEntities(stripHtmlTags(match[1])));
}

function extractH1(html: string): string {
  const match = H1_PATTERN.exec(html);
  if (!match?.[1]) {
    return "";
  }

  return normalizeText(decodeHtmlEntities(stripHtmlTags(match[1])));
}

export function extractBodyTextFromHtml(html: string): string {
  const bodyMatch = BODY_PATTERN.exec(html);
  if (!bodyMatch?.[1]) {
    return "";
  }

  const withoutBlocks = bodyMatch[1].replace(REMOVABLE_BLOCK_PATTERN, " ");
  return normalizeText(decodeHtmlEntities(stripHtmlTags(withoutBlocks)));
}

function stripHtmlTags(value: string): string {
  return value.replace(/<[^>]+>/g, " ");
}

function extractMetaContent(html: string, metaName: string): string {
  const targetName = metaName.toLowerCase();

  for (const match of html.matchAll(META_TAG_PATTERN)) {
    const attrs = parseTagAttributes(match[0]);
    const name = attrs.name?.toLowerCase();
    if (name === targetName && attrs.content) {
      return normalizeText(decodeHtmlEntities(attrs.content));
    }
  }

  return "";
}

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

function normalizeText(value: string): string {
  return value.replace(/\s+/g, " ").trim();
}

function decodeHtmlEntities(value: string): string {
  return value
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/&#x([0-9a-f]+);/gi, (_, hex: string) =>
      String.fromCodePoint(Number.parseInt(hex, 16)),
    )
    .replace(/&#(\d+);/g, (_, code: string) =>
      String.fromCodePoint(Number.parseInt(code, 10)),
    );
}
