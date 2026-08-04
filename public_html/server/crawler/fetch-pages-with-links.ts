import type { PageWithLinks } from "../../shared/internal-links/types";
import { extractInternalLinksWithAnchors } from "./links";
import { extractMetaFromHtml } from "./meta";
import type { Fetcher } from "./types";

export type FetchPagesWithLinksOptions = {
  fetcher?: Fetcher;
  concurrency?: number;
  onPageComplete?: (completed: number, total: number) => void;
};

export type FetchPagesWithLinksResult = {
  pages: PageWithLinks[];
  stats: {
    total: number;
    success: number;
    failed: number;
  };
};

const EMPTY_PAGE: Omit<PageWithLinks, "url" | "status" | "error"> = {
  title: "",
  description: "",
  keywords: "",
  h1: "",
  bodyText: "",
  outboundLinks: [],
};

export async function fetchPagesWithLinks(
  urls: string[],
  options: FetchPagesWithLinksOptions = {},
): Promise<FetchPagesWithLinksResult> {
  const fetcher = options.fetcher ?? createDefaultFetcher();
  const concurrency = options.concurrency ?? 1;
  const pages: PageWithLinks[] = new Array(urls.length);
  const onPageComplete = options.onPageComplete;
  const total = urls.length;

  let nextIndex = 0;
  let completed = 0;

  async function worker(): Promise<void> {
    while (nextIndex < urls.length) {
      const index = nextIndex;
      nextIndex += 1;
      const url = urls[index];
      if (!url) {
        continue;
      }
      pages[index] = await fetchSinglePageWithLinks(url, fetcher);
      completed += 1;
      onPageComplete?.(completed, total);
    }
  }

  const workerCount = Math.min(Math.max(concurrency, 1), urls.length || 1);
  await Promise.all(Array.from({ length: workerCount }, () => worker()));

  const success = pages.filter((page) => page.error === null).length;

  return {
    pages,
    stats: {
      total: pages.length,
      success,
      failed: pages.length - success,
    },
  };
}

async function fetchSinglePageWithLinks(
  url: string,
  fetcher: Fetcher,
): Promise<PageWithLinks> {
  try {
    const response = await fetcher(url);

    if (!response.ok) {
      return {
        url,
        ...EMPTY_PAGE,
        status: response.status,
        error: `HTTP ${response.status}`,
      };
    }

    if (!isHtmlResponse(response.contentType)) {
      return {
        url,
        ...EMPTY_PAGE,
        status: response.status,
        error: "Not an HTML page",
      };
    }

    const html = await response.text();
    const meta = extractMetaFromHtml(html);
    const outboundLinks = extractInternalLinksWithAnchors(html, url);

    return {
      url,
      ...meta,
      outboundLinks,
      status: response.status,
      error: null,
    };
  } catch (error: unknown) {
    const message =
      error instanceof Error ? error.message : "Failed to fetch page";
    return {
      url,
      ...EMPTY_PAGE,
      status: null,
      error: message,
    };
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
