export type ParsedSitemap = {
  pageUrls: string[];
  nestedSitemaps: string[];
  lastmods: string[];
};

export function parseSitemapXml(xml: string): ParsedSitemap {
  const pageUrls: string[] = [];
  const nestedSitemaps: string[] = [];
  const lastmods: string[] = [];

  const urlLocPattern =
    /<url>\s*<loc>\s*([^<]+?)\s*<\/loc>[\s\S]*?<\/url>/gi;
  const sitemapLocPattern =
    /<sitemap>\s*<loc>\s*([^<]+?)\s*<\/loc>[\s\S]*?<\/sitemap>/gi;
  const lastmodPattern = /<lastmod>\s*([^<]+?)\s*<\/lastmod>/gi;

  for (const match of xml.matchAll(urlLocPattern)) {
    const loc = match[1]?.trim();
    if (loc) {
      pageUrls.push(loc);
    }
  }

  for (const match of xml.matchAll(sitemapLocPattern)) {
    const loc = match[1]?.trim();
    if (loc) {
      nestedSitemaps.push(loc);
    }
  }

  for (const match of xml.matchAll(lastmodPattern)) {
    const value = match[1]?.trim();
    if (value) {
      lastmods.push(value);
    }
  }

  return { pageUrls, nestedSitemaps, lastmods };
}

export function sitemapHasRecentLastmod(
  lastmods: string[],
  maxAgeDays = 90,
): boolean {
  const cutoff = Date.now() - maxAgeDays * 24 * 60 * 60 * 1000;
  return lastmods.some((value) => {
    const parsed = Date.parse(value);
    return !Number.isNaN(parsed) && parsed >= cutoff;
  });
}

export function parseRobotsSitemaps(text: string): string[] {
  const sitemaps: string[] = [];

  for (const line of text.split(/\r?\n/)) {
    const match = line.match(/^\s*sitemap:\s*(.+)\s*$/i);
    if (match?.[1]) {
      sitemaps.push(match[1].trim());
    }
  }

  return sitemaps;
}
