import type { SeoPipelineClusterInput, SeoPipelineResult } from "../../shared/seo-pipeline/types";
import type { WizardStepIndex } from "./seo-pipeline-render";

export type SeoPipelinePageState = {
  siteUrl: string;
  clusters: SeoPipelineClusterInput[];
  currentStep: WizardStepIndex;
  completedThrough: number;
  pipelineResult: SeoPipelineResult | null;
  running: boolean;
};

export function canRunPipeline(state: SeoPipelinePageState): boolean {
  return (
    !state.running &&
    state.siteUrl.trim() !== "" &&
    state.clusters.length > 0 &&
    state.clusters.every((cluster) => cluster.phrases.length > 0)
  );
}

export function stepIndexFromProgress(message: string): WizardStepIndex {
  const lower = message.toLowerCase();
  if (lower.includes("бриф") || lower.includes("готово")) {
    return 3;
  }
  if (lower.includes("gap")) {
    return 2;
  }
  if (lower.includes("meta")) {
    return 1;
  }
  return 0;
}

export type SeoPipelinePageRuntime = {
  state: SeoPipelinePageState;
  elements: {
    stepsEl: HTMLElement | null;
    progressEl: HTMLElement | null;
    progressStatusEl: HTMLElement | null;
    errorEl: HTMLElement | null;
    stepPanelEl: HTMLElement | null;
    navEl: HTMLElement | null;
    backBtn: HTMLButtonElement | null;
    prevStepBtn: HTMLButtonElement | null;
    nextStepBtn: HTMLButtonElement | null;
  };
  setError: (message: string | null) => void;
  updateWizardSteps: () => void;
  updateNav: () => void;
  renderStepPanel: () => void;
  showProgress: (visible: boolean, message?: string) => void;
  onRunPipeline: () => Promise<void>;
};
