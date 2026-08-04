import type { PhraseWithFrequency } from "../../src/core/parse";
import {
  getPhraseMarks,
  parseKeywordsText,
  phraseMatchesInText,
  phraseMatchesKeyword,
} from "../../src/core/matchers";
import {
  isPhraseRelevantToPage,
  type PageContext,
  type RelevanceReason,
} from "../../src/core/relevance";

export type GapPageInput = PageContext;

export type GapMissingPhrase = {
  phrase: string;
  frequency: number | null;
  reasons: RelevanceReason[];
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

function isPhraseUsedInMeta(phrase: string, page: GapPageInput): boolean {
  const marks = getPhraseMarks(phrase, page.title, page.description);
  const inKeywords = phraseMatchesKeyword(
    phrase,
    parseKeywordsText(page.keywords),
  );
  const inH1 = phraseMatchesInText(page.h1, phrase);

  return marks.title || marks.description || inKeywords || inH1;
}

export function auditPageGaps(
  page: GapPageInput,
  phrases: PhraseWithFrequency[],
  allPhraseTexts: string[],
): GapAuditPageResult | null {
  const missingPhrases: GapMissingPhrase[] = [];

  for (const { phrase, frequency } of phrases) {
    const relevance = isPhraseRelevantToPage(phrase, page, allPhraseTexts);
    if (!relevance.relevant || isPhraseUsedInMeta(phrase, page)) {
      continue;
    }

    missingPhrases.push({
      phrase,
      frequency,
      reasons: relevance.reasons,
    });
  }

  if (missingPhrases.length === 0) {
    return null;
  }

  missingPhrases.sort(
    (left, right) => (right.frequency ?? 0) - (left.frequency ?? 0),
  );

  return {
    url: page.url,
    snippet: {
      title: page.title,
      description: page.description,
      keywords: page.keywords,
      h1: page.h1,
    },
    missingPhrases,
  };
}

export type ClusterGapInput = {
  clusterName: string;
  url: string | null;
  phrases: PhraseWithFrequency[];
};

export type ClusterGapAuditEntry = {
  clusterName: string;
  url: string;
  gap: GapAuditPageResult | null;
  skippedReason?: "page_not_fetched";
};

export type ClusterGapsAuditResult = {
  clusters: ClusterGapAuditEntry[];
  summary: {
    totalClusters: number;
    withUrl: number;
    auditedCount: number;
    withGaps: number;
    skippedNoPage: number;
  };
};

export function auditClusterGaps(
  clusters: ClusterGapInput[],
  pagesByUrl: Map<string, GapPageInput>,
): ClusterGapsAuditResult {
  const withUrl = clusters.filter((cluster) => cluster.url);
  const entries: ClusterGapAuditEntry[] = [];
  let auditedCount = 0;
  let withGaps = 0;
  let skippedNoPage = 0;

  for (const cluster of withUrl) {
    const url = cluster.url!;
    const page = pagesByUrl.get(url);
    if (!page) {
      skippedNoPage += 1;
      entries.push({
        clusterName: cluster.clusterName,
        url,
        gap: null,
        skippedReason: "page_not_fetched",
      });
      continue;
    }

    const phraseTexts = cluster.phrases.map((item) => item.phrase);
    const gap = auditPageGaps(page, cluster.phrases, phraseTexts);
    auditedCount += 1;
    if (gap !== null) {
      withGaps += 1;
    }

    entries.push({
      clusterName: cluster.clusterName,
      url,
      gap,
    });
  }

  return {
    clusters: entries,
    summary: {
      totalClusters: clusters.length,
      withUrl: withUrl.length,
      auditedCount,
      withGaps,
      skippedNoPage,
    },
  };
}

export function auditSiteGaps(
  siteUrl: string,
  pages: GapPageInput[],
  phrases: PhraseWithFrequency[],
): GapAuditResult {
  const allPhraseTexts = phrases.map((item) => item.phrase);
  const gapPages = pages
    .map((page) => auditPageGaps(page, phrases, allPhraseTexts))
    .filter((page): page is GapAuditPageResult => page !== null)
    .sort(
      (left, right) =>
        right.missingPhrases.length - left.missingPhrases.length,
    );

  return {
    siteUrl,
    pages: gapPages,
    summary: {
      pageCount: pages.length,
      pagesWithGaps: gapPages.length,
      phraseCount: phrases.length,
    },
  };
}
