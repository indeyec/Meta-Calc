import type { ReportProject } from "../../shared/report/types";
import { REPORT_TOOL_LINKS } from "./report-tool-links";
import { buildToolHref } from "./site-url-query";

export const REPORT_PAGE_SELECTORS = {
  root: '[data-testid="report-page"]',
  refreshBtn: '[data-testid="report-refresh-btn"]',
  status: '[data-testid="report-status"]',
  list: '[data-testid="report-list"]',
  count: '[data-testid="report-count"]',
} as const;

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function renderToolButtons(siteUrl: string): string {
  return REPORT_TOOL_LINKS.map((tool) => {
    const href = buildToolHref(tool.href, siteUrl, tool.withSiteUrl);
    return `<a class="btn btn--secondary btn--sm report-tool-link" href="${escapeHtml(href)}" data-tool-id="${tool.id}" data-site-url="${escapeHtml(siteUrl)}">${escapeHtml(tool.label)}</a>`;
  }).join("");
}

export function renderReportProjectRow(project: ReportProject): string {
  const safeUrl = escapeHtml(project.siteUrl);
  const safeLabel = escapeHtml(project.label);

  return `
    <tr class="report-row" data-testid="report-row">
      <td class="report-row__site">
        <a href="${safeUrl}" target="_blank" rel="noopener noreferrer">${safeLabel}</a>
      </td>
      <td class="report-row__tools">
        <div class="report-tools">${renderToolButtons(project.siteUrl)}</div>
      </td>
    </tr>
  `;
}

export function renderReportProjectsTable(projects: ReportProject[]): string {
  if (projects.length === 0) {
    return `<p class="report-empty" data-testid="report-empty">Проекты не найдены.</p>`;
  }

  const rows = projects.map(renderReportProjectRow).join("");

  return `
    <div class="report-table-wrap">
      <table class="report-table">
        <thead>
          <tr>
            <th scope="col">Сайт</th>
            <th scope="col">Инструменты</th>
          </tr>
        </thead>
        <tbody data-testid="report-list">${rows}</tbody>
      </table>
    </div>
  `;
}

export function renderReportPageShell(): string {
  return `
    <main class="report-page card" data-testid="report-page">
      <div class="panel__head report-page__head">
        <div>
          <h2 class="panel__title">Report</h2>
          <p class="panel__hint">Проекты из report.avroraweb.beget.tech с быстрым переходом в SEO-инструменты.</p>
        </div>
        <button type="button" class="btn btn--secondary" data-testid="report-refresh-btn">Обновить</button>
      </div>

      <p class="report-page__status" data-testid="report-status">Загрузка проектов…</p>
      <p class="report-page__count" data-testid="report-count" hidden></p>
      <div class="report-page__content" data-testid="report-content"></div>
    </main>
  `;
}
