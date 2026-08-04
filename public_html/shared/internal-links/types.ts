import type { PhraseWithFrequency } from "../../src/core/parse";

export type InternalLinkEdge = {
  sourceUrl: string;
  targetUrl: string;
  anchor: string;
};

export type LinkGraph = {
  pages: string[];
  edges: InternalLinkEdge[];
};

export type PageWithLinks = {
  url: string;
  title: string;
  description: string;
  keywords: string;
  h1: string;
  bodyText: string;
  outboundLinks: Array<{ targetUrl: string; anchor: string }>;
  status: number | null;
  error: string | null;
};

export type PageRankEntry = {
  url: string;
  pageRank: number;
  normalizedScore: number;
  inlinks: number;
  outlinks: number;
  title: string;
};

export type LinkRecommendation = {
  fromUrl: string;
  toUrl: string;
  suggestedAnchor: string;
  clusterName: string;
  fromPageRank: number;
  toPageRank: number;
  alreadyLinked: boolean;
  reason: string;
};

export type ClusterTarget = {
  clusterName: string;
  url: string;
  phrases: PhraseWithFrequency[];
  topPhrase: string;
  title: string;
  h1: string;
  priorityScore: number;
};

export type InternalLinksProgress = {
  message: string;
  pagesAnalyzed?: number;
  pagesTotal?: number;
};

export type InternalLinksAuditSummary = {
  pageCount: number;
  edgeCount: number;
  recommendationCount: number;
  averagePageRank: number;
  clusterTargetCount: number;
};

export type InternalLinksAuditResult = {
  sheetUrl: string;
  siteUrl: string;
  checkedAt: string;
  pageRanks: PageRankEntry[];
  recommendations: LinkRecommendation[];
  summary: InternalLinksAuditSummary;
};
