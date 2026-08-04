import type { ClusterMetaAuditResult } from "../../shared/cluster-meta/types";
import type { PhraseWithFrequency } from "../../src/core/parse";
import { getTopPhrases } from "./cluster-match";

export const CONTENT_BRIEF_TOP_PHRASES_LIMIT = 7;
export const CONTENT_BRIEF_TITLE_LIMITS = { min: 30, max: 60 } as const;
export const CONTENT_BRIEF_DESCRIPTION_LIMITS = { min: 70, max: 160 } as const;

export type MetaLengthStatus = "good" | "too_short" | "too_long";

export type MetaLengthCheck = {
  length: number;
  min: number;
  max: number;
  status: MetaLengthStatus;
};

export type ClusterContentBriefInput = {
  clusterName: string;
  url: string | null;
  phrases: PhraseWithFrequency[];
};

export type ClusterContentBriefCurrentMeta = {
  title: string;
  description: string;
  h1: string;
  titleLength: MetaLengthCheck;
  descriptionLength: MetaLengthCheck;
};

export type ClusterContentBrief = {
  clusterName: string;
  url: string | null;
  topPhrases: PhraseWithFrequency[];
  recommendedH1: string;
  titleLimits: typeof CONTENT_BRIEF_TITLE_LIMITS;
  descriptionLimits: typeof CONTENT_BRIEF_DESCRIPTION_LIMITS;
  currentMeta: ClusterContentBriefCurrentMeta | null;
};

export type ContentBriefResult = {
  clusters: ClusterContentBrief[];
  summary: {
    totalClusters: number;
    withCurrentMeta: number;
  };
};

function resolveKeyQuery(phrases: PhraseWithFrequency[]): string {
  let best: PhraseWithFrequency | null = null;

  for (const item of phrases) {
    if (item.frequency === null) {
      if (!best) {
        best = item;
      }
      continue;
    }

    if (!best || best.frequency === null || item.frequency > best.frequency) {
      best = item;
    }
  }

  return best?.phrase ?? "";
}

export function toRecommendedH1(keyQuery: string): string {
  const trimmed = keyQuery.trim();
  if (!trimmed) {
    return "";
  }

  return trimmed.charAt(0).toUpperCase() + trimmed.slice(1);
}

export function checkMetaLength(
  length: number,
  limits: { min: number; max: number },
): MetaLengthCheck {
  let status: MetaLengthStatus = "good";
  if (length < limits.min) {
    status = "too_short";
  } else if (length > limits.max) {
    status = "too_long";
  }

  return {
    length,
    min: limits.min,
    max: limits.max,
    status,
  };
}

export function buildClusterContentBrief(
  cluster: ClusterContentBriefInput,
  clusterMeta: ClusterMetaAuditResult,
): ClusterContentBrief {
  const keyQuery = resolveKeyQuery(cluster.phrases);
  const auditEntry = clusterMeta.clusterAudits.find(
    (entry) => entry.clusterName === cluster.clusterName,
  );

  const currentMeta = auditEntry
    ? {
        title: auditEntry.audit.snippet.title,
        description: auditEntry.audit.snippet.description,
        h1: auditEntry.audit.snippet.h1,
        titleLength: checkMetaLength(
          auditEntry.audit.snippet.title.length,
          CONTENT_BRIEF_TITLE_LIMITS,
        ),
        descriptionLength: checkMetaLength(
          auditEntry.audit.snippet.description.length,
          CONTENT_BRIEF_DESCRIPTION_LIMITS,
        ),
      }
    : null;

  return {
    clusterName: cluster.clusterName,
    url: cluster.url,
    topPhrases: getTopPhrases(cluster.phrases, CONTENT_BRIEF_TOP_PHRASES_LIMIT),
    recommendedH1: toRecommendedH1(keyQuery),
    titleLimits: CONTENT_BRIEF_TITLE_LIMITS,
    descriptionLimits: CONTENT_BRIEF_DESCRIPTION_LIMITS,
    currentMeta,
  };
}

export function buildClusterContentBriefs(
  clusters: ClusterContentBriefInput[],
  clusterMeta: ClusterMetaAuditResult,
): ContentBriefResult {
  const briefs = clusters.map((cluster) =>
    buildClusterContentBrief(cluster, clusterMeta),
  );

  return {
    clusters: briefs,
    summary: {
      totalClusters: clusters.length,
      withCurrentMeta: briefs.filter((brief) => brief.currentMeta !== null).length,
    },
  };
}
