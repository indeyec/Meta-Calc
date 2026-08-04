import type {
  ClusterSummary,
  PhraseAssignment,
  QueryCluster,
} from "../../../shared/query-clustering/types";

export type ExportSheetCsvOptions = {
  clusterUrls?: Record<string, string | null>;
};

function formatFrequency(frequency: number | null): string {
  if (frequency === null) {
    return "";
  }
  return String(frequency);
}

function escapeCsvField(value: string): string {
  if (/[",\n\r]/.test(value)) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

function formatCsvRow(cells: string[]): string {
  return cells.map(escapeCsvField).join(",");
}

function groupAssignmentsByCluster(
  assignments: PhraseAssignment[],
  clusters: QueryCluster[],
): Map<string, PhraseAssignment[]> {
  const grouped = new Map<string, PhraseAssignment[]>();

  for (const cluster of clusters) {
    grouped.set(cluster.id, []);
  }

  for (const assignment of assignments) {
    const bucket = grouped.get(assignment.clusterId);
    if (bucket) {
      bucket.push(assignment);
    }
  }

  return grouped;
}

/**
 * Exports clustering results as CSV compatible with cluster-meta Google Sheet format.
 */
export function exportClusteringSheetCsv(
  assignments: PhraseAssignment[],
  summaries: ClusterSummary[],
  clusters: QueryCluster[],
  options: ExportSheetCsvOptions = {},
): string {
  const grouped = groupAssignmentsByCluster(assignments, clusters);
  const blocks: string[] = [];

  for (const cluster of clusters) {
    const summary = summaries.find((item) => item.clusterId === cluster.id);
    const clusterAssignments = grouped.get(cluster.id) ?? [];
    if (clusterAssignments.length === 0) {
      continue;
    }

    const url = options.clusterUrls?.[cluster.id] ?? "";
    const rows: string[] = [
      formatCsvRow([
        cluster.name,
        formatFrequency(summary?.totalFrequency ?? null),
        url ?? "",
      ]),
    ];

    for (const assignment of clusterAssignments) {
      rows.push(
        formatCsvRow([
          assignment.phrase,
          formatFrequency(assignment.frequency),
          "",
        ]),
      );
    }

    blocks.push(rows.join("\n"));
  }

  return blocks.join("\n\n");
}
