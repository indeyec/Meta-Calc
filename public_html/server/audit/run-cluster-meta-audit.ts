import type {
  ClusterMetaAuditResult,
  ClusterBlock,
  ClusterMetaProgress,
  ClusterUrlSuggestion,
  UnmatchedCluster,
  UnmatchedPage,
} from "../../shared/cluster-meta/types";
import { discoverUrls } from "../crawler/discover";
import { fetchPagesMeta } from "../crawler/fetch-meta";
import type { FetchedPageMeta } from "../crawler/meta-types";
import { fetchSheetCsv } from "../sheets/fetch-sheet-csv";
import {
  inferSiteUrlFromClusters,
  parseClustersFromCsv,
} from "../sheets/parse-clusters";
import { getTopPhrases, matchClusterToPage } from "./cluster-match";
import { auditPage } from "./page-audit";

export type RunClusterMetaAuditInput = {
  sheetUrl: string;
  siteUrl?: string;
  maxPages?: number;
  onProgress?: (progress: ClusterMetaProgress) => void;
};

export type RunClusterMetaAuditDeps = {
  fetchSheetCsv?: typeof fetchSheetCsv;
  discoverUrls?: typeof discoverUrls;
  fetchPagesMeta?: typeof fetchPagesMeta;
  now?: () => string;
};

const DEFAULT_MAX_PAGES = 100;
export const CLUSTER_META_DEFAULT_MAX_PAGES = 30;
export const CLUSTER_META_FETCH_CONCURRENCY = 8;

async function fetchSuccessfulPages(
  urls: string[],
  fetchMeta: typeof fetchPagesMeta,
  onPageProgress?: (analyzed: number, total: number) => void,
): Promise<FetchedPageMeta[]> {
  if (urls.length === 0) {
    return [];
  }

  const fetched = await fetchMeta(urls, {
    concurrency: CLUSTER_META_FETCH_CONCURRENCY,
    onPageComplete: onPageProgress,
  });
  return fetched.pages.filter((page) => page.error === null);
}

export function buildUnmatchedLists(
  clustersWithUrl: ClusterBlock[],
  clustersWithoutUrl: ClusterBlock[],
  clusterAudits: ClusterMetaAuditResult["clusterAudits"],
  urlSuggestions: ClusterUrlSuggestion[],
  crawlPages: FetchedPageMeta[],
): { unmatchedClusters: UnmatchedCluster[]; unmatchedPages: UnmatchedPage[] } {
  const matchedUrls = new Set<string>();
  for (const audit of clusterAudits) {
    matchedUrls.add(audit.url);
  }
  for (const suggestion of urlSuggestions) {
    matchedUrls.add(suggestion.suggestedUrl);
  }

  const suggestedClusterNames = new Set(
    urlSuggestions.map((suggestion) => suggestion.clusterName),
  );
  const auditedClusterNames = new Set(
    clusterAudits.map((audit) => audit.clusterName),
  );

  const unmatchedClusters = [
    ...clustersWithoutUrl
      .filter((cluster) => !suggestedClusterNames.has(cluster.name))
      .map((cluster) => ({ clusterName: cluster.name })),
    ...clustersWithUrl
      .filter((cluster) => !auditedClusterNames.has(cluster.name))
      .map((cluster) => ({ clusterName: cluster.name })),
  ].sort((left, right) =>
    left.clusterName.localeCompare(right.clusterName, "ru"),
  );

  const unmatchedPages = crawlPages
    .filter((page) => !matchedUrls.has(page.url))
    .map((page) => ({ url: page.url, title: page.title }))
    .sort((left, right) => left.url.localeCompare(right.url));

  return { unmatchedClusters, unmatchedPages };
}

function sortClusterMetaResult(result: ClusterMetaAuditResult): ClusterMetaAuditResult {
  result.clusterAudits.sort(
    (left, right) => right.audit.quality.score - left.audit.quality.score,
  );
  result.urlSuggestions.sort((left, right) => {
    if (right.matchedPhrasesCount !== left.matchedPhrasesCount) {
      return right.matchedPhrasesCount - left.matchedPhrasesCount;
    }
    return right.score - left.score;
  });
  return result;
}

export type RunClusterMetaAuditFromClustersInput = {
  sheetUrl: string;
  siteUrl: string;
  clusters: ClusterBlock[];
  maxPages?: number;
  onProgress?: (progress: ClusterMetaProgress) => void;
};

export type RunClusterMetaAuditFromClustersDeps = {
  discoverUrls?: typeof discoverUrls;
  fetchPagesMeta?: typeof fetchPagesMeta;
  now?: () => string;
};

