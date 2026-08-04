import { isSameOrigin, normalizePageUrl, parseHttpUrl } from "./url";

const HREF_PATTERN = /<a\b[^>]*\bhref\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/gi;
const ANCHOR_TAG_PATTERN =
  /<a\b[^>]*\bhref\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))[^>]*>([\s\S]*?)<\/a>/gi;

export type InternalLinkWithAnchor = {
  targetUrl: string;
  anchor: string;
};

function stripHtmlTags(value: string): string {
  return value.replace(/<[^>]+>/g, " ");
}

function normalizeAnchorText(value: string): string {
  return value.replace(/\s+/g, " ").trim();
}

export function extractInternalLinksWithAnchors(
  html: string,
  baseUrl: string,
): InternalLinkWithAnchor[] {
  const parsedBase = parseHttpUrl(baseUrl);
  const origin = parsedBase ? parsedBase.origin : null;
  const links: InternalLinkWithAnchor[] = [];
  const seen = new Set<string>();

  for (const match of html.matchAll(ANCHOR_TAG_PATTERN)) {
    const rawHref = (match[1] ?? match[2] ?? match[3] ?? "").trim();
    const rawAnchor = match[4] ?? "";

    if (!rawHref || rawHref.startsWith("#")) {
      continue;
    }

    const normalized = normalizePageUrl(rawHref, baseUrl);
    if (!normalized) {
      continue;
    }

    const parsedLink = parseHttpUrl(normalized);
    if (origin && parsedLink && !isSameOrigin(parsedLink, origin)) {
      continue;
    }

    const anchor = normalizeAnchorText(stripHtmlTags(rawAnchor));
    const dedupeKey = `${normalized}\0${anchor}`;
    if (seen.has(dedupeKey)) {
      continue;
    }
    seen.add(dedupeKey);

    links.push({ targetUrl: normalized, anchor });
  }

  return links;
}

export function extractLinksFromHtml(html: string, baseUrl: string): string[] {
  const parsedBase = parseHttpUrl(baseUrl);
  const origin = parsedBase ? parsedBase.origin : null;
  const links = new Set<string>();

  for (const match of html.matchAll(HREF_PATTERN)) {
    const rawHref = (match[1] ?? match[2] ?? match[3] ?? "").trim();
    if (!rawHref || rawHref.startsWith("#")) {
      continue;
    }

    const normalized = normalizePageUrl(rawHref, baseUrl);
    if (!normalized) {
      continue;
    }

    const parsedLink = parseHttpUrl(normalized);
    if (origin && parsedLink && !isSameOrigin(parsedLink, origin)) {
      continue;
    }

    links.add(normalized);
  }

  return [...links];
}
