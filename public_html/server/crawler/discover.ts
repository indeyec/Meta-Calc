import { extractLinksFromHtml } from "./links";
import { parseRobotsSitemaps, parseSitemapXml } from "./sitemap";
import type { DiscoverOptions, DiscoverResult, Fetcher } from "./types";
import { getOrigin, isSameOrigin, normalizePageUrl, parseHttpUrl } from "./url";

const DEFAULT_MAX_PAGES = 100;

const DEFAULT_SITEMAP_CANDIDATES = ["/sitemap.xml", "/sitemap_index.xml"];

export async function discoverUrls(
  startUrl: string,
  options: DiscoverOptions = {},
): Promise<DiscoverResult> {
  const parsedStart = parseHttpUrl(startUrl);
  if (!parsedStart) {
    throw new Error("Invalid start URL");
  }

  const normalizedStart = normalizePageUrl(parsedStart.href);
  if (!normalizedStart) {
    throw new Error("Invalid start URL");
  }

  const origin = getOrigin(parsedStart);
  const maxPages = options.maxPages ?? DEFAULT_MAX_PAGES;
  const fetcher = options.fetcher ?? createDefaultFetcher();

  const discovered = new Set<string>();
  const sitemapUrls = await collectSitemapUrls(
    normalizedStart,
    origin,
    fetcher,
    maxPages,
  );

  for (const url of sitemapUrls) {
    if (discovered.size >= maxPages) {
      break;
    }
    discovered.add(url);
  }

  const fromSitemap = discovered.size;
  if (!options.sitemapOnly) {
    await crawlBfs(normalizedStart, origin, fetcher, maxPages, discovered);
  }

  const urls = [...discovered];
  return {
    startUrl: normalizedStart,
    origin,
    urls,
    stats: {
      fromSitemap,
      fromBfs: urls.length - fromSitemap,
      total: urls.length,
    },
  };
}

async function collectSitemapUrls(
  startUrl: string,
  origin: string,
  fetcher: Fetcher,
  maxPages: number,
): Promise<string[]> {
  const sitemapQueue = new Set<string>();
  const visitedSitemaps = new Set<string>();
  const pageUrls = new Set<string>();

  for (const candidate of await findSitemapCandidates(startUrl, fetcher)) {
    sitemapQueue.add(candidate);
  }

  while (sitemapQueue.size > 0 && pageUrls.size < maxPages) {
    const sitemapUrl = sitemapQueue.values().next().value;
    if (!sitemapUrl) {
      break;
    }
    sitemapQueue.delete(sitemapUrl);

    if (visitedSitemaps.has(sitemapUrl)) {
      continue;
    }
    visitedSitemaps.add(sitemapUrl);

    const response = await fetcher(sitemapUrl);
    if (!response.ok) {
      continue;
    }

    const xml = await response.text();
    const parsed = parseSitemapXml(xml);

    for (const nested of parsed.nestedSitemaps) {
      const normalizedNested = normalizePageUrl(nested);
      if (normalizedNested && isSameOrigin(parseHttpUrl(normalizedNested)!, origin)) {
        sitemapQueue.add(normalizedNested);
      }
    }

    for (const pageUrl of parsed.pageUrls) {
      const normalizedPage = normalizePageUrl(pageUrl);
      const parsedPage = normalizedPage ? parseHttpUrl(normalizedPage) : null;
      if (normalizedPage && parsedPage && isSameOrigin(parsedPage, origin)) {
        pageUrls.add(normalizedPage);
        if (pageUrls.size >= maxPages) {
          break;
        }
      }
    }
  }

  return [...pageUrls];
}

async function findSitemapCandidates(
  startUrl: string,
  fetcher: Fetcher,
): Promise<string[]> {
  const candidates = new Set<string>();
  const parsedStart = parseHttpUrl(startUrl);
  if (!parsedStart) {
    return [];
  }

  const robotsUrl = new URL("/robots.txt", parsedStart.origin).href;
  const robotsResponse = await fetcher(robotsUrl);
  if (robotsResponse.ok) {
    const robotsText = await robotsResponse.text();
    for (const sitemap of parseRobotsSitemaps(robotsText)) {
      const normalized = normalizePageUrl(sitemap);
      if (normalized) {
        candidates.add(normalized);
      }
    }
  }

  for (const path of DEFAULT_SITEMAP_CANDIDATES) {
    candidates.add(new URL(path, parsedStart.origin).href);
  }

  return [...candidates];
}

async function crawlBfs(
  startUrl: string,
  origin: string,
  fetcher: Fetcher,
  maxPages: number,
  discovered: Set<string>,
): Promise<void> {
  const queue: string[] = [];
  const visited = new Set<string>();

  const enqueue = (url: string): void => {
    if (discovered.size >= maxPages || visited.has(url) || queue.includes(url)) {
      return;
    }
    queue.push(url);
  };

  enqueue(startUrl);

  while (queue.length > 0 && discovered.size < maxPages) {
    const current = queue.shift();
    if (!current || visited.has(current)) {
      continue;
    }
    visited.add(current);

    const response = await fetcher(current);
    if (!response.ok) {
      continue;
    }

    if (!isHtmlResponse(response.contentType)) {
      continue;
    }

    discovered.add(current);

    const html = await response.text();
    for (const link of extractLinksFromHtml(html, current)) {
      const parsedLink = parseHttpUrl(link);
      if (!parsedLink || !isSameOrigin(parsedLink, origin)) {
        continue;
      }
      enqueue(link);
    }
  }
}

function isHtmlResponse(contentType: string): boolean {
  const normalized = contentType.toLowerCase();
  return (
    normalized.includes("text/html") ||
    normalized.includes("application/xhtml+xml") ||
    normalized === ""
  );
}

function createDefaultFetcher(): Fetcher {
  return async (url: string) => {
    const response = await fetch(url, {
      redirect: "follow",
      headers: {
        "user-agent": "metaCalkulator/1.0 (+https://github.com/meta-calkulator)",
      },
      signal: AbortSignal.timeout(12_000),
    });

    return {
      ok: response.ok,
      status: response.status,
      contentType: response.headers.get("content-type") ?? "",
      text: () => response.text(),
    };
  };
}

export { DEFAULT_MAX_PAGES };