export async function runClusterMetaAuditFromClusters(
  input: RunClusterMetaAuditFromClustersInput,
  deps: RunClusterMetaAuditFromClustersDeps = {},
): Promise<ClusterMetaAuditResult> {
  const discover = deps.discoverUrls ?? discoverUrls;
  const fetchMeta = deps.fetchPagesMeta ?? fetchPagesMeta;
  const now = deps.now ?? (() => new Date().toISOString());
  const onProgress = input.onProgress;

  const clusters = input.clusters;
  if (clusters.length === 0) {
    throw new Error("В таблице нет кластеров");
  }

  const siteUrl = input.siteUrl.trim();
  if (!siteUrl) {
    throw new Error("Укажите URL сайта для подбора страниц");
  }

  const maxPages = Math.min(
    input.maxPages ?? CLUSTER_META_DEFAULT_MAX_PAGES,
    DEFAULT_MAX_PAGES,
  );
  const clustersWithoutUrl = clusters.filter((cluster) => !cluster.url);
  const clustersWithUrl = clusters.filter((cluster) => cluster.url);

  const uniqueAuditUrls = [
    ...new Set(
      clustersWithUrl
        .map((cluster) => cluster.url)
        .filter((url): url is string => Boolean(url)),
    ),
  ];

  const reportPageProgress = (
    message: string,
    pagesAnalyzed: number,
    pagesTotal: number,
    clustersMatched = 0,
  ): void => {
    onProgress?.({
      message,
      pagesAnalyzed,
      pagesTotal,
      clustersMatched,
      clustersTotal: clustersWithoutUrl.length,
    });
  };

  reportPageProgress("Анализ страниц с URL…", 0, uniqueAuditUrls.length);

  const auditedPages = await fetchSuccessfulPages(
    uniqueAuditUrls,
    fetchMeta,
    (analyzed, total) => {
      reportPageProgress("Анализ страниц с URL…", analyzed, total);
    },
  );
  const pageByUrl = new Map(auditedPages.map((page) => [page.url, page]));

  let crawlPages: FetchedPageMeta[] = [];
  let urlSuggestions: ClusterUrlSuggestion[] = [];

  if (clustersWithoutUrl.length > 0) {
    onProgress?.({
      message: "Обход сайта…",
      clustersMatched: 0,
      clustersTotal: clustersWithoutUrl.length,
    });

    let discovered = await discover(siteUrl, { maxPages, sitemapOnly: true });
    if (discovered.urls.length === 0) {
      discovered = await discover(siteUrl, {
        maxPages: Math.min(maxPages, 15),
      });
    }
    if (discovered.urls.length === 0) {
      throw new Error("На сайте не найдено страниц");
    }

    const discoveredTotal = discovered.urls.length;
    reportPageProgress("Загрузка страниц сайта…", 0, discoveredTotal);

    crawlPages = await fetchSuccessfulPages(
      discovered.urls,
      fetchMeta,
      (analyzed, total) => {
        reportPageProgress("Загрузка страниц сайта…", analyzed, total);
      },
    );

    let clustersMatched = 0;
    urlSuggestions = clustersWithoutUrl
      .map((cluster) => {
        const suggestion = matchClusterToPage(cluster, crawlPages);
        if (suggestion !== null) {
          clustersMatched += 1;
        }
        reportPageProgress(
          "Подбор URL для кластеров…",
          crawlPages.length,
          discoveredTotal,
          clustersMatched,
        );
        return suggestion;
      })
      .filter((suggestion): suggestion is ClusterUrlSuggestion => suggestion !== null);
  }

  const clusterAudits = clustersWithUrl.flatMap((cluster) => {
    const page = pageByUrl.get(cluster.url ?? "");
    if (!page) {
      return [];
    }

    return [
      {
        clusterName: cluster.name,
        url: cluster.url!,
        topPhrases: getTopPhrases(cluster.phrases, 7),
        audit: auditPage(
          page.url,
          {
            title: page.title,
            description: page.description,
            keywords: page.keywords,
            h1: page.h1,
            bodyText: page.bodyText,
          },
          cluster.phrases,
        ),
      },
    ];
  });

  const { unmatchedClusters, unmatchedPages } = buildUnmatchedLists(
    clustersWithUrl,
    clustersWithoutUrl,
    clusterAudits,
    urlSuggestions,
    crawlPages,
  );

  onProgress?.({ message: "Формирование отчёта…" });

  return sortClusterMetaResult({
    sheetUrl: input.sheetUrl,
    siteUrl,
    checkedAt: now(),
    urlSuggestions,
    clusterAudits,
    unmatchedClusters,
    unmatchedPages,
    summary: {
      totalClusters: clusters.length,
      withUrl: clustersWithUrl.length,
      withoutUrl: clustersWithoutUrl.length,
      auditedCount: clusterAudits.length,
    },
  });
}

export async function runClusterMetaAudit(
  input: RunClusterMetaAuditInput,
  deps: RunClusterMetaAuditDeps = {},
): Promise<ClusterMetaAuditResult> {
  const fetchCsv = deps.fetchSheetCsv ?? fetchSheetCsv;

  const csv = await fetchCsv(input.sheetUrl);
  input.onProgress?.({ message: "Загрузка таблицы…" });
  const clusters = parseClustersFromCsv(csv);
  if (clusters.length === 0) {
    throw new Error("В таблице нет кластеров");
  }

  const siteUrl =
    input.siteUrl?.trim() || inferSiteUrlFromClusters(clusters) || "";
  if (!siteUrl) {
    throw new Error("Укажите URL сайта для подбора страниц");
  }

  return runClusterMetaAuditFromClusters(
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
