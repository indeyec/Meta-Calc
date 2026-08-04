import { API_BASE } from "./config";
import type { PhraseWithFrequency } from "../core/parse";

export type DiscoverResult = {
  startUrl: string;
  origin: string;
  urls: string[];
  stats: {
    fromSitemap: number;
    fromBfs: number;
    total: number;
  };
};

export type FetchedPageMeta = {
  url: string;
  title: string;
  description: string;
  keywords: string;
  status: number | null;
  error: string | null;
};

export type FetchPagesMetaResult = {
  pages: FetchedPageMeta[];
  stats: {
    total: number;
    success: number;
    failed: number;
  };
};

export type PageScoreResult = {
  url: string;
  score: number;
  coverage: {
    title: number;
    description: number;
    keywords: number;
  };
  phrases: Array<{
    text: string;
    marks: { title: boolean; description: boolean; keywords: boolean };
    score: number;
  }>;
};

export type ScorePagesResult = {
  pages: PageScoreResult[];
  summary: {
    averageScore: number;
    phraseCount: number;
    pageCount: number;
  };
};

export type ScoringPageInput = {
  url: string;
  title: string;
  description: string;
  keywords?: string;
};

export type SiteAuditResult = {
  siteUrl: string;
  score: ScorePagesResult;
  pages: ScoringPageInput[];
};

export type GapMissingPhrase = {
  phrase: string;
  frequency: number | null;
  reasons: Array<"lemma" | "lsi" | "intent">;
};

export type GapAuditPageResult = {
  url: string;
  snippet: {
    title: string;
    description: string;
    keywords: string;
    h1: string;
  };
  missingPhrases: GapMissingPhrase[];
};

export type GapAuditResult = {
  siteUrl: string;
  pages: GapAuditPageResult[];
  summary: {
    pageCount: number;
    pagesWithGaps: number;
    phraseCount: number;
  };
};

export type SiteQualityAuditPageResult = {
  url: string;
  snippet: {
    title: string;
    description: string;
    h1: string;
  };
  keyQuery: string;
  quality: PageQualityResult;
};

export type SiteQualityAuditResult = {
  siteUrl: string;
  pages: SiteQualityAuditPageResult[];
  summary: {
    pageCount: number;
    averageScore: number;
    phraseCount: number;
    goodCount: number;
    warningCount: number;
    badCount: number;
  };
};

import type { PageQualityResult } from "../core/page-quality";

export type PageAuditResult = {
  url: string;
  snippet: {
    title: string;
    description: string;
    keywords: string;
    h1: string;
  };
  h1Checks: {
    isEmpty: boolean;
    missingKeyQuery: boolean;
    tooLong: boolean;
    keyQuery: string;
  };
  phrases: Array<{
    phrase: string;
    frequency: number | null;
    marks: { title: boolean; description: boolean; keywords: boolean };
    used: boolean;
  }>;
  unusedHighFrequency: Array<{
    phrase: string;
    frequency: number;
  }>;
  quality: PageQualityResult;
};

export type AuditProgressHandler = (message: string) => void;

class AuditApiError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "AuditApiError";
  }
}

