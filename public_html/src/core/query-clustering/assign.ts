import type { ImportedPhrase } from "../../../shared/query-clustering/types";
import {
  DEFAULT_WEAK_SCORE_THRESHOLD,
  type AssignOptions,
  type AssignResult,
  type ClusterSummary,
  type PhraseAssignment,
  type QueryCluster,
} from "../../../shared/query-clustering/types";
import { classifyIntent } from "../intent";
import { dedupePhrases } from "./dedupe";
import { filterMinusWords, getEffectiveMinusPhrases } from "../minus-phrases";
import { buildCooccurrenceIndex } from "../lsi";
import { scorePhraseAgainstClusters } from "./score";

function buildSummaries(
  assignments: PhraseAssignment[],
  clusters: QueryCluster[],
): ClusterSummary[] {
  const byCluster = new Map<string, ClusterSummary>();

  for (const cluster of clusters) {
    byCluster.set(cluster.id, {
      clusterId: cluster.id,
      clusterName: cluster.name,
      phraseCount: 0,
      totalFrequency: 0,
    });
  }

  for (const assignment of assignments) {
    const summary = byCluster.get(assignment.clusterId);
    if (!summary) {
      continue;
    }
    summary.phraseCount += 1;
    summary.totalFrequency += assignment.frequency ?? 0;
  }

  return [...byCluster.values()];
}

function pickBestCluster(
  scores: ReturnType<typeof scorePhraseAgainstClusters>,
  clusters: QueryCluster[],
): { cluster: QueryCluster; score: number; matchedSeed: string | null } {
  const bestScore = scores[0]?.score ?? 0;
  const tied = scores.filter((item) => item.score === bestScore);
  const winnerId = tied[0]?.clusterId ?? clusters[0]?.id;
  const cluster = clusters.find((item) => item.id === winnerId) ?? clusters[0];
  const winner = tied.find((item) => item.clusterId === cluster.id) ?? tied[0];

  return {
    cluster,
    score: winner?.score ?? 0,
    matchedSeed: winner?.matchedSeed ?? null,
  };
}

/**
 * Assigns imported phrases to clusters using scoring; filters minus-words first.
 */
export function assignPhrasesToClusters(
  phrases: ImportedPhrase[],
  clusters: QueryCluster[],
  options: AssignOptions,
): AssignResult {
  if (clusters.length === 0) {
    return { assignments: [], summaries: [], filteredByMinusWords: 0 };
  }

  const { kept, filteredCount } = filterMinusWords(
    phrases,
    getEffectiveMinusPhrases(options.minusWords),
  );
  const deduped = dedupePhrases(kept, options.dedupeMode);
  const corpus = deduped.map((item) => item.phrase);
  const lsiIndex = buildCooccurrenceIndex(corpus);
  const weakThreshold = options.weakScoreThreshold ?? DEFAULT_WEAK_SCORE_THRESHOLD;

  const assignments: PhraseAssignment[] = deduped.map((item) => {
    const scores = scorePhraseAgainstClusters(item.phrase, clusters, corpus, lsiIndex);
    const { cluster, score, matchedSeed } = pickBestCluster(scores, clusters);

    return {
      phrase: item.phrase,
      frequency: item.frequency,
      source: item.source,
      clusterId: cluster.id,
      clusterName: cluster.name,
      score,
      intent: classifyIntent(item.phrase),
      matchedSeed,
      isWeakMatch: score < weakThreshold,
    };
  });

  return {
    assignments,
    summaries: buildSummaries(assignments, clusters),
    filteredByMinusWords: filteredCount,
  };
}

const ASSIGN_CHUNK_SIZE = 400;

function yieldToMain(): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, 0);
  });
}

/**
 * Assigns phrases in chunks so the browser can paint between batches.
 */
export async function assignPhrasesToClustersAsync(
  phrases: ImportedPhrase[],
  clusters: QueryCluster[],
  options: AssignOptions,
  onProgress?: (processed: number, total: number) => void,
): Promise<AssignResult> {
  if (clusters.length === 0) {
    return { assignments: [], summaries: [], filteredByMinusWords: 0 };
  }

  const { kept, filteredCount } = filterMinusWords(
    phrases,
    getEffectiveMinusPhrases(options.minusWords),
  );
  const deduped = dedupePhrases(kept, options.dedupeMode);

  if (deduped.length === 0) {
    return {
      assignments: [],
      summaries: buildSummaries([], clusters),
      filteredByMinusWords: filteredCount,
    };
  }

  await yieldToMain();

  const corpus = deduped.map((item) => item.phrase);
  await yieldToMain();
  const lsiIndex = buildCooccurrenceIndex(corpus);
  const weakThreshold = options.weakScoreThreshold ?? DEFAULT_WEAK_SCORE_THRESHOLD;
  const assignments: PhraseAssignment[] = [];

  for (let index = 0; index < deduped.length; index += ASSIGN_CHUNK_SIZE) {
    const chunk = deduped.slice(index, index + ASSIGN_CHUNK_SIZE);

    for (const item of chunk) {
      const scores = scorePhraseAgainstClusters(item.phrase, clusters, corpus, lsiIndex);
      const { cluster, score, matchedSeed } = pickBestCluster(scores, clusters);

      assignments.push({
        phrase: item.phrase,
        frequency: item.frequency,
        source: item.source,
        clusterId: cluster.id,
        clusterName: cluster.name,
        score,
        intent: classifyIntent(item.phrase),
        matchedSeed,
        isWeakMatch: score < weakThreshold,
      });
    }

    onProgress?.(Math.min(index + ASSIGN_CHUNK_SIZE, deduped.length), deduped.length);

    if (index + ASSIGN_CHUNK_SIZE < deduped.length) {
      await yieldToMain();
    }
  }

  return {
    assignments,
    summaries: buildSummaries(assignments, clusters),
    filteredByMinusWords: filteredCount,
  };
}

/**
 * Reassigns a single phrase to another cluster (manual override).
 */
export function reassignPhrase(
  assignment: PhraseAssignment,
  cluster: QueryCluster,
  score = 100,
): PhraseAssignment {
  return {
    ...assignment,
    clusterId: cluster.id,
    clusterName: cluster.name,
    score,
    matchedSeed: null,
    isWeakMatch: score < DEFAULT_WEAK_SCORE_THRESHOLD,
  };
}
