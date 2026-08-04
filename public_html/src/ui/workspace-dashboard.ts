import type { WorkspaceProjectData } from "../../shared/workspace/types";
import { getPhraseMarks } from "../core/matchers";
import {
  computePhraseResult,
  parsePhrasesFromText,
  parsePhrasesWithFrequency,
} from "../core/parse";

export const WORKSPACE_DASHBOARD_SELECTORS = {
  root: '[data-testid="workspace-dashboard"]',
  grid: '[data-testid="workspace-dashboard-grid"]',
} as const;

export type WorkspaceDashboardMetrics = {
  calculatorPhraseCount: number;
  uniqueWordCount: number;
  auditPhraseCount: number;
  titleCoverage: number | null;
  descriptionCoverage: number | null;
};

export function computeWorkspaceDashboardMetrics(
  data: WorkspaceProjectData,
): WorkspaceDashboardMetrics {
  const calculatorPhrases = parsePhrasesFromText(data.calculatorPhraseText);
  const auditPhrases = parsePhrasesWithFrequency(data.auditPhraseText);
  const uniqueWordCount = computePhraseResult(
    data.calculatorPhraseText,
  ).rankedPhrases.length;

  let titleCovered = 0;
  let descriptionCovered = 0;

  for (const phrase of calculatorPhrases) {
    const marks = getPhraseMarks(phrase, data.metaTitle, data.metaDescription);
    if (marks.title) {
      titleCovered += 1;
    }
    if (marks.description) {
      descriptionCovered += 1;
    }
  }

  const total = calculatorPhrases.length;

  return {
    calculatorPhraseCount: total,
    uniqueWordCount,
    auditPhraseCount: auditPhrases.length,
    titleCoverage: total > 0 ? titleCovered / total : null,
    descriptionCoverage: total > 0 ? descriptionCovered / total : null,
  };
}

function formatCoverage(value: number | null): string {
  if (value === null) {
    return "—";
  }

  return `${Math.round(value * 100)}%`;
}

function coverageToneClass(value: number | null): string {
  if (value === null) {
    return "";
  }

  if (value >= 0.8) {
    return " workspace-dashboard__item--good";
  }

  if (value >= 0.5) {
    return " workspace-dashboard__item--medium";
  }

  return " workspace-dashboard__item--low";
}

export function renderWorkspaceDashboard(
  container: HTMLElement,
  metrics: WorkspaceDashboardMetrics,
): void {
  const grid = container.querySelector<HTMLElement>(
    WORKSPACE_DASHBOARD_SELECTORS.grid,
  );
  if (!grid) {
    return;
  }

  grid.innerHTML = `
    <div class="workspace-dashboard__item${coverageToneClass(metrics.titleCoverage)}">
      <span class="workspace-dashboard__value" data-testid="workspace-dashboard-title-coverage">${formatCoverage(metrics.titleCoverage)}</span>
      <span class="workspace-dashboard__label">Покрытие title</span>
    </div>
    <div class="workspace-dashboard__item${coverageToneClass(metrics.descriptionCoverage)}">
      <span class="workspace-dashboard__value" data-testid="workspace-dashboard-description-coverage">${formatCoverage(metrics.descriptionCoverage)}</span>
      <span class="workspace-dashboard__label">Покрытие description</span>
    </div>
    <div class="workspace-dashboard__item">
      <span class="workspace-dashboard__value" data-testid="workspace-dashboard-calculator-count">${metrics.calculatorPhraseCount}</span>
      <span class="workspace-dashboard__label">Фраз калькулятора</span>
    </div>
    <div class="workspace-dashboard__item">
      <span class="workspace-dashboard__value" data-testid="workspace-dashboard-word-count">${metrics.uniqueWordCount}</span>
      <span class="workspace-dashboard__label">Уникальных слов</span>
    </div>
    <div class="workspace-dashboard__item">
      <span class="workspace-dashboard__value" data-testid="workspace-dashboard-audit-count">${metrics.auditPhraseCount}</span>
      <span class="workspace-dashboard__label">Фраз аудита</span>
    </div>
  `;
}

export function refreshWorkspaceDashboard(
  container: HTMLElement,
  data: WorkspaceProjectData,
): void {
  renderWorkspaceDashboard(container, computeWorkspaceDashboardMetrics(data));
}
