import type {
  ClusterSummary,
  ImportedPhrase,
  PhraseAssignment,
  QueryCluster,
} from "../../shared/query-clustering/types";

export const QUERY_CLUSTERING_STORAGE_KEY = "query-clustering-session";
export const SESSION_VERSION = 1 as const;

export type QueryClusteringSession = {
  version: typeof SESSION_VERSION;
  clusters: QueryCluster[];
  phrases: ImportedPhrase[];
  assignments: PhraseAssignment[];
  summaries: ClusterSummary[];
  minusWords: string[];
  sheetUrl: string;
  clusterUrls: Record<string, string>;
  weakScoreThreshold: number;
  includeClusterSheets: boolean;
  filteredByMinusWords: number;
};

export function createEmptySession(): QueryClusteringSession {
  return {
    version: SESSION_VERSION,
    clusters: [],
    phrases: [],
    assignments: [],
    summaries: [],
    minusWords: [],
    sheetUrl: "",
    clusterUrls: {},
    weakScoreThreshold: 35,
    includeClusterSheets: false,
    filteredByMinusWords: 0,
  };
}

export function loadQueryClusteringSession(): QueryClusteringSession {
  const raw = localStorage.getItem(QUERY_CLUSTERING_STORAGE_KEY);
  if (!raw) {
    return createEmptySession();
  }

  try {
    const parsed = JSON.parse(raw) as Partial<QueryClusteringSession>;
    if (parsed.version !== SESSION_VERSION) {
      return createEmptySession();
    }

    return {
      ...createEmptySession(),
      ...parsed,
      version: SESSION_VERSION,
      clusterUrls: parsed.clusterUrls ?? {},
    };
  } catch {
    return createEmptySession();
  }
}

export function saveQueryClusteringSession(session: QueryClusteringSession): void {
  localStorage.setItem(QUERY_CLUSTERING_STORAGE_KEY, JSON.stringify(session));
}

export function clearQueryClusteringSession(): void {
  localStorage.removeItem(QUERY_CLUSTERING_STORAGE_KEY);
}
