import { reassignPhrase } from "../core/query-clustering/assign";
import {
  rebuildSummaries,
  syncClusterNames,
} from "./query-clustering-helpers";
import { parseSeedsInput } from "./query-clustering-render";
import type { QueryClusteringPageRuntime } from "./query-clustering-page-runtime";

function refreshAssignmentViews(runtime: QueryClusteringPageRuntime): void {
  runtime.renderClustersPanel();
  runtime.renderSummaryPanel();
  runtime.renderResults();
}

export function applyManualReassign(
  runtime: QueryClusteringPageRuntime,
  phrase: string,
  clusterId: string,
): void {
  const cluster = runtime.session.clusters.find((item) => item.id === clusterId);
  if (!cluster) {
    return;
  }

  runtime.session.assignments = runtime.session.assignments.map((assignment) => {
    if (assignment.phrase !== phrase) {
      return assignment;
    }
    return reassignPhrase(assignment, cluster);
  });
  runtime.session.summaries = rebuildSummaries(
    runtime.session.assignments,
    runtime.session.clusters,
  );
  runtime.persist();
  refreshAssignmentViews(runtime);
}

function getClusterCard(target: EventTarget | null): HTMLElement | null {
  return (target as HTMLElement | null)?.closest<HTMLElement>(
    ".query-clustering__cluster",
  ) ?? null;
}

function getClusterId(card: HTMLElement | null): string | null {
  return card?.getAttribute("data-cluster-id") ?? null;
}

function syncClusterFromCard(
  runtime: QueryClusteringPageRuntime,
  clusterId: string,
  card: HTMLElement,
): void {
  const cluster = runtime.session.clusters.find((item) => item.id === clusterId);
  if (!cluster) {
    return;
  }

  const nameInput = card.querySelector<HTMLInputElement>('[data-field="name"]');
  const seedsInput = card.querySelector<HTMLTextAreaElement>('[data-field="seeds"]');
  const urlInput = card.querySelector<HTMLInputElement>('[data-field="url"]');

  if (nameInput) {
    cluster.name = nameInput.value.trim() || cluster.name;
  }
  if (seedsInput) {
    cluster.seeds = parseSeedsInput(seedsInput.value);
  }
  if (urlInput) {
    if (urlInput.value.trim()) {
      runtime.session.clusterUrls[clusterId] = urlInput.value.trim();
    } else {
      delete runtime.session.clusterUrls[clusterId];
    }
  }
}

export function wireClusteringBindings(runtime: QueryClusteringPageRuntime): void {
  const { clustersEl, resultsTableEl } = runtime.elements;

  clustersEl?.addEventListener("change", (event) => {
    const target = event.target as HTMLElement | null;
    const card = getClusterCard(target);
    const clusterId = getClusterId(card);
    if (!clusterId || !card || !target) {
      return;
    }

    const field = target.getAttribute("data-field");
    if (field === "name" || field === "url") {
      syncClusterFromCard(runtime, clusterId, card);
      runtime.session.assignments = syncClusterNames(
        runtime.session.assignments,
        runtime.session.clusters,
      );
      runtime.session.summaries = rebuildSummaries(
        runtime.session.assignments,
        runtime.session.clusters,
      );
      runtime.persist();
      refreshAssignmentViews(runtime);
      return;
    }

    if (field === "seeds") {
      syncClusterFromCard(runtime, clusterId, card);
      runtime.persist();
      if (runtime.session.phrases.length === 0) {
        return;
      }
      runtime.scheduleRecompute();
    }
  });

  clustersEl?.addEventListener("click", (event) => {
    const target = event.target as HTMLElement | null;
    const removeBtn = target?.closest<HTMLElement>('[data-action="remove-cluster"]');
    if (!removeBtn) {
      return;
    }

    const card = getClusterCard(removeBtn);
    const clusterId = getClusterId(card);
    if (!clusterId) {
      return;
    }

    runtime.session.clusters = runtime.session.clusters.filter(
      (item) => item.id !== clusterId,
    );
    delete runtime.session.clusterUrls[clusterId];
    runtime.persist();
    runtime.renderClustersPanel();
    if (runtime.session.phrases.length > 0) {
      runtime.scheduleRecompute();
      return;
    }
    runtime.renderSummaryPanel();
    runtime.renderResults();
  });

  clustersEl?.addEventListener("dragover", (event) => {
    const dropzone = (event.target as HTMLElement | null)?.closest<HTMLElement>(
      ".query-clustering__dropzone",
    );
    if (!dropzone) {
      return;
    }
    event.preventDefault();
    dropzone.classList.add("query-clustering__dropzone--active");
  });

  clustersEl?.addEventListener("dragleave", (event) => {
    const dropzone = (event.target as HTMLElement | null)?.closest<HTMLElement>(
      ".query-clustering__dropzone",
    );
    if (!dropzone) {
      return;
    }
    dropzone.classList.remove("query-clustering__dropzone--active");
  });

  clustersEl?.addEventListener("drop", (event) => {
    const dropzone = (event.target as HTMLElement | null)?.closest<HTMLElement>(
      ".query-clustering__dropzone",
    );
    const card = getClusterCard(dropzone ?? null);
    const clusterId = getClusterId(card);
    if (!dropzone || !clusterId) {
      return;
    }

    event.preventDefault();
    dropzone.classList.remove("query-clustering__dropzone--active");
    const phrase = event.dataTransfer?.getData("text/plain") || runtime.draggedPhrase;
    if (!phrase) {
      return;
    }
    applyManualReassign(runtime, phrase, clusterId);
  });

  resultsTableEl?.addEventListener("change", (event) => {
    const select = (event.target as HTMLElement | null)?.closest<HTMLSelectElement>(
      "[data-reassign-for]",
    );
    if (!select) {
      return;
    }

    const phrase = select.getAttribute("data-reassign-for");
    if (!phrase) {
      return;
    }
    applyManualReassign(runtime, phrase, select.value);
  });

  resultsTableEl?.addEventListener("dragstart", (event) => {
    const row = (event.target as HTMLElement | null)?.closest<HTMLTableRowElement>(
      ".query-clustering__row",
    );
    if (!row) {
      return;
    }

    runtime.draggedPhrase = row.getAttribute("data-phrase");
    row.classList.add("query-clustering__row--dragging");
    if (event.dataTransfer && runtime.draggedPhrase) {
      event.dataTransfer.setData("text/plain", runtime.draggedPhrase);
      event.dataTransfer.effectAllowed = "move";
    }
  });

  resultsTableEl?.addEventListener("dragend", (event) => {
    const row = (event.target as HTMLElement | null)?.closest<HTMLTableRowElement>(
      ".query-clustering__row",
    );
    if (!row) {
      return;
    }

    runtime.draggedPhrase = null;
    row.classList.remove("query-clustering__row--dragging");
  });
}
