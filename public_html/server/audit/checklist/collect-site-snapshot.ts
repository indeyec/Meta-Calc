import { discoverUrls } from "../../crawler/discover";
import { extractMetaFromHtml } from "../../crawler/meta";
import { parseHtmlDetails } from "../../crawler/parse-html";
import { parseRobotsSitemaps, parseSitemapXml, sitemapHasRecentLastmod } from "../../crawler/sitemap";
import type { Fetcher } from "../../crawler/types";
import { getOrigin, normalizePageUrl, parseHttpUrl } from "../../crawler/url";
import type { SiteSnapshot, SiteSnapshotPage } from "./types";

const MAX_PAGES = 30;
const MAX_BROKEN_LINK_CHECKS = 15;
const DEFAULT_SITEMAP_CANDIDATES = ["/sitemap.xml", "/sitemap_index.xml"];

export type CollectSnapshotOptions = {
  fetcher?: Fetcher;
  maxPages?: number;
};

function createTimedFetcher(baseFetcher?: Fetcher): {
  fetcher: Fetcher;
  getHeaders: (url: string) => Record<string, string>;
  getResponseTime: (url: string) => number | null;
  getFinalUrl: (url: string) => string;
} {
  const headerMap = new Map<string, Record<string, string>>();
  const timeMap = new Map<string, number>();
  const finalUrlMap = new Map<string, string>();

  const fetcher: Fetcher = async (url: string) => {
    const started = Date.now();
    if (baseFetcher) {
      const response = await baseFetcher(url);
      timeMap.set(url, Date.now() - started);
      finalUrlMap.set(url, url);
      return response;
    }

    const response = await fetch(url, {
      redirect: "follow",
      headers: {
        "user-agent": "metaCalkulator/1.0 (+https://github.com/meta-calkulator)",
      },
    });
    const elapsed = Date.now() - started;
    timeMap.set(url, elapsed);
    finalUrlMap.set(url, response.url);

    const headers: Record<string, string> = {};
    response.headers.forEach((value, key) => {
      headers[key.toLowerCase()] = value;
    });
    headerMap.set(url, headers);

    return {
      ok: response.ok,
      status: response.status,
      contentType: response.headers.get("content-type") ?? "",
      text: () => response.text(),
    };
  };

  return {
    fetcher,
    getHeaders: (url) => headerMap.get(url) ?? {},
    getResponseTime: (url) => timeMap.get(url) ?? null,
    getFinalUrl: (url) => finalUrlMap.get(url) ?? url,
  };
}

async function fetchText(
  fetcher: Fetcher,
  url: string,
): Promise<{ status: number; text: string; ok: boolean } | null> {
  try {
    const response = await fetcher(url);
    const text = await response.text();
    return { status: response.status, text, ok: response.ok };
  } catch {
    return null;
  }
}

async function fetchPageSnapshot(
  fetcher: Fetcher,
  url: string,
  getResponseTime: (url: string) => number | null,
): Promise<SiteSnapshotPage | null> {
  try {
    const response = await fetcher(url);
    const responseTimeMs = getResponseTime(url);

    if (!response.ok) {
      return {
        url,
        title: "",
        description: "",
        keywords: "",
        h1: "",
        bodyText: "",
        status: response.status,
        error: `HTTP ${response.status}`,
        html: "",
        details: parseHtmlDetails(""),
        responseTimeMs,
      };
    }

    const contentType = response.contentType.toLowerCase();
    if (
      !contentType.includes("text/html") &&
      !contentType.includes("application/xhtml+xml") &&
      contentType !== ""
    ) {
      return null;
    }

    const html = await response.text();
    const meta = extractMetaFromHtml(html);
    return {
      url,
      ...meta,
      status: response.status,
      error: null,
      html,
      details: parseHtmlDetails(html, url),
      responseTimeMs,
    };
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Fetch failed";
    return {
      url,
      title: "",
      description: "",
      keywords: "",
      h1: "",
      bodyText: "",
      status: null,
      error: message,
      html: "",
      details: parseHtmlDetails(""),
      responseTimeMs: getResponseTime(url),
    };
  }
}

async function loadRobots(
  fetcher: Fetcher,
  origin: string,
): Promise<SiteSnapshot["robotsTxt"]> {
  const robotsUrl = `${origin}/robots.txt`;
  const result = await fetchText(fetcher, robotsUrl);
  if (!result || result.status === 404) {
    return { exists: false, content: "", error: result ? null : "Failed to fetch" };
  }
  return {
    exists: true,
    content: result.text,
    error: result.ok ? null : `HTTP ${result.status}`,
  };
}

async function loadSitemap(
  fetcher: Fetcher,
  origin: string,
  robotsContent: string,
): Promise<SiteSnapshot["sitemap"]> {
  const candidates = new Set<string>(DEFAULT_SITEMAP_CANDIDATES.map((p) => `${origin}${p}`));
  for (const sitemapUrl of parseRobotsSitemaps(robotsContent)) {
    candidates.add(sitemapUrl);
  }

  for (const sitemapUrl of candidates) {
    const result = await fetchText(fetcher, sitemapUrl);
    if (!result || !result.ok) {
      continue;
    }

    const parsed = parseSitemapXml(result.text);
    if (parsed.pageUrls.length > 0 || parsed.nestedSitemaps.length > 0) {
      return {
        exists: true,
        urls: parsed.pageUrls,
        nestedSitemaps: parsed.nestedSitemaps,
        lastmods: parsed.lastmods,
        hasRecentLastmod: sitemapHasRecentLastmod(parsed.lastmods),
        error: null,
      };
    }
  }

  return {
    exists: false,
    urls: [],
    nestedSitemaps: [],
    lastmods: [],
    hasRecentLastmod: false,
    error: null,
  };
}

