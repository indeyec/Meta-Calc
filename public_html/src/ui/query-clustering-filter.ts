import type { PhraseAssignment } from "../../shared/query-clustering/types";

export type AssignmentFilter = {
  text: string;
  clusterId: string | "all";
  weakOnly: boolean;
};

export const EMPTY_ASSIGNMENT_FILTER: AssignmentFilter = {
  text: "",
  clusterId: "all",
  weakOnly: false,
};

/**
 * Filters phrase assignments for the results table.
 */
export function filterAssignments(
  assignments: PhraseAssignment[],
  filter: AssignmentFilter,
): PhraseAssignment[] {
  const normalizedText = filter.text.trim().toLowerCase();

  return assignments.filter((assignment) => {
    if (filter.clusterId !== "all" && assignment.clusterId !== filter.clusterId) {
      return false;
    }

    if (filter.weakOnly && !assignment.isWeakMatch) {
      return false;
    }

    if (!normalizedText) {
      return true;
    }

    return (
      assignment.phrase.toLowerCase().includes(normalizedText)
      || assignment.clusterName.toLowerCase().includes(normalizedText)
      || assignment.source.toLowerCase().includes(normalizedText)
    );
  });
}
