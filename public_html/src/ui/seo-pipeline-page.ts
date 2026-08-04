import {
  AuditApiError,
  loadSeoPipelineResult,
  runSeoPipeline,
  saveSeoPipelineResult,
} from "../api/seo-pipeline-client";
import { loadPipelineClustersFromQueryClustering } from "./seo-pipeline-session";
import {
  renderPageShell,
  renderWizardSteps,
  SEO_PIPELINE_SELECTORS,
  WIZARD_STEPS,
} from "./seo-pipeline-render";
import {
  renderSeoPipelineStepPanel,
  wireSeoPipelineEvents,
} from "./seo-pipeline-events";
import {
  canRunPipeline,
  stepIndexFromProgress,
  type SeoPipelinePageRuntime,
  type SeoPipelinePageState,
} from "./seo-pipeline-page-runtime";
import { injectAppStyles } from "./styles";

export { SEO_PIPELINE_SELECTORS } from "./seo-pipeline-render";

export function initSeoPipelinePage(container: HTMLElement): void {
  injectAppStyles();

  const cached = loadSeoPipelineResult();
  const imported = loadPipelineClustersFromQueryClustering();

  const state: SeoPipelinePageState = {
    siteUrl: imported?.siteUrl ?? cached?.siteUrl ?? "",
    clusters: imported?.clusters ?? [],
    currentStep: cached ? 3 : 0,
    completedThrough: cached ? 3 : 0,
    pipelineResult: cached,
    running: false,
  };

  container.innerHTML = renderPageShell();

  const stepsEl = container.querySelector<HTMLElement>(SEO_PIPELINE_SELECTORS.steps);
  const progressEl = container.querySelector<HTMLElement>(SEO_PIPELINE_SELECTORS.progress);
  const progressStatusEl = container.querySelector<HTMLElement>(
    SEO_PIPELINE_SELECTORS.progressStatus,
  );
  const errorEl = container.querySelector<HTMLElement>(SEO_PIPELINE_SELECTORS.error);
  const stepPanelEl = container.querySelector<HTMLElement>(SEO_PIPELINE_SELECTORS.stepPanel);
  const navEl = container.querySelector<HTMLElement>('[data-testid="seo-pipeline-nav"]');
  const backBtn = container.querySelector<HTMLButtonElement>(SEO_PIPELINE_SELECTORS.backBtn);
  const prevStepBtn = container.querySelector<HTMLButtonElement>(
    SEO_PIPELINE_SELECTORS.prevStepBtn,
  );
  const nextStepBtn = container.querySelector<HTMLButtonElement>(
    SEO_PIPELINE_SELECTORS.nextStepBtn,
  );

  const setError = (message: string | null): void => {
    if (!errorEl) {
      return;
    }
    const textEl = errorEl.querySelector(".cluster-meta-report__state-text");
    if (!message) {
      errorEl.hidden = true;
      if (textEl) {
        textEl.textContent = "";
      }
      return;
    }
    errorEl.hidden = false;
    if (textEl) {
      textEl.textContent = message;
    }
  };

  const updateWizardSteps = (): void => {
    if (stepsEl) {
      stepsEl.innerHTML = renderWizardSteps(state.currentStep, state.completedThrough);
    }
  };

  const updateNav = (): void => {
    if (!navEl || !prevStepBtn || !nextStepBtn) {
      return;
    }
    const showNav = state.completedThrough > 0 && !state.running;
    navEl.hidden = !showNav;
    prevStepBtn.disabled = state.currentStep <= 1;
    nextStepBtn.disabled = state.currentStep >= 3;
    nextStepBtn.textContent =
      state.currentStep === 3 ? "Готово" : "Далее";
  };

  const showProgress = (visible: boolean, message = ""): void => {
    if (!progressEl || !progressStatusEl) {
      return;
    }
    progressEl.hidden = !visible;
    progressStatusEl.textContent = message;
  };

  const onRunPipeline = async (): Promise<void> => {
    if (!canRunPipeline(state)) {
      return;
    }

    state.running = true;
    setError(null);
    showProgress(true, "Запуск pipeline…");
    updateNav();

    try {
      const result = await runSeoPipeline(
        {
          siteUrl: state.siteUrl.trim(),
          clusters: state.clusters,
        },
        (message) => {
          showProgress(true, message);
          const step = stepIndexFromProgress(message);
          if (step > 0) {
            state.completedThrough = Math.max(state.completedThrough, step);
            updateWizardSteps();
          }
        },
      );

      state.pipelineResult = result;
      state.completedThrough = 3;
      state.currentStep = 1;
      saveSeoPipelineResult(result);
      showProgress(false);
      updateWizardSteps();
      runtime.renderStepPanel();
      updateNav();
    } catch (error: unknown) {
      const message =
        error instanceof AuditApiError
          ? error.message
          : "Не удалось выполнить SEO pipeline";
      setError(message);
      showProgress(false);
    } finally {
      state.running = false;
      updateNav();
    }
  };

  const runtime: SeoPipelinePageRuntime = {
    state,
    elements: {
      stepsEl,
      progressEl,
      progressStatusEl,
      errorEl,
      stepPanelEl,
      navEl,
      backBtn,
      prevStepBtn,
      nextStepBtn,
    },
    setError,
    updateWizardSteps,
    updateNav,
    renderStepPanel: () => renderSeoPipelineStepPanel(runtime),
    showProgress,
    onRunPipeline,
  };

  wireSeoPipelineEvents(runtime);

  if (cached) {
    const subtitle = container.querySelector<HTMLElement>(SEO_PIPELINE_SELECTORS.subtitle);
    if (subtitle) {
      subtitle.textContent = `${WIZARD_STEPS.join(" → ")} · ${cached.siteUrl}`;
    }
  }

  updateWizardSteps();
  runtime.renderStepPanel();
  updateNav();
}