async function checkRedirectPair(
  _fetcher: Fetcher,
  fromUrl: string,
  toPrefix: string,
): Promise<{ redirects: boolean; status: number | null }> {
  try {
    const response = await fetch(fromUrl, {
      redirect: "manual",
      headers: {
        "user-agent": "metaCalkulator/1.0",
      },
    });
    const location = response.headers.get("location") ?? "";
    const redirects =
      response.status >= 300 &&
      response.status < 400 &&
      location.toLowerCase().startsWith(toPrefix.toLowerCase());
    return { redirects, status: response.status };
  } catch {
    return { redirects: false, status: null };
  }
}

async function checkBrokenLinks(
  fetcher: Fetcher,
  links: string[],
): Promise<SiteSnapshot["linkStatuses"]> {
  const unique = [...new Set(links)].slice(0, MAX_BROKEN_LINK_CHECKS);
  const results: SiteSnapshot["linkStatuses"] = [];

  for (const url of unique) {
    try {
      const response = await fetcher(url);
      results.push({
        url,
        status: response.status,
        error: response.ok ? null : `HTTP ${response.status}`,
      });
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : "Fetch failed";
      results.push({ url, status: null, error: message });
    }
  }

  return results;
}

export async function collectSiteSnapshot(
  siteUrl: string,
  options: CollectSnapshotOptions = {},
): Promise<SiteSnapshot> {
  const parsed = parseHttpUrl(siteUrl);
  if (!parsed) {
    throw new Error("Invalid site URL");
  }

  const normalizedStart = normalizePageUrl(parsed.href);
  if (!normalizedStart) {
    throw new Error("Invalid site URL");
  }

  const origin = getOrigin(parsed);
  const { fetcher, getHeaders, getResponseTime, getFinalUrl } =
    createTimedFetcher(options.fetcher);
  const maxPages = options.maxPages ?? MAX_PAGES;

  const discovered = await discoverUrls(normalizedStart, {
    fetcher,
    maxPages,
  });

  const homepage = await fetchPageSnapshot(
    fetcher,
    normalizedStart,
    getResponseTime,
  );
  const otherUrls = discovered.urls
    .filter((url) => url !== normalizedStart)
    .slice(0, maxPages - 1);
  const otherPages: SiteSnapshotPage[] = [];
  for (const url of otherUrls) {
    const page = await fetchPageSnapshot(fetcher, url, getResponseTime);
    if (page) {
      otherPages.push(page);
    }
  }

  const robotsTxt = await loadRobots(fetcher, origin);
  const sitemap = await loadSitemap(fetcher, origin, robotsTxt.content);

  const httpUrl = normalizedStart.replace(/^https:/i, "http:");
  const httpRedirect = await checkRedirectPair(
    fetcher,
    httpUrl,
    "https:",
  );

  const hostname = parsed.hostname;
  const bareHost = hostname.replace(/^www\./i, "");
  const wwwHost = hostname.startsWith("www.") ? hostname : `www.${hostname}`;
  const httpsOrigin = `https://${bareHost}`;
  const wwwUrl = `${httpsOrigin.replace(bareHost, wwwHost)}/`;
  const nonWwwUrl = `${httpsOrigin}/`;

  let hasWww = false;
  let hasNonWww = false;
  try {
    const wwwResponse = await fetcher(wwwUrl);
    hasWww = wwwResponse.ok || wwwResponse.status < 400;
  } catch {
    // www variant unavailable
  }
  try {
    const nonWwwResponse = await fetcher(nonWwwUrl);
    hasNonWww = nonWwwResponse.ok || nonWwwResponse.status < 400;
  } catch {
    // non-www variant unavailable
  }

  const internalLinks = homepage?.details.linkHrefs ?? [];
  const normalizedLinks = internalLinks
    .map((href: string) => normalizePageUrl(href, normalizedStart))
    .filter((href): href is string => Boolean(href));
  const linkStatuses = await checkBrokenLinks(fetcher, normalizedLinks);
  const brokenLinks = linkStatuses
    .filter((item) => item.status === 404 || item.error !== null)
    .map((item) => item.url);

  return {
    siteUrl: normalizedStart,
    origin,
    homepage,
    pages: homepage ? [homepage, ...otherPages] : otherPages,
    discoveredUrls: discovered.urls,
    robotsTxt,
    sitemap,
    headers: getHeaders(normalizedStart),
    httpRedirect: {
      httpUrl,
      httpsUrl: getFinalUrl(normalizedStart),
      redirectsToHttps: httpRedirect.redirects,
      status: httpRedirect.status,
    },
    wwwRedirect: {
      hasWww,
      hasNonWww,
      consistent: !(hasWww && hasNonWww),
    },
    brokenLinks,
    linkStatuses,
  };
}
