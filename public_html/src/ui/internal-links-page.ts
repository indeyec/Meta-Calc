import type { InternalLinksAuditResult } from "../../shared/internal-links/types";
import {
  AuditApiError,
  downloadInternalLinksReport,
  formatInternalLinksProgressMessage,
  runInternalLinksAudit,
} from "../api/internal-links-client";
import { renderClusterMetaSheetGuide } from "./cluster-meta-sheet-guide";
import { injectAppStyles } from "./styles";
import { renderPageShell } from "./page-shell";
import {
  INTERNAL_LINKS_SELECTORS,
  renderInternalLinksPageRankTable,
  renderInternalLinksRecommendationsTable,
  renderInternalLinksPageShell,
  renderInternalLinksSummary,
  resetInternalLinksResults,
  setInternalLinksError,
  setInternalLinksProgress,
  showInternalLinksResults,
} from "./internal-links-render";
import { applySiteUrlFromQuery, getSiteUrlFromQuery } from "./site-url-query";
import { findOrSelectProjectBySiteUrl } from "./workspace-store";

export function initInternalLinksPage(container: HTMLElement): void {
  injectAppStyles();

  const mainHtml = renderInternalLinksPageShell(renderClusterMetaSheetGuide());

  container.innerHTML = renderPageShell({
    activeNav: "internal-links",
    pageTitle: "PageRank и перелинковка",
    pageSubtitle: "Расчёт PageRank и рекомендации внутренних ссылок",
    mainHtml,
    testId: "internal-links-page-root",
  });

  const querySiteUrl = getSiteUrlFromQuery();
  if (querySiteUrl) {
    findOrSelectProjectBySiteUrl(querySiteUrl);
    applySiteUrlFromQuery(container, INTERNAL_LINKS_SELECTORS.siteUrl);
  }

  let auditResult: InternalLinksAuditResult | null = null;
  let auditInProgress = false;

  const siteUrlInput = container.querySelector<HTMLInputElement>(
    INTERNAL_LINKS_SELECTORS.siteUrl,
  );
  const sheetUrlInput = container.querySelector<HTMLInputElement>(
    INTERNAL_LINKS_SELECTORS.sheetUrl,
  );
  const submitBtn = container.querySelector<HTMLButtonElement>(
    INTERNAL_LINKS_SELECTORS.submitBtn,
  );
  const downloadPdfBtn = container.querySelector<HTMLButtonElement>(
    INTERNAL_LINKS_SELECTORS.downloadPdfBtn,
  );

  const setSubmitDisabled = (disabled: boolean): void => {
    if (submitBtn) {
      submitBtn.disabled = disabled;
    }
  };

  submitBtn?.addEventListener("click", () => {
    if (auditInProgress) {
      return;
    }

    const sheetUrl = sheetUrlInput?.value.trim() ?? "";
    const siteUrl = siteUrlInput?.value.trim() ?? "";

    if (!sheetUrl) {
      setInternalLinksError(container, "Укажите ссылку на Google Таблицу");
      return;
    }

    if (!siteUrl) {
      setInternalLinksError(container, "Укажите URL сайта");
      return;
    }

    auditInProgress = true;
    setSubmitDisabled(true);
    resetInternalLinksResults(container);
    auditResult = null;

    void runInternalLinksAudit(sheetUrl, siteUrl, (progress) => {
      setInternalLinksProgress(
        container,
        formatInternalLinksProgressMessage(progress),
      );
    })
      .then((result) => {
        auditResult = result;
        showInternalLinksResults(container);
        renderInternalLinksSummary(
          container,
          result.summary,
          result.summary.pageCount,
        );
        renderInternalLinksPageRankTable(container, result.pageRanks);
        renderInternalLinksRecommendationsTable(
          container,
          result.recommendations,
        );
        setInternalLinksProgress(container, "Готово");
      })
      .catch((error: unknown) => {
        const message =
          error instanceof AuditApiError
            ? error.message
            : "Не удалось выполнить аудит";
        setInternalLinksError(container, message);
      })
      .finally(() => {
        auditInProgress = false;
        setSubmitDisabled(false);
      });
  });

  downloadPdfBtn?.addEventListener("click", () => {
    if (!auditResult) {
      return;
    }

    void downloadInternalLinksReport(auditResult).catch((error: unknown) => {
      const message =
        error instanceof AuditApiError
          ? error.message
          : "Не удалось скачать PDF";
      setInternalLinksError(container, message);
    });
  });
}
