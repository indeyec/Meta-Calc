import type { ClusterMetaAuditResult } from "../cluster-meta/types";
import type { ContentBriefResult } from "../../server/audit/content-brief";
import type { ClusterGapsAuditResult } from "../../server/audit/gap-audit";
import type { PhraseWithFrequency } from "../../src/core/parse";

export const SEO_PIPELINE_SOURCE = "pipeline://query-clustering";

export type SeoPipelineClusterInput = {
  name: string;
  url: string | null;
  phrases: PhraseWithFrequency[];
};

export type SeoPipelineInput = {
  siteUrl: string;
  clusters: SeoPipelineClusterInput[];
  maxPages?: number;
};

export type SeoPipelineResult = {
  siteUrl: string;
  checkedAt: string;
  clusterMeta: ClusterMetaAuditResult;
  clusterGaps: ClusterGapsAuditResult;
  contentBriefs: ContentBriefResult;
};
