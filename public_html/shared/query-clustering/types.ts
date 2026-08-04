import type { Intent } from "../../src/core/intent";

export type QueryCluster = {
  id: string;
  name: string;
  seeds: string[];
};

export type ImportedPhrase = {
  phrase: string;
  frequency: number | null;
  source: string;
};

export type DedupeMode = "sum" | "max";

export type PhraseAssignment = {
  phrase: string;
  frequency: number | null;
  source: string;
  clusterId: string;
  clusterName: string;
  score: number;
  intent: Intent;
  matchedSeed: string | null;
  isWeakMatch: boolean;
};

export type ClusterSummary = {
  clusterId: string;
  clusterName: string;
  phraseCount: number;
  totalFrequency: number;
};

export type AssignResult = {
  assignments: PhraseAssignment[];
  summaries: ClusterSummary[];
  filteredByMinusWords: number;
};

export type AssignOptions = {
  dedupeMode: DedupeMode;
  minusWords: string[];
  weakScoreThreshold?: number;
};

export const DEFAULT_WEAK_SCORE_THRESHOLD = 35;
