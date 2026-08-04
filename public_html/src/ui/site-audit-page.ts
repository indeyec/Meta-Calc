import { parsePhrasesWithFrequency } from "../core/parse";
import {
  AuditApiError,
  downloadGapAuditReport,
  downloadSiteQualityReport,
  runGapAudit,
  runPageAudit,
  runSiteQualityAudit,
  type GapAuditResult,
  type SiteQualityAuditResult,
} from "../api/audit-client";
import type { WorkspaceProjectData } from "../../shared/workspace/types";
import { renderAuditPhrasePreview } from "./audit-input";
import {
  PAGE_AUDIT_SELECTORS,
  renderPageAuditResults,
  resetPageAuditResults,
  setPageAuditError,
  setPageAuditProgress,
} from "./page-audit";
import {
  GAP_AUDIT_SELECTORS,
  renderGapAuditResults,
  renderGapAuditSummary,
  resetGapAuditResults,
  setGapAuditError,
  setGapAuditProgress,
  showGapAuditDownloadButton,
} from "./gap-audit";
import {
  SITE_QUALITY_SELECTORS,
  renderSiteQualitySummary,
  renderSiteQualityTable,
  resetSiteQualityResults,
  setSiteQualityError,
  setSiteQualityProgress,
  showSiteQualityDownloadButton,
} from "./site-quality-audit";
import {
  createDebouncedProjectAutosave,
  ensureDefaultProject,
  findOrSelectProjectBySiteUrl,
  getProject,
  updateProject,
} from "./workspace-store";
import { getSiteUrlFromQuery } from "./site-url-query";
import { injectAppStyles } from "./styles";
import { renderSiteAuditPageShell, SITE_AUDIT_SELECTORS } from "./site-audit-render";

type SiteAuditViewMode = "form" | "page-audit" | "gap-audit" | "site-quality-audit";

function applySiteAuditViewMode(
  container: HTMLElement,
  mode: SiteAuditViewMode,
): void {
  const form = container.querySelector<HTMLElement>('[data-testid="site-audit-form"]');
  const pageAuditView = container.querySelector<HTMLElement>(
    SITE_AUDIT_SELECTORS.pageAuditView,
  );
  const gapAuditView = container.querySelector<HTMLElement>(
    SITE_AUDIT_SELECTORS.gapAuditView,
  );
  const siteQualityView = container.querySelector<HTMLElement>(
    SITE_AUDIT_SELECTORS.siteQualityView,
  );

  if (form) {
    form.hidden = mode !== "form";
  }
  if (pageAuditView) {
    pageAuditView.hidden = mode !== "page-audit";
  }
  if (gapAuditView) {
    gapAuditView.hidden = mode !== "gap-audit";
  }
  if (siteQualityView) {
    siteQualityView.hidden = mode !== "site-quality-audit";
  }
}

