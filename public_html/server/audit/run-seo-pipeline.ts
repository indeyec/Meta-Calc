import type { ClusterMetaAuditResult } from "../../shared/cluster-meta/types";
import type {
  SeoPipelineInput,
  SeoPipelineResult,
} from "../../shared/seo-pipeline/types";
import { SEO_PIPELINE_SOURCE } from "../../shared/seo-pipeline/types";
import { buildClusterContentBriefs } from "./content-brief";
import {
  auditClusterGaps,
  type GapPageInput,
} from "./gap-audit";
import {
  runClusterMetaAuditFromClusters,
  type RunClusterMetaAuditFromClustersDeps,
} from "./run-cluster-meta-audit";

export type RunSeoPipelineDeps = RunClusterMetaAuditFromClustersDeps;

function toClusterBlocks(input: SeoPipelineInput) {
  return input.clusters.map((cluster) => ({
    name: cluster.name,
    url: cluster.url,
    phrases: cluster.phrases,
  }));
}

function pagesByUrlFromClusterMeta(
  clusterMeta: ClusterMetaAuditResult,
): Map<string, GapPageInput> {
  const pagesByUrl = new Map<string, GapPageInput>();

  for (const entry of clusterMeta.clusterAudits) {
    pagesByUrl.set(entry.url, {
      url: entry.url,
      title: entry.audit.snippet.title,
      description: entry.audit.snippet.description,
      keywords: entry.audit.snippet.keywords,
      h1: entry.audit.snippet.h1,
    });
  }

  return pagesByUrl;
}

export async function runSeoPipeline(
  input: SeoPipelineInput,
  deps: RunSeoPipelineDeps = {},
): Promise<SeoPipelineResult> {
  const siteUrl = input.siteUrl.trim();
  if (!siteUrl) {
    throw new Error("Укажите URL сайта");
  }

  if (input.clusters.length === 0) {
    throw new Error("Нет кластеров для pipeline");
  }

  const clusterMeta = await runClusterMetaAuditFromClusters(
    {
      sheetUrl: SEO_PIPELINE_SOURCE,
      siteUrl,
      clusters: toClusterBlocks(input),
      maxPages: input.maxPages,
    },
    deps,
  );

  const clusterGaps = auditClusterGaps(
    input.clusters.map((cluster) => ({
      clusterName: cluster.name,
      url: cluster.url,
      phrases: cluster.phrases,
    })),
    pagesByUrlFromClusterMeta(clusterMeta),
  );

  const contentBriefs = buildClusterContentBriefs(
    input.clusters.map((cluster) => ({
      clusterName: cluster.name,
      url: cluster.url,
      phrases: cluster.phrases,
    })),
    clusterMeta,
  );

  return {
    siteUrl: clusterMeta.siteUrl,
    checkedAt: clusterMeta.checkedAt,
    clusterMeta,
    clusterGaps,
    contentBriefs,
  };
}
