import {
  AuditApiError,
  downloadContentBriefReport,
  downloadContentBriefXlsx,
} from "../api/seo-pipeline-client";
import { loadPipelineClustersFromQueryClustering } from "./seo-pipeline-session";
import {
  renderBriefStep,
  renderGapStep,
  renderMetaStep,
  renderStep1Panel,
  SEO_PIPELINE_SELECTORS,
  type WizardStepIndex,
} from "./seo-pipeline-render";
import { canRunPipeline, type SeoPipelinePageRuntime } from "./seo-pipeline-page-runtime";

function bindExportDownloads(runtime: SeoPipelinePageRuntime, stepPanelEl: HTMLElement): void {
  const exportXlsxBtn = stepPanelEl.querySelector<HTMLButtonElement>(
    SEO_PIPELINE_SELECTORS.exportXlsxBtn,
  );
  const exportPdfBtn = stepPanelEl.querySelector<HTMLButtonElement>(
    SEO_PIPELINE_SELECTORS.exportPdfBtn,
  );

  const downloadExport = (
    button: HTMLButtonElement | null,
    download: () => Promise<Blob>,
    filename: string,
  ): void => {
    button?.addEventListener("click", () => {
      if (!runtime.state.pipelineResult || !button) {
        return;
      }

      button.disabled = true;
      void download()
        .then((blob) => {
          const objectUrl = URL.createObjectURL(blob);
          const link = document.createElement("a");
          link.href = objectUrl;
          link.download = filename;
          link.click();
          URL.revokeObjectURL(objectUrl);
        })
        .catch((error: unknown) => {
          const message =
            error instanceof AuditApiError
              ? error.message
              : "Не удалось скачать файл";
          runtime.setError(message);
        })
        .finally(() => {
          button.disabled = false;
        });
    });
  };

  downloadExport(
    exportXlsxBtn,
    () => downloadContentBriefXlsx(runtime.state.pipelineResult!),
    "content-brief.xlsx",
  );
  downloadExport(
    exportPdfBtn,
    () => downloadContentBriefReport(runtime.state.pipelineResult!),
    "content-brief-report.pdf",
  );
}

export function renderSeoPipelineStepPanel(runtime: SeoPipelinePageRuntime): void {
  const { state } = runtime;
  const stepPanelEl = runtime.elements.stepPanelEl;
  if (!stepPanelEl) {
    return;
  }

  if (state.currentStep === 0) {
    stepPanelEl.innerHTML = renderStep1Panel(state.clusters);
    const siteUrlInput = stepPanelEl.querySelector<HTMLInputElement>(
      SEO_PIPELINE_SELECTORS.siteUrl,
    );
    const importBtn = stepPanelEl.querySelector<HTMLButtonElement>(
      SEO_PIPELINE_SELECTORS.importClusteringBtn,
    );
    const runBtn = stepPanelEl.querySelector<HTMLButtonElement>(
      SEO_PIPELINE_SELECTORS.runBtn,
    );

    if (siteUrlInput) {
      siteUrlInput.value = state.siteUrl;
      siteUrlInput.addEventListener("input", () => {
        state.siteUrl = siteUrlInput.value;
        if (runBtn) {
          runBtn.disabled = !canRunPipeline(state);
        }
      });
    }

    importBtn?.addEventListener("click", () => {
      const loaded = loadPipelineClustersFromQueryClustering();
      if (!loaded) {
        runtime.setError("Сессия кластеризации пуста. Сначала выполните кластеризацию.");
        return;
      }
      state.clusters = loaded.clusters;
      state.siteUrl = loaded.siteUrl;
      runtime.setError(null);
      runtime.renderStepPanel();
      runtime.updateWizardSteps();
    });

    if (runBtn) {
      runBtn.disabled = !canRunPipeline(state);
      runBtn.addEventListener("click", () => {
        void runtime.onRunPipeline();
      });
    }
    return;
  }

  if (!state.pipelineResult) {
    stepPanelEl.innerHTML =
      '<p class="seo-pipeline__empty">Запустите pipeline на шаге 1.</p>';
    return;
  }

  if (state.currentStep === 1) {
    stepPanelEl.innerHTML = `
      <section class="seo-pipeline__step card" data-testid="seo-pipeline-meta-results">
        <header class="seo-pipeline__step-head"><h2>Шаг 2. Meta-аудит</h2></header>
        ${renderMetaStep(state.pipelineResult.clusterMeta)}
      </section>
    `;
    return;
  }

  if (state.currentStep === 2) {
    stepPanelEl.innerHTML = `
      <section class="seo-pipeline__step card" data-testid="seo-pipeline-gap-results">
        <header class="seo-pipeline__step-head"><h2>Шаг 3. Gap-аудит</h2></header>
        ${renderGapStep(state.pipelineResult.clusterGaps)}
      </section>
    `;
    return;
  }

  stepPanelEl.innerHTML = `
    <section class="seo-pipeline__step card" data-testid="seo-pipeline-brief-results">
      <header class="seo-pipeline__step-head"><h2>Шаг 4. Контент-бриф</h2></header>
      ${renderBriefStep(state.pipelineResult)}
    </section>
  `;

  bindExportDownloads(runtime, stepPanelEl);
}

export function wireSeoPipelineEvents(runtime: SeoPipelinePageRuntime): void {
  const { state, elements } = runtime;
  const { stepsEl, backBtn, prevStepBtn, nextStepBtn } = elements;

  backBtn?.addEventListener("click", () => {
    window.location.assign("/");
  });

  prevStepBtn?.addEventListener("click", () => {
    if (state.currentStep > 0) {
      state.currentStep = (state.currentStep - 1) as WizardStepIndex;
      runtime.updateWizardSteps();
      runtime.renderStepPanel();
      runtime.updateNav();
    }
  });

  nextStepBtn?.addEventListener("click", () => {
    if (state.currentStep < 3) {
      state.currentStep = (state.currentStep + 1) as WizardStepIndex;
      runtime.updateWizardSteps();
      runtime.renderStepPanel();
      runtime.updateNav();
      return;
    }
    state.currentStep = 3;
    runtime.updateWizardSteps();
    runtime.updateNav();
  });

  stepsEl?.addEventListener("click", (event) => {
    const target = (event.target as HTMLElement).closest<HTMLElement>("[data-step]");
    if (!target || state.completedThrough === 0) {
      return;
    }
    const index = Number(target.dataset.step);
    if (!Number.isInteger(index) || index < 0 || index > 3) {
      return;
    }
    if (index === 0 || index <= state.completedThrough) {
      state.currentStep = index as WizardStepIndex;
      runtime.updateWizardSteps();
      runtime.renderStepPanel();
      runtime.updateNav();
    }
  });
}