async function postJson<T>(path: string, body: unknown): Promise<T> {
  const response = await fetch(`${API_BASE}${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });

  const contentType = response.headers.get("content-type") ?? "";
  if (contentType.includes("application/json")) {
    const payload = (await response.json()) as { error?: string } & T;
    if (!response.ok) {
      throw new AuditApiError(payload.error ?? `Request failed (${response.status})`);
    }
    return payload;
  }

  if (!response.ok) {
    throw new AuditApiError(`Request failed (${response.status})`);
  }

  return (await response.json()) as T;
}

function toScoringPages(pages: FetchedPageMeta[]): ScoringPageInput[] {
  return pages
    .filter((page) => page.error === null && page.status !== null && page.status < 400)
    .map((page) => ({
      url: page.url,
      title: page.title,
      description: page.description,
      keywords: page.keywords,
    }));
}

export async function runSiteAudit(
  siteUrl: string,
  phrases: string[],
  onProgress: AuditProgressHandler,
): Promise<SiteAuditResult> {
  onProgress("Обнаружение страниц…");
  const discover = await postJson<DiscoverResult>("/api/crawl/discover", {
    url: siteUrl,
  });

  if (discover.urls.length === 0) {
    throw new AuditApiError("На сайте не найдено страниц для проверки");
  }

  onProgress(`Загрузка meta-тегов (${discover.urls.length} стр.)…`);
  const meta = await postJson<FetchPagesMetaResult>("/api/crawl/meta", {
    urls: discover.urls,
  });

  const pages = toScoringPages(meta.pages);
  if (pages.length === 0) {
    throw new AuditApiError("Не удалось получить meta-теги ни с одной страницы");
  }

  onProgress("Оценка покрытия фраз…");
  const score = await postJson<ScorePagesResult>("/api/audit/score", {
    phrases,
    pages,
  });

  onProgress("Готово");
  return { siteUrl, score, pages };
}

export async function runPageAudit(
  pageUrl: string,
  phrases: PhraseWithFrequency[],
  onProgress: AuditProgressHandler,
): Promise<PageAuditResult> {
  onProgress("Загрузка страницы…");
  const result = await postJson<PageAuditResult>("/api/audit/page", {
    pageUrl,
    phrases,
  });
  onProgress("Готово");
  return result;
}

export async function runGapAudit(
  siteUrl: string,
  phrases: PhraseWithFrequency[],
  onProgress: AuditProgressHandler,
): Promise<GapAuditResult> {
  onProgress("Gap-аудит: анализ страниц…");
  const result = await postJson<GapAuditResult>("/api/audit/gap", {
    siteUrl,
    phrases,
  });
  onProgress("Готово");
  return result;
}

export async function runSiteQualityAudit(
  siteUrl: string,
  phrases: PhraseWithFrequency[],
  onProgress: AuditProgressHandler,
): Promise<SiteQualityAuditResult> {
  onProgress("Аудит качества meta: анализ страниц…");
  const result = await postJson<SiteQualityAuditResult>("/api/audit/site-quality", {
    siteUrl,
    phrases,
  });
  onProgress("Готово");
  return result;
}

export async function downloadSiteQualityReport(
  result: SiteQualityAuditResult,
): Promise<Blob> {
  const response = await fetch(`${API_BASE}/api/audit/site-quality-report`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(result),
  });

  if (!response.ok) {
    const contentType = response.headers.get("content-type") ?? "";
    if (contentType.includes("application/json")) {
      const payload = (await response.json()) as { error?: string };
      throw new AuditApiError(payload.error ?? `Request failed (${response.status})`);
    }
    throw new AuditApiError(`Request failed (${response.status})`);
  }

  return response.blob();
}

export async function downloadGapAuditReport(
  result: GapAuditResult,
): Promise<Blob> {
  const response = await fetch(`${API_BASE}/api/audit/gap-report`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(result),
  });

  if (!response.ok) {
    const contentType = response.headers.get("content-type") ?? "";
    if (contentType.includes("application/json")) {
      const payload = (await response.json()) as { error?: string };
      throw new AuditApiError(payload.error ?? `Request failed (${response.status})`);
    }
    throw new AuditApiError(`Request failed (${response.status})`);
  }

  return response.blob();
}

export async function downloadAuditReport(
  siteUrl: string,
  phrases: string[],
  pages: ScoringPageInput[],
): Promise<Blob> {
  const response = await fetch(`${API_BASE}/api/audit/report`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ siteUrl, phrases, pages }),
  });

  if (!response.ok) {
    const contentType = response.headers.get("content-type") ?? "";
    if (contentType.includes("application/json")) {
      const payload = (await response.json()) as { error?: string };
      throw new AuditApiError(payload.error ?? `Request failed (${response.status})`);
    }
    throw new AuditApiError(`Request failed (${response.status})`);
  }

  return response.blob();
}

export { AuditApiError };
