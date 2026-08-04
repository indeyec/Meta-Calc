import type { SeoPipelineClusterInput } from "../../shared/seo-pipeline/types";
import type { PhraseWithFrequency } from "../core/parse";
import {
  loadQueryClusteringSession,
  type QueryClusteringSession,
} from "./query-clustering-session";

export function buildPipelineClustersFromSession(
  session: QueryClusteringSession,
): SeoPipelineClusterInput[] {
  const byCluster = new Map<
    string,
    { name: string; url: string | null; phrases: PhraseWithFrequency[] }
  >();

  for (const cluster of session.clusters) {
    const url = session.clusterUrls[cluster.id]?.trim() || null;
    byCluster.set(cluster.id, {
      name: cluster.name,
      url,
      phrases: [],
    });
  }

  for (const assignment of session.assignments) {
    const entry = byCluster.get(assignment.clusterId);
    if (!entry) {
      continue;
    }
    entry.phrases.push({
      phrase: assignment.phrase,
      frequency: assignment.frequency,
    });
  }

  return [...byCluster.values()]
    .filter((cluster) => cluster.phrases.length > 0)
    .map((cluster) => ({
      name: cluster.name,
      url: cluster.url,
      phrases: cluster.phrases,
    }));
}

export function loadPipelineClustersFromQueryClustering(): {
  siteUrl: string;
  clusters: SeoPipelineClusterInput[];
} | null {
  const session = loadQueryClusteringSession();
  const clusters = buildPipelineClustersFromSession(session);
  if (clusters.length === 0) {
    return null;
  }

  return {
    siteUrl: "",
    clusters,
  };
}
