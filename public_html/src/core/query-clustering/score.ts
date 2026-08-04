import type { QueryCluster } from "../../../shared/query-clustering/types";
import { phraseMatchesInText } from "../matchers";
import { buildCooccurrenceIndex, getLsiTerms, type CooccurrenceIndex } from "../lsi";
import { stemRussian } from "../stem/russian";
import { tokenizeWords } from "../tokenize";

export const SCORE_EXACT = 100;
export const SCORE_SUBSTRING = 75;
export const SCORE_STEM_MAX = 55;
export const SCORE_LSI_BOOST = 15;

export type ClusterScore = {
  clusterId: string;
  score: number;
  matchedSeed: string | null;
};

function normalizeText(value: string): string {
  return value.trim().toLocaleLowerCase();
}

function clusterCandidates(cluster: QueryCluster): string[] {
  return [cluster.name, ...cluster.seeds].filter((value) => value.trim().length > 0);
}

function stemOverlapScore(phrase: string, candidate: string): number {
  const phraseStems = new Set(
    tokenizeWords(phrase)
      .map((token) => stemRussian(token))
      .filter((stem) => stem.length >= 3),
  );
  const candidateStems = tokenizeWords(candidate)
    .map((token) => stemRussian(token))
    .filter((stem) => stem.length >= 3);

  if (candidateStems.length === 0 || phraseStems.size === 0) {
    return 0;
  }

  const overlap = candidateStems.filter((stem) => phraseStems.has(stem)).length;
  return Math.round((overlap / candidateStems.length) * SCORE_STEM_MAX);
}

function lsiBoostScore(
  phrase: string,
  cluster: QueryCluster,
  corpus: string[],
  lsiIndex: CooccurrenceIndex,
): number {
  const clusterText = clusterCandidates(cluster).join(" ");
  const lsiTerms = getLsiTerms(phrase, lsiIndex, corpus);

  for (const term of lsiTerms) {
    if (phraseMatchesInText(clusterText, term)) {
      return SCORE_LSI_BOOST;
    }
  }

  return 0;
}

/**
 * Scores how well a phrase matches a cluster (0–100).
 */
export function scorePhraseAgainstCluster(
  phrase: string,
  cluster: QueryCluster,
  corpus: string[],
  lsiIndex: CooccurrenceIndex,
): ClusterScore {
  const normalizedPhrase = normalizeText(phrase);

  for (const candidate of clusterCandidates(cluster)) {
    if (normalizedPhrase === normalizeText(candidate)) {
      return {
        clusterId: cluster.id,
        score: SCORE_EXACT,
        matchedSeed: candidate === cluster.name ? null : candidate,
      };
    }
  }

  for (const seed of cluster.seeds) {
    if (
      phraseMatchesInText(seed, phrase) ||
      phraseMatchesInText(phrase, seed)
    ) {
      return {
        clusterId: cluster.id,
        score: SCORE_SUBSTRING,
        matchedSeed: seed,
      };
    }
  }

  if (phraseMatchesInText(cluster.name, phrase)) {
    return {
      clusterId: cluster.id,
      score: SCORE_SUBSTRING,
      matchedSeed: null,
    };
  }

  let bestStemScore = 0;
  let matchedSeed: string | null = null;

  for (const candidate of clusterCandidates(cluster)) {
    const stemScore = stemOverlapScore(phrase, candidate);
    if (stemScore > bestStemScore) {
      bestStemScore = stemScore;
      matchedSeed = candidate === cluster.name ? null : candidate;
    }
  }

  const boostedScore = Math.min(
    100,
    bestStemScore + lsiBoostScore(phrase, cluster, corpus, lsiIndex),
  );

  return {
    clusterId: cluster.id,
    score: boostedScore,
    matchedSeed,
  };
}

/**
 * Scores a phrase against all clusters; sorted by score desc, then input order.
 */
export function scorePhraseAgainstClusters(
  phrase: string,
  clusters: QueryCluster[],
  corpus: string[],
  lsiIndex: CooccurrenceIndex = buildCooccurrenceIndex(corpus),
): ClusterScore[] {
  return clusters
    .map((cluster) => scorePhraseAgainstCluster(phrase, cluster, corpus, lsiIndex))
    .sort((left, right) => right.score - left.score);
}
