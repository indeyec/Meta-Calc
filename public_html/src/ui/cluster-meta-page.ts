import { buildClusterMetaReportPath } from "../api/cluster-meta-client";
import type { WorkspaceProjectData } from "../../shared/workspace/types";
import {
  createDebouncedProjectAutosave,
  ensureDefaultProject,
  findOrSelectProjectBySiteUrl,
  getProject,
  updateProject,
} from "./workspace-store";
import { getSiteUrlFromQuery } from "./site-url-query";
import { renderClusterMetaSheetGuide } from "./cluster-meta-sheet-guide";
import { injectAppStyles } from "./styles";
import { renderPageShell } from "./page-shell";

export const CLUSTER_META_PAGE_SELECTORS = {
  root: '[data-testid="cluster-meta-page"]',
  siteUrl: '[data-testid="cluster-meta-site-url"]',
  sheetUrl: '[data-testid="cluster-meta-sheet-url"]',
  submitBtn: '[data-testid="cluster-meta-submit-btn"]',
} as const;

export function initClusterMetaPage(container: HTMLElement): void {
  injectAppStyles();

  const mainHtml = `
      <main class="cluster-meta-page card" data-testid="cluster-meta-page">
        <div class="panel__head">
          <h2 class="panel__title">Meta по кластерам</h2>
          <p class="panel__hint">Проверка meta-тегов страниц по кластерам из Google Таблицы.</p>
        </div>

        ${renderClusterMetaSheetGuide()}

        <label class="field-label">
          <span class="field-label__text">URL сайта</span>
          <input
            data-testid="cluster-meta-site-url"
            class="field"
            type="url"
            inputmode="url"
            autocomplete="url"
            placeholder="https://example.com"
          />
        </label>

        <label class="field-label">
          <span class="field-label__text">Ссылка на Google Таблицу</span>
          <input
            data-testid="cluster-meta-sheet-url"
            class="field"
            type="url"
            inputmode="url"
            autocomplete="off"
            placeholder="https://docs.google.com/spreadsheets/d/..."
          />
        </label>

        <div class="audit-action">
          <button type="button" class="btn btn--primary" data-testid="cluster-meta-submit-btn">
            Проверить мета данные с ключевыми запросами
          </button>
          <p class="audit-action__hint" data-testid="cluster-meta-hint">
            Сопоставление ключевых запросов кластеров с title, description и H1 страниц.
          </p>
        </div>
      </main>
  `;

  container.innerHTML = renderPageShell({
    activeNav: "cluster-meta",
    pageTitle: "Meta по кластерам",
    pageSubtitle: "Аудит meta-тегов по кластерам из Google Таблицы",
    mainHtml,
    testId: "cluster-meta-page-root",
  });

  const siteUrlInput = container.querySelector<HTMLInputElement>(
    CLUSTER_META_PAGE_SELECTORS.siteUrl,
  );
  const sheetUrlInput = container.querySelector<HTMLInputElement>(
    CLUSTER_META_PAGE_SELECTORS.sheetUrl,
  );
  const submitBtn = container.querySelector<HTMLButtonElement>(
    CLUSTER_META_PAGE_SELECTORS.submitBtn,
  );

  if (!siteUrlInput || !sheetUrlInput || !submitBtn) {
    throw new Error("Cluster meta page is missing required elements");
  }

  const querySiteUrl = getSiteUrlFromQuery();
  const initialProject = querySiteUrl
    ? findOrSelectProjectBySiteUrl(querySiteUrl)
    : ensureDefaultProject();
  const currentProjectId = initialProject.id;
  let loadingProject = false;
  const autosaveProject = createDebouncedProjectAutosave();

  const mergeWithStoredProject = (): WorkspaceProjectData => {
    const existing = getProject(currentProjectId);
    return {
      siteUrl: siteUrlInput.value,
      calculatorPhraseText: existing?.calculatorPhraseText ?? "",
      auditPhraseText: existing?.auditPhraseText ?? "",
      metaTitle: existing?.metaTitle ?? "",
      metaDescription: existing?.metaDescription ?? "",
      metaKeywords: existing?.metaKeywords ?? "",
    };
  };

  const updateSubmitButton = (): void => {
    submitBtn.disabled = sheetUrlInput.value.trim() === "";
  };

  const persistProject = (): void => {
    if (loadingProject) {
      return;
    }
    autosaveProject(currentProjectId, mergeWithStoredProject());
  };

  const onInput = (): void => {
    persistProject();
    updateSubmitButton();
  };

  const onSubmit = (): void => {
    const sheetUrl = sheetUrlInput.value.trim();
    if (sheetUrl === "") {
      return;
    }
    updateProject(currentProjectId, mergeWithStoredProject());
    window.location.assign(
      buildClusterMetaReportPath(sheetUrl, siteUrlInput.value),
    );
  };

  loadingProject = true;
  siteUrlInput.value = initialProject.siteUrl;
  loadingProject = false;
  updateSubmitButton();

  siteUrlInput.addEventListener("input", onInput);
  sheetUrlInput.addEventListener("input", onInput);
  submitBtn.addEventListener("click", onSubmit);

  window.addEventListener("beforeunload", () => {
    autosaveProject.cancel();
    updateProject(currentProjectId, mergeWithStoredProject());
  });
}
