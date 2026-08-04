import type { ClusterMetaProgress } from "../../shared/cluster-meta/types";
import {
  AuditApiError,
  loadClusterMetaReport,
  runClusterMetaAudit,
  saveClusterMetaReport,
} from "../api/cluster-meta-client";
import {
  CLUSTER_META_REPORT_SELECTORS,
  PROGRESS_STEPS,
  formatProgressStatus,
  renderProgressSteps,
  renderReport,
  resolveSubtitle,
  stepIndexFromMessage,
} from "./cluster-meta-report-render";
import { injectAppStyles } from "./styles";
import { renderPageShell } from "./page-shell";

export { CLUSTER_META_REPORT_SELECTORS } from "./cluster-meta-report-render";

function getParamsFromQuery(): { sheetUrl: string | null; siteUrl: string | null } {
  const params = new URLSearchParams(window.location.search);
  return {
    sheetUrl: params.get("sheet")?.trim() || null,
    siteUrl: params.get("site")?.trim() || null,
  };
}

export function initClusterMetaReportPage(container: HTMLElement): void {
  injectAppStyles();

  const { sheetUrl, siteUrl } = getParamsFromQuery();
  const cached = loadClusterMetaReport();

  const mainHtml = `
      <main class="cluster-meta-report card" data-testid="cluster-meta-report-page">
        <div data-testid="cluster-meta-report-progress" class="cluster-meta-report__progress" hidden aria-live="polite">
          <p data-testid="cluster-meta-report-progress-status" class="cluster-meta-report__progress-status"></p>
          <ol class="cluster-meta-report__steps">${renderProgressSteps(0)}</ol>
        </div>

        <div data-testid="cluster-meta-report-error" class="cluster-meta-report__state cluster-meta-report__state--error" hidden role="alert">
          <p class="cluster-meta-report__state-text"></p>
          <a class="btn btn--primary" href="/cluster-meta" data-testid="cluster-meta-report-error-home-btn">К форме Meta по кластерам</a>
        </div>

        <div data-testid="cluster-meta-report-empty" class="cluster-meta-report__state" hidden>
          <p class="cluster-meta-report__state-text">Отчёт не найден. Запустите проверку на странице Meta по кластерам.</p>
          <a class="btn btn--primary" href="/cluster-meta" data-testid="cluster-meta-report-empty-home-btn">К форме Meta по кластерам</a>
        </div>

        <div data-testid="cluster-meta-report-summary" class="cluster-meta-report__summary" hidden></div>
        <div data-testid="cluster-meta-report-suggestions" hidden></div>
        <div data-testid="cluster-meta-report-clusters" class="cluster-meta-report__clusters" hidden></div>
      </main>
  `;

  container.innerHTML = renderPageShell({
    activeNav: "cluster-meta",
    pageTitle: "Аудит meta по кластерам",
    pageSubtitle: resolveSubtitle(siteUrl),
    subtitleTestId: "cluster-meta-report-subtitle",
    mainHtml,
    testId: "cluster-meta-report-page-root",
  });

  const progressEl = container.querySelector<HTMLElement>(
    CLUSTER_META_REPORT_SELECTORS.progress,
  );
  const progressStatusEl = container.querySelector<HTMLElement>(
    CLUSTER_META_REPORT_SELECTORS.progressStatus,
  );
  const errorEl = container.querySelector<HTMLElement>(
    CLUSTER_META_REPORT_SELECTORS.error,
  );
  const emptyEl = container.querySelector<HTMLElement>(
    CLUSTER_META_REPORT_SELECTORS.empty,
  );

  let progressTimer: number | null = null;
  let progressStep = 0;

  const setProgressStep = (index: number, message: string): void => {
    progressStep = Math.max(progressStep, Math.min(index, PROGRESS_STEPS.length - 1));
    if (progressStatusEl) {
      progressStatusEl.textContent = message;
    }
    const stepsRoot = progressEl?.querySelector(".cluster-meta-report__steps");
    if (stepsRoot) {
      stepsRoot.innerHTML = renderProgressSteps(progressStep);
    }
  };

  const showProgress = (progress: ClusterMetaProgress, visible: boolean): void => {
    if (!progressEl) {
      return;
    }
    progressEl.hidden = !visible;
    if (!visible) {
      if (progressTimer !== null) {
        window.clearInterval(progressTimer);
        progressTimer = null;
      }
      return;
    }
    const message = formatProgressStatus(progress);
    setProgressStep(stepIndexFromMessage(progress.message), message);
  };

  const startProgressTimer = (): void => {
    if (progressTimer !== null) {
      return;
    }
    progressTimer = window.setInterval(() => {
      if (progressStep >= PROGRESS_STEPS.length - 2) {
        return;
      }
      const next = progressStep + 1;
      setProgressStep(next, `${PROGRESS_STEPS[next]}…`);
    }, 12_000);
  };

  const showError = (message: string): void => {
    if (!errorEl) {
      return;
    }
    const textEl = errorEl.querySelector(".cluster-meta-report__state-text");
    if (textEl) {
      textEl.textContent = message;
    }
    errorEl.hidden = false;
  };

  const showEmpty = (): void => {
    if (emptyEl) {
      emptyEl.hidden = false;
    }
  };

  if (sheetUrl) {
    if (emptyEl) {
      emptyEl.hidden = true;
    }
    showProgress({ message: "Загрузка таблицы…" }, true);
    startProgressTimer();

    void runClusterMetaAudit(sheetUrl, siteUrl ?? undefined, (progress) => {
      showProgress(progress, true);
    })
      .then((result) => {
        setProgressStep(3, "Формирование отчёта…");
        showProgress({ message: "Формирование отчёта…" }, false);
        saveClusterMetaReport(result);
        renderReport(container, result);
      })
      .catch((error: unknown) => {
        showProgress({ message: "" }, false);
        const message =
          error instanceof AuditApiError
            ? error.message
            : "Не удалось выполнить аудит по кластерам";
        showError(message);
      });
    return;
  }

  if (cached) {
    renderReport(container, cached);
    return;
  }

  showEmpty();
}
