import type { PhraseWithFrequency } from "../../src/core/parse";
import type { PageAuditResult } from "../../server/audit/page-audit";

export type ClusterBlock = {
  name: string;
  url: string | null;
  phrases: PhraseWithFrequency[];
};

export type ClusterUrlSuggestion = {
  clusterName: string;
  suggestedUrl: string;
  score: number;
  matchedPhrasesCount: number;
};

export type ClusterAuditEntry = {
  clusterName: string;
  url: string;
  topPhrases: PhraseWithFrequency[];
  audit: PageAuditResult;
};

export type ClusterMetaAuditSummary = {
  totalClusters: number;
  withUrl: number;
  withoutUrl: number;
  auditedCount: number;
};

export type UnmatchedCluster = {
  clusterName: string;
};

export type UnmatchedPage = {
  url: string;
  title: string;
};

export type ClusterMetaAuditResult = {
  sheetUrl: string;
  siteUrl: string;
  checkedAt: string;
  urlSuggestions: ClusterUrlSuggestion[];
  clusterAudits: ClusterAuditEntry[];
  unmatchedClusters: UnmatchedCluster[];
  unmatchedPages: UnmatchedPage[];
  summary: ClusterMetaAuditSummary;
};

export type ClusterMetaProgress = {
  message: string;
  pagesAnalyzed?: number;
  pagesTotal?: number;
  clustersMatched?: number;
  clustersTotal?: number;
};
