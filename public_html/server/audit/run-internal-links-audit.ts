import type {
  InternalLinksAuditResult,
  InternalLinksProgress,
} from "../../shared/internal-links/types";
import type { ClusterBlock } from "../../shared/cluster-meta/types";
import { discoverUrls } from "../crawler/discover";
import { fetchPagesWithLinks } from "../crawler/fetch-pages-with-links";
import { DEFAULT_MAX_PAGES } from "../crawler/discover";
import { fetchSheetCsv } from "../sheets/fetch-sheet-csv";
import {
  inferSiteUrlFromClusters,
  parseClustersFromCsv,
} from "../sheets/parse-clusters";
import {
  auditInternalLinksFromData,
  buildLinkGraph,
} from "./internal-links-recommendations";

export type RunInternalLinksAuditInput = {
  sheetUrl: string;
  siteUrl?: string;
  maxPages?: number;
  onProgress?: (progress: InternalLinksProgress) => void;
};

export type RunInternalLinksAuditDeps = {
  fetchSheetCsv?: typeof fetchSheetCsv;
  discoverUrls?: typeof discoverUrls;
  fetchPagesWithLinks?: typeof fetchPagesWithLinks;
  now?: () => string;
};

export const INTERNAL_LINKS_FETCH_CONCURRENCY = 8;

export async function runInternalLinksAuditFromClusters(
  input: {
    sheetUrl: string;
    siteUrl: string;
    clusters: ClusterBlock[];
    maxPages?: number;
    onProgress?: (progress: InternalLinksProgress) => void;
  },
  deps: RunInternalLinksAuditDeps = {},
): Promise<InternalLinksAuditResult> {
  const discover = deps.discoverUrls ?? discoverUrls;
  const fetchPages = deps.fetchPagesWithLinks ?? fetchPagesWithLinks;
  const now = deps.now ?? (() => new Date().toISOString());
  const onProgress = input.onProgress;

  const clusters = input.clusters;
  if (clusters.length === 0) {
    throw new Error("В таблице нет кластеров");
  }

  const siteUrl = input.siteUrl.trim();
  if (!siteUrl) {
    throw new Error("Укажите URL сайта");
  }

  const maxPages = Math.min(input.maxPages ?? DEFAULT_MAX_PAGES, DEFAULT_MAX_PAGES);

  onProgress?.({ message: "Обход сайта…" });
  const discovered = await discover(siteUrl, { maxPages });
  if (discovered.urls.length === 0) {
    throw new Error("На сайте не найдено страниц");
  }

  const discoveredTotal = discovered.urls.length;
  onProgress?.({
    message: "Загрузка страниц и ссылок…",
    pagesAnalyzed: 0,
    pagesTotal: discoveredTotal,
  });

  const fetched = await fetchPages(discovered.urls, {
    concurrency: INTERNAL_LINKS_FETCH_CONCURRENCY,
    onPageComplete: (analyzed, total) => {
      onProgress?.({
        message: "Загрузка страниц и ссылок…",
        pagesAnalyzed: analyzed,
        pagesTotal: total,
      });
    },
  });

  const successfulPages = fetched.pages.filter((page) => page.error === null);
  if (successfulPages.length === 0) {
    throw new Error("Не удалось загрузить ни одной страницы");
  }

  onProgress?.({ message: "Расчёт PageRank…" });
  const graph = buildLinkGraph(successfulPages);
  const { pageRanks, recommendations, targets } = auditInternalLinksFromData({
    graph,
    pages: successfulPages,
    clusters,
  });

  const averagePageRank =
    pageRanks.length === 0
      ? 0
      : Math.round(
          pageRanks.reduce((sum, entry) => sum + entry.normalizedScore, 0) /
            pageRanks.length,
        );

  onProgress?.({ message: "Формирование отчёта…" });

  return {
    sheetUrl: input.sheetUrl,
    siteUrl,
    checkedAt: now(),
    pageRanks,
    recommendations,
    summary: {
      pageCount: pageRanks.length,
      edgeCount: graph.edges.length,
      recommendationCount: recommendations.length,
      averagePageRank,
      clusterTargetCount: targets.length,
    },
  };
}

export async function runInternalLinksAudit(
  input: RunInternalLinksAuditInput,
  deps: RunInternalLinksAuditDeps = {},
): Promise<InternalLinksAuditResult> {
  const fetchCsv = deps.fetchSheetCsv ?? fetchSheetCsv;

  input.onProgress?.({ message: "Загрузка таблицы…" });
  const csv = await fetchCsv(input.sheetUrl);
  const clusters = parseClustersFromCsv(csv);
  if (clusters.length === 0) {
    throw new Error("В таблице нет кластеров");
  }

  const siteUrl =
    input.siteUrl?.trim() || inferSiteUrlFromClusters(clusters) || "";
  if (!siteUrl) {
    throw new Error("Укажите URL сайта");
  }

  return runInternalLinksAuditFromClusters(
    {
      sheetUrl: input.sheetUrl,
      siteUrl,
      clusters,
      maxPages: input.maxPages,
      onProgress: input.onProgress,
    },
    deps,
  );
}
