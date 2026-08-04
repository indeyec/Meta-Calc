import type {
  ClusterSummary,
  PhraseAssignment,
  QueryCluster,
} from "../../shared/query-clustering/types";

export function nextClusterId(clusters: QueryCluster[]): string {
  let max = 0;
  for (const cluster of clusters) {
    const match = /^cluster-(\d+)$/.exec(cluster.id);
    if (match) {
      max = Math.max(max, Number(match[1]));
    }
  }
  return `cluster-${max + 1}`;
}

export function rebuildSummaries(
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

export function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

export function downloadText(text: string, filename: string, mimeType: string): void {
  downloadBlob(new Blob([text], { type: mimeType }), filename);
}

export function syncClusterNames(
  assignments: PhraseAssignment[],
  clusters: QueryCluster[],
): PhraseAssignment[] {
  const names = new Map(clusters.map((cluster) => [cluster.id, cluster.name]));
  return assignments.map((assignment) => ({
    ...assignment,
    clusterName: names.get(assignment.clusterId) ?? assignment.clusterName,
  }));
}
