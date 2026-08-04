import type {
  ClusterContentBrief,
  ContentBriefResult,
  MetaLengthCheck,
  MetaLengthStatus,
} from "./content-brief";
import {
  CONTENT_BRIEF_DESCRIPTION_LIMITS,
  CONTENT_BRIEF_TITLE_LIMITS,
} from "./content-brief";
import { parseSiteUrl } from "./parse-input";

export type ContentBriefExportInput = {
  siteUrl: string;
  checkedAt: string;
  contentBriefs: ContentBriefResult;
};

const VALID_META_LENGTH_STATUSES = new Set<MetaLengthStatus>([
  "good",
  "too_short",
  "too_long",
]);

function parsePhrase(value: unknown): ClusterContentBrief["topPhrases"][number] | null {
  if (!value || typeof value !== "object") {
    return null;
  }

  const item = value as Record<string, unknown>;
  if (typeof item.phrase !== "string" || item.phrase.trim() === "") {
    return null;
  }

  if (
    item.frequency !== null &&
    (typeof item.frequency !== "number" || Number.isNaN(item.frequency))
  ) {
    return null;
  }

  return {
    phrase: item.phrase.trim(),
    frequency: item.frequency === null ? null : item.frequency,
  };
}

function parseMetaLengthCheck(value: unknown): MetaLengthCheck | null {
  if (!value || typeof value !== "object") {
    return null;
  }

  const check = value as Record<string, unknown>;
  if (
    typeof check.length !== "number" ||
    typeof check.min !== "number" ||
    typeof check.max !== "number" ||
    typeof check.status !== "string" ||
    !VALID_META_LENGTH_STATUSES.has(check.status as MetaLengthStatus)
  ) {
    return null;
  }

  return {
    length: check.length,
    min: check.min,
    max: check.max,
    status: check.status as MetaLengthStatus,
  };
}

function parseCurrentMeta(
  value: unknown,
): ClusterContentBrief["currentMeta"] | null {
  if (value === null) {
    return null;
  }

  if (!value || typeof value !== "object") {
    return null;
  }

  const meta = value as Record<string, unknown>;
  if (
    typeof meta.title !== "string" ||
    typeof meta.description !== "string" ||
    typeof meta.h1 !== "string"
  ) {
    return null;
  }

  const titleLength = parseMetaLengthCheck(meta.titleLength);
  const descriptionLength = parseMetaLengthCheck(meta.descriptionLength);
  if (!titleLength || !descriptionLength) {
    return null;
  }

  return {
    title: meta.title,
    description: meta.description,
    h1: meta.h1,
    titleLength,
    descriptionLength,
  };
}

function parseLimits(value: unknown): { min: number; max: number } | null {
  if (!value || typeof value !== "object") {
    return null;
  }

  const limits = value as Record<string, unknown>;
  if (typeof limits.min !== "number" || typeof limits.max !== "number") {
    return null;
  }

  return { min: limits.min, max: limits.max };
}

function parseTitleLimits(
  value: unknown,
): ClusterContentBrief["titleLimits"] | null {
  const limits = parseLimits(value);
  if (!limits) {
    return null;
  }

  if (
    limits.min !== CONTENT_BRIEF_TITLE_LIMITS.min ||
    limits.max !== CONTENT_BRIEF_TITLE_LIMITS.max
  ) {
    return null;
  }

  return CONTENT_BRIEF_TITLE_LIMITS;
}

function parseDescriptionLimits(
  value: unknown,
): ClusterContentBrief["descriptionLimits"] | null {
  const limits = parseLimits(value);
  if (!limits) {
    return null;
  }

  if (
    limits.min !== CONTENT_BRIEF_DESCRIPTION_LIMITS.min ||
    limits.max !== CONTENT_BRIEF_DESCRIPTION_LIMITS.max
  ) {
    return null;
  }

  return CONTENT_BRIEF_DESCRIPTION_LIMITS;
}

function parseClusterBrief(value: unknown): ClusterContentBrief | null {
  if (!value || typeof value !== "object") {
    return null;
  }

  const brief = value as Record<string, unknown>;
  if (typeof brief.clusterName !== "string" || brief.clusterName.trim() === "") {
    return null;
  }

  if (brief.url !== null && typeof brief.url !== "string") {
    return null;
  }

  if (!Array.isArray(brief.topPhrases)) {
    return null;
  }

  const topPhrases: ClusterContentBrief["topPhrases"] = [];
  for (const phrase of brief.topPhrases) {
    const parsed = parsePhrase(phrase);
    if (!parsed) {
      return null;
    }
    topPhrases.push(parsed);
  }

  if (typeof brief.recommendedH1 !== "string") {
    return null;
  }

  const titleLimits = parseTitleLimits(brief.titleLimits);
  const descriptionLimits = parseDescriptionLimits(brief.descriptionLimits);
  if (!titleLimits || !descriptionLimits) {
    return null;
  }

  if (brief.currentMeta !== null && brief.currentMeta !== undefined) {
    const currentMeta = parseCurrentMeta(brief.currentMeta);
    if (!currentMeta) {
      return null;
    }
  }

  return {
    clusterName: brief.clusterName.trim(),
    url: brief.url === null ? null : brief.url.trim(),
    topPhrases,
    recommendedH1: brief.recommendedH1,
    titleLimits,
    descriptionLimits,
    currentMeta:
      brief.currentMeta === null || brief.currentMeta === undefined
        ? null
        : parseCurrentMeta(brief.currentMeta),
  };
}

function parseContentBriefResult(value: unknown): ContentBriefResult | null {
  if (!value || typeof value !== "object") {
    return null;
  }

  const result = value as Record<string, unknown>;
  if (!Array.isArray(result.clusters)) {
    return null;
  }

  const clusters: ClusterContentBrief[] = [];
  for (const cluster of result.clusters) {
    const parsed = parseClusterBrief(cluster);
    if (!parsed) {
      return null;
    }
    clusters.push(parsed);
  }

  if (!result.summary || typeof result.summary !== "object") {
    return null;
  }

  const summary = result.summary as Record<string, unknown>;
  if (
    typeof summary.totalClusters !== "number" ||
    typeof summary.withCurrentMeta !== "number"
  ) {
    return null;
  }

  return {
    clusters,
    summary: {
      totalClusters: summary.totalClusters,
      withCurrentMeta: summary.withCurrentMeta,
    },
  };
}

export function parseContentBriefExportBody(
  value: unknown,
): ContentBriefExportInput | null {
  if (!value || typeof value !== "object") {
    return null;
  }

  const body = value as Record<string, unknown>;
  const siteUrl = parseSiteUrl(body.siteUrl);
  if (!siteUrl) {
    return null;
  }

  if (typeof body.checkedAt !== "string" || body.checkedAt.trim() === "") {
    return null;
  }

  const contentBriefs = parseContentBriefResult(body.contentBriefs);
  if (!contentBriefs) {
    return null;
  }

  return {
    siteUrl,
    checkedAt: body.checkedAt.trim(),
    contentBriefs,
  };
}
