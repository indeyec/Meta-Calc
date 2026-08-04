import { fetchReportProjects, ReportApiError } from "../api/report-client";
import type { ReportProject } from "../../shared/report/types";
import { injectAppStyles } from "./styles";
import { renderPageShell } from "./page-shell";
import { findOrSelectProjectBySiteUrl } from "./workspace-store";
import {
  REPORT_PAGE_SELECTORS,
  renderReportPageShell,
  renderReportProjectsTable,
} from "./report-page-render";
import type { ReportToolId } from "./report-tool-links";

export { REPORT_PAGE_SELECTORS } from "./report-page-render";

function setStatus(container: HTMLElement, message: string, isError = false): void {
  const status = container.querySelector<HTMLElement>(REPORT_PAGE_SELECTORS.status);
  if (!status) {
    return;
  }

  status.textContent = message;
  status.classList.toggle("report-page__status--error", isError);
}

function setCount(container: HTMLElement, count: number): void {
  const countEl = container.querySelector<HTMLElement>(REPORT_PAGE_SELECTORS.count);
  if (!countEl) {
    return;
  }

  if (count <= 0) {
    countEl.hidden = true;
    countEl.textContent = "";
    return;
  }

  countEl.hidden = false;
  countEl.textContent = `Проектов: ${count}`;
}

function renderProjects(container: HTMLElement, projects: ReportProject[]): void {
  const content = container.querySelector<HTMLElement>('[data-testid="report-content"]');
  if (!content) {
    return;
  }

  content.innerHTML = renderReportProjectsTable(projects);
  setCount(container, projects.length);
}

function handleToolLinkClick(event: Event): void {
  const target = event.target;
  if (!(target instanceof HTMLElement)) {
    return;
  }

  const link = target.closest<HTMLAnchorElement>(".report-tool-link");
  if (!link) {
    return;
  }

  const siteUrl = link.dataset.siteUrl?.trim();
  if (!siteUrl) {
    return;
  }

  event.preventDefault();
  findOrSelectProjectBySiteUrl(siteUrl);

  const toolId = link.dataset.toolId as ReportToolId | undefined;
  if (toolId === "wordstat-minusovka") {
    window.location.assign("/wordstat-minusovka");
    return;
  }

  window.location.assign(link.href);
}

export function initReportPage(container: HTMLElement): void {
  injectAppStyles();

  container.innerHTML = renderPageShell({
    activeNav: "report",
    pageTitle: "Report",
    pageSubtitle: "Проекты Авроры и быстрые ссылки на инструменты",
    mainHtml: renderReportPageShell(),
    testId: "report-page-root",
  });

  const pageRoot = container.querySelector<HTMLElement>(REPORT_PAGE_SELECTORS.root);
  const refreshBtn = container.querySelector<HTMLButtonElement>(
    REPORT_PAGE_SELECTORS.refreshBtn,
  );

  if (!pageRoot || !refreshBtn) {
    throw new Error("Report page shell is missing required elements");
  }

  let loading = false;

  const loadProjects = async (): Promise<void> => {
    if (loading) {
      return;
    }

    loading = true;
    refreshBtn.disabled = true;
    setStatus(container, "Загрузка проектов…");

    try {
      const response = await fetchReportProjects();
      renderProjects(container, response.projects);
      setStatus(
        container,
        `Источник: ${response.sourceUrl} · обновлено ${new Date(response.fetchedAt).toLocaleString("ru-RU")}`,
      );
    } catch (error) {
      const message =
        error instanceof ReportApiError
          ? error.message
          : "Не удалось загрузить проекты";
      setStatus(container, message, true);
    } finally {
      loading = false;
      refreshBtn.disabled = false;
    }
  };

  refreshBtn.addEventListener("click", () => {
    void loadProjects();
  });

  pageRoot.addEventListener("click", handleToolLinkClick);

  void loadProjects();
}