export function initSiteAuditPage(container: HTMLElement): void {
  injectAppStyles();
  container.innerHTML = renderSiteAuditPageShell();

  let mode: SiteAuditViewMode = "form";
  let gapAuditResult: GapAuditResult | null = null;
  let siteQualityResult: SiteQualityAuditResult | null = null;
  let pageAuditInProgress = false;
  let gapAuditInProgress = false;
  let siteQualityInProgress = false;
  let loadingProject = false;

  const siteUrlInput = container.querySelector<HTMLInputElement>(
    SITE_AUDIT_SELECTORS.siteUrl,
  );
  const pageUrlInput = container.querySelector<HTMLInputElement>(
    SITE_AUDIT_SELECTORS.pageUrl,
  );
  const auditPhraseInput = container.querySelector<HTMLTextAreaElement>(
    SITE_AUDIT_SELECTORS.auditPhraseInput,
  );
  const gapAuditBtn = container.querySelector<HTMLButtonElement>(
    SITE_AUDIT_SELECTORS.gapAuditBtn,
  );
  const siteQualityAuditBtn = container.querySelector<HTMLButtonElement>(
    SITE_AUDIT_SELECTORS.siteQualityAuditBtn,
  );
  const pageAuditBtn = container.querySelector<HTMLButtonElement>(
    SITE_AUDIT_SELECTORS.pageAuditBtn,
  );
  const pageAuditBackBtn = container.querySelector<HTMLButtonElement>(
    PAGE_AUDIT_SELECTORS.backToInputBtn,
  );
  const gapAuditBackBtn = container.querySelector<HTMLButtonElement>(
    GAP_AUDIT_SELECTORS.backToInputBtn,
  );
  const siteQualityBackBtn = container.querySelector<HTMLButtonElement>(
    SITE_QUALITY_SELECTORS.backToInputBtn,
  );
  const downloadGapPdfBtn = container.querySelector<HTMLButtonElement>(
    GAP_AUDIT_SELECTORS.downloadGapPdfBtn,
  );
  const downloadSiteQualityPdfBtn = container.querySelector<HTMLButtonElement>(
    SITE_QUALITY_SELECTORS.downloadSiteQualityPdfBtn,
  );

  if (
    !siteUrlInput ||
    !pageUrlInput ||
    !auditPhraseInput ||
    !gapAuditBtn ||
    !siteQualityAuditBtn ||
    !pageAuditBtn
  ) {
    throw new Error("Site audit page is missing required elements");
  }

  const querySiteUrl = getSiteUrlFromQuery();
  const initialProject = querySiteUrl
    ? findOrSelectProjectBySiteUrl(querySiteUrl)
    : ensureDefaultProject();
  const currentProjectId = initialProject.id;
  const autosaveProject = createDebouncedProjectAutosave();

  const mergeWithStoredProject = (): WorkspaceProjectData => {
    const existing = getProject(currentProjectId);
    return {
      siteUrl: siteUrlInput.value,
      calculatorPhraseText: existing?.calculatorPhraseText ?? "",
      auditPhraseText: auditPhraseInput.value,
      metaTitle: existing?.metaTitle ?? "",
      metaDescription: existing?.metaDescription ?? "",
      metaKeywords: existing?.metaKeywords ?? "",
    };
  };

  const getAuditPhrases = () => parsePhrasesWithFrequency(auditPhraseInput.value);

  const refreshAuditPhrasePreview = (): void => {
    renderAuditPhrasePreview(container, getAuditPhrases());
  };

  const updateActionButtons = (): void => {
    const hasAuditPhrases = getAuditPhrases().length > 0;
    const hasSiteUrl = siteUrlInput.value.trim().length > 0;
    const hasPageUrl = pageUrlInput.value.trim().length > 0;
    const busy = pageAuditInProgress || gapAuditInProgress || siteQualityInProgress;

    gapAuditBtn.disabled = !hasAuditPhrases || !hasSiteUrl || busy;
    siteQualityAuditBtn.disabled = !hasAuditPhrases || !hasSiteUrl || busy;
    pageAuditBtn.disabled = !hasAuditPhrases || !hasPageUrl || busy;
  };

  const persistProject = (): void => {
    if (loadingProject) {
      return;
    }
    autosaveProject(currentProjectId, mergeWithStoredProject());
  };

  const applyProjectToForm = (project: WorkspaceProjectData): void => {
    loadingProject = true;
    siteUrlInput.value = project.siteUrl;
    auditPhraseInput.value = project.auditPhraseText;
    loadingProject = false;
    refreshAuditPhrasePreview();
    updateActionButtons();
  };

  const onAuditInput = (): void => {
    refreshAuditPhrasePreview();
    persistProject();
    updateActionButtons();
  };

  const onBackToForm = (): void => {
    mode = "form";
    applySiteAuditViewMode(container, mode);
    updateActionButtons();
  };

  const onGapAudit = async (): Promise<void> => {
    const phrases = getAuditPhrases();
    const siteUrl = siteUrlInput.value.trim();
    if (phrases.length === 0 || siteUrl === "") {
      return;
    }

    gapAuditInProgress = true;
    gapAuditResult = null;
    mode = "gap-audit";
    applySiteAuditViewMode(container, mode);
    resetGapAuditResults(container);
    setGapAuditProgress(container, "Запуск gap-аудита…", true);
    updateActionButtons();

    try {
      const result = await runGapAudit(siteUrl, phrases, (message) => {
        setGapAuditProgress(container, message, true);
      });

      gapAuditResult = result;
      setGapAuditProgress(container, "", false);
      renderGapAuditSummary(container, result.summary);
      renderGapAuditResults(container, result);
      showGapAuditDownloadButton(container, true);
    } catch (error: unknown) {
      const message =
        error instanceof AuditApiError
          ? error.message
          : "Не удалось выполнить gap-аудит";
      setGapAuditProgress(container, "", false);
      setGapAuditError(container, message);
      showGapAuditDownloadButton(container, false);
    } finally {
      gapAuditInProgress = false;
      updateActionButtons();
    }
  };

  const onDownloadGapPdf = async (): Promise<void> => {
    if (!gapAuditResult) {
      return;
    }

    downloadGapPdfBtn?.setAttribute("disabled", "true");

    try {
      const blob = await downloadGapAuditReport(gapAuditResult);
      const objectUrl = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = objectUrl;
      link.download = "gap-audit-report.pdf";
      link.click();
      URL.revokeObjectURL(objectUrl);
    } catch (error: unknown) {
      const message =
        error instanceof AuditApiError
          ? error.message
          : "Не удалось скачать PDF";
      setGapAuditError(container, message);
    } finally {
      if (gapAuditResult) {
        downloadGapPdfBtn?.removeAttribute("disabled");
      }
    }
  };

  const onSiteQualityAudit = async (): Promise<void> => {
    const phrases = getAuditPhrases();
    const siteUrl = siteUrlInput.value.trim();
    if (phrases.length === 0 || siteUrl === "") {
      return;
    }

    siteQualityInProgress = true;
    siteQualityResult = null;
    mode = "site-quality-audit";
    applySiteAuditViewMode(container, mode);
    resetSiteQualityResults(container);
    setSiteQualityProgress(container, "Запуск аудита качества…", true);
    updateActionButtons();

    try {
      const result = await runSiteQualityAudit(siteUrl, phrases, (message) => {
        setSiteQualityProgress(container, message, true);
      });

      siteQualityResult = result;
      setSiteQualityProgress(container, "", false);
      renderSiteQualitySummary(container, result.summary);
      renderSiteQualityTable(container, result.pages);
      showSiteQualityDownloadButton(container, true);
    } catch (error: unknown) {
      const message =
        error instanceof AuditApiError
          ? error.message
          : "Не удалось выполнить аудит качества";
      setSiteQualityProgress(container, "", false);
      setSiteQualityError(container, message);
      showSiteQualityDownloadButton(container, false);
    } finally {
      siteQualityInProgress = false;
      updateActionButtons();
    }
  };

  const onDownloadSiteQualityPdf = async (): Promise<void> => {
    if (!siteQualityResult) {
      return;
    }

    downloadSiteQualityPdfBtn?.setAttribute("disabled", "true");

    try {
      const blob = await downloadSiteQualityReport(siteQualityResult);
      const objectUrl = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = objectUrl;
      link.download = "site-quality-report.pdf";
      link.click();
      URL.revokeObjectURL(objectUrl);
    } catch (error: unknown) {
      const message =
        error instanceof AuditApiError
          ? error.message
          : "Не удалось скачать PDF";
      setSiteQualityError(container, message);
    } finally {
      if (siteQualityResult) {
        downloadSiteQualityPdfBtn?.removeAttribute("disabled");
      }
    }
  };

  const onPageAudit = async (): Promise<void> => {
    const phrases = getAuditPhrases();
    const pageUrl = pageUrlInput.value.trim();
    if (phrases.length === 0 || pageUrl === "") {
      return;
    }

    pageAuditInProgress = true;
    mode = "page-audit";
    applySiteAuditViewMode(container, mode);
    resetPageAuditResults(container);
    setPageAuditProgress(container, "Запуск аудита страницы…", true);
    updateActionButtons();

    try {
      const result = await runPageAudit(pageUrl, phrases, (message) => {
        setPageAuditProgress(container, message, true);
      });

      setPageAuditProgress(container, "", false);
      renderPageAuditResults(container, result);
    } catch (error: unknown) {
      const message =
        error instanceof AuditApiError
          ? error.message
          : "Не удалось выполнить аудит страницы";
      setPageAuditProgress(container, "", false);
      setPageAuditError(container, message);
    } finally {
      pageAuditInProgress = false;
      updateActionButtons();
    }
  };

  auditPhraseInput.addEventListener("input", onAuditInput);
  siteUrlInput.addEventListener("input", onAuditInput);
  pageUrlInput.addEventListener("input", onAuditInput);
  gapAuditBtn.addEventListener("click", () => {
    void onGapAudit();
  });
  siteQualityAuditBtn.addEventListener("click", () => {
    void onSiteQualityAudit();
  });
  pageAuditBtn.addEventListener("click", () => {
    void onPageAudit();
  });
  pageAuditBackBtn?.addEventListener("click", onBackToForm);
  gapAuditBackBtn?.addEventListener("click", onBackToForm);
  siteQualityBackBtn?.addEventListener("click", onBackToForm);
  downloadGapPdfBtn?.addEventListener("click", () => {
    void onDownloadGapPdf();
  });
  downloadSiteQualityPdfBtn?.addEventListener("click", () => {
    void onDownloadSiteQualityPdf();
  });

  window.addEventListener("beforeunload", () => {
    autosaveProject.cancel();
    updateProject(currentProjectId, mergeWithStoredProject());
  });

  applyProjectToForm(initialProject);
}
