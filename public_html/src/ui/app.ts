import { parsePhrasesFromText } from "../core/parse";
import { toggleKeywordPhrase } from "../core/matchers";
import { renderColumns } from "./columns";
import { applyViewMode, createAppShell, SELECTORS } from "./layout";
import type { WorkspaceProjectData } from "../../shared/workspace/types";
import {
  createDebouncedProjectAutosave,
  createProject,
  deleteProject,
  ensureDefaultProject,
  findOrSelectProjectBySiteUrl,
  listProjects,
  switchProject,
  updateProject,
  getProject,
} from "./workspace-store";
import { getSiteUrlFromQuery } from "./site-url-query";
import {
  downloadWorkspaceProject,
  importWorkspaceProjectFromJson,
} from "./workspace-export";
import {
  refreshWorkspacePicker,
  setWorkspacePickerFeedback,
  WORKSPACE_PICKER_SELECTORS,
} from "./workspace-picker";
import { refreshWorkspaceDashboard } from "./workspace-dashboard";
import { injectAppStyles } from "./styles";
import type { AppState, ViewMode } from "./types";

export interface AppController {
  getState: () => AppState;
  destroy: () => void;
}

export function initApp(container: HTMLElement): AppController {
  injectAppStyles();
  createAppShell(container);

  let mode: ViewMode = "input";
  let phraseText = "";

  const textarea = container.querySelector<HTMLTextAreaElement>(SELECTORS.textarea);
  const calculateBtn = container.querySelector<HTMLButtonElement>(
    SELECTORS.calculateBtn,
  );
  const editListBtn = container.querySelector<HTMLButtonElement>(
    SELECTORS.editListBtn,
  );
  const workspaceProjectSelect = container.querySelector<HTMLSelectElement>(
    WORKSPACE_PICKER_SELECTORS.select,
  );
  const workspaceNewProjectBtn = container.querySelector<HTMLButtonElement>(
    WORKSPACE_PICKER_SELECTORS.newBtn,
  );
  const workspaceDeleteProjectBtn = container.querySelector<HTMLButtonElement>(
    WORKSPACE_PICKER_SELECTORS.deleteBtn,
  );
  const workspaceExportBtn = container.querySelector<HTMLButtonElement>(
    WORKSPACE_PICKER_SELECTORS.exportBtn,
  );
  const workspaceImportBtn = container.querySelector<HTMLButtonElement>(
    WORKSPACE_PICKER_SELECTORS.importBtn,
  );
  const workspaceImportInput = container.querySelector<HTMLInputElement>(
    WORKSPACE_PICKER_SELECTORS.importInput,
  );
  const workspacePickerFeedback = container.querySelector<HTMLElement>(
    WORKSPACE_PICKER_SELECTORS.feedback,
  );

  const title = container.querySelector<HTMLInputElement>(SELECTORS.metaTitle);
  const description = container.querySelector<HTMLTextAreaElement>(
    SELECTORS.metaDescription,
  );
  const keywords = container.querySelector<HTMLInputElement>(
    SELECTORS.metaKeywords,
  );
  const leftColumn = container.querySelector<HTMLElement>(SELECTORS.leftColumn);

  if (
    !textarea ||
    !calculateBtn ||
    !editListBtn ||
    !workspaceProjectSelect ||
    !workspaceNewProjectBtn ||
    !workspaceDeleteProjectBtn ||
    !workspaceExportBtn ||
    !workspaceImportBtn ||
    !workspaceImportInput
  ) {
    throw new Error("App shell is missing required elements");
  }

  let currentProjectId: string | null = null;
  let loadingProject = false;
  const autosaveProject = createDebouncedProjectAutosave();

  const mergeWithStoredProject = (): WorkspaceProjectData => {
    const existing = currentProjectId ? getProject(currentProjectId) : null;
    return {
      siteUrl: existing?.siteUrl ?? "",
      calculatorPhraseText: textarea.value,
      auditPhraseText: existing?.auditPhraseText ?? "",
      metaTitle: title?.value ?? "",
      metaDescription: description?.value ?? "",
      metaKeywords: keywords?.value ?? "",
    };
  };

  const clearWorkspacePickerFeedback = (): void => {
    setWorkspacePickerFeedback(workspacePickerFeedback, "");
  };

  const refreshWorkspacePickerUi = (): void => {
    refreshWorkspacePicker(
      container,
      listProjects(),
      currentProjectId ? getProject(currentProjectId) : null,
    );
  };

  const refreshWorkspaceDashboardUi = (): void => {
    refreshWorkspaceDashboard(container, mergeWithStoredProject());
  };

  const applyProjectToForm = (project: WorkspaceProjectData): void => {
    loadingProject = true;
    textarea.value = project.calculatorPhraseText;
    phraseText = project.calculatorPhraseText;
    if (title) {
      title.value = project.metaTitle;
    }
    if (description) {
      description.value = project.metaDescription;
    }
    if (keywords) {
      keywords.value = project.metaKeywords;
    }
    loadingProject = false;
    updateActionButtons();
    if (mode === "result") {
      renderColumns(container, phraseText, readMetaValues());
    }
    refreshWorkspacePickerUi();
    refreshWorkspaceDashboardUi();
  };

  const persistCurrentProject = (): void => {
    if (loadingProject || !currentProjectId) {
      return;
    }
    autosaveProject(currentProjectId, mergeWithStoredProject());
    refreshWorkspacePickerUi();
    refreshWorkspaceDashboardUi();
  };

  const flushCurrentProject = (): void => {
    if (!currentProjectId) {
      return;
    }
    updateProject(currentProjectId, mergeWithStoredProject());
    refreshWorkspacePickerUi();
    refreshWorkspaceDashboardUi();
  };

  const getCalculatorPhrases = (): string[] => parsePhrasesFromText(textarea.value);

  const updateActionButtons = (): void => {
    const hasCalculatorPhrases = getCalculatorPhrases().length > 0;
    calculateBtn.disabled = !hasCalculatorPhrases;
  };

  const onCalculatorInput = (): void => {
    persistCurrentProject();
    updateActionButtons();
  };

  const onMetaInput = (): void => {
    refreshColumnsIfResult();
    persistCurrentProject();
  };

  const readMetaValues = () => {
    const title = container.querySelector<HTMLInputElement>(SELECTORS.metaTitle);
    const description = container.querySelector<HTMLTextAreaElement>(
      SELECTORS.metaDescription,
    );
    const keywords = container.querySelector<HTMLInputElement>(
      SELECTORS.metaKeywords,
    );

    return {
      title: title?.value ?? "",
      description: description?.value ?? "",
      keywords: keywords?.value ?? "",
    };
  };

  const refreshColumnsIfResult = (): void => {
    if (mode !== "result") {
      return;
    }

    renderColumns(container, phraseText, readMetaValues());
  };

  const onWorkspaceProjectChange = (): void => {
    const nextId = workspaceProjectSelect.value;
    if (!nextId || nextId === currentProjectId) {
      return;
    }

    flushCurrentProject();
    const project = switchProject(nextId);
    if (!project) {
      return;
    }

    currentProjectId = project.id;
    clearWorkspacePickerFeedback();
    applyProjectToForm(project);
  };

  const onWorkspaceNewProject = (): void => {
    flushCurrentProject();
    const project = createProject();
    currentProjectId = project.id;
    clearWorkspacePickerFeedback();
    applyProjectToForm(project);
  };

  const onWorkspaceDeleteProject = (): void => {
    if (!currentProjectId) {
      return;
    }

    flushCurrentProject();
    deleteProject(currentProjectId);
    const project = ensureDefaultProject();
    currentProjectId = project.id;
    clearWorkspacePickerFeedback();
    applyProjectToForm(project);
  };

  const onWorkspaceExport = (): void => {
    if (!currentProjectId) {
      return;
    }

    flushCurrentProject();
    const project = getProject(currentProjectId);
    if (!project) {
      return;
    }

    downloadWorkspaceProject(project);
    clearWorkspacePickerFeedback();
  };

  const onWorkspaceImportClick = (): void => {
    workspaceImportInput.click();
  };

  const onWorkspaceImportChange = async (): Promise<void> => {
    const file = workspaceImportInput.files?.[0];
    if (!file) {
      return;
    }

    const text = await file.text();
    workspaceImportInput.value = "";

    const { project, errors } = importWorkspaceProjectFromJson(text);
    if (!project || errors.length > 0) {
      setWorkspacePickerFeedback(
        workspacePickerFeedback,
        errors.join(" · ") || "Не удалось импортировать проект",
        true,
      );
      return;
    }

    flushCurrentProject();
    currentProjectId = project.id;
    clearWorkspacePickerFeedback();
    applyProjectToForm(project);
  };

  const onCalculate = (): void => {
    phraseText = textarea.value;
    mode = "result";
    applyViewMode(container, mode);
    renderColumns(container, phraseText, readMetaValues());
  };

  const onEditList = (): void => {
    mode = "input";
    phraseText = textarea.value;
    applyViewMode(container, mode);
    updateActionButtons();
  };

  const onLeftPhraseClick = (event: Event): void => {
    if (!keywords) {
      return;
    }

    const target = event.target as HTMLElement | null;
    const row = target?.closest<HTMLElement>('[data-testid="left-phrase-row"]');
    const phrase = row?.dataset.phrase;
    if (!phrase) {
      return;
    }

    const result = toggleKeywordPhrase(keywords.value, phrase);
    if (!result.changed) {
      return;
    }

    keywords.value = result.text;
    keywords.dispatchEvent(new Event("input", { bubbles: true }));
  };

  const onWorkspaceImportChangeHandler = (): void => {
    void onWorkspaceImportChange();
  };

  workspaceProjectSelect.addEventListener("change", onWorkspaceProjectChange);
  workspaceNewProjectBtn.addEventListener("click", onWorkspaceNewProject);
  workspaceDeleteProjectBtn.addEventListener("click", onWorkspaceDeleteProject);
  workspaceExportBtn.addEventListener("click", onWorkspaceExport);
  workspaceImportBtn.addEventListener("click", onWorkspaceImportClick);
  workspaceImportInput.addEventListener("change", onWorkspaceImportChangeHandler);
  textarea.addEventListener("input", onCalculatorInput);
  calculateBtn.addEventListener("click", onCalculate);
  editListBtn.addEventListener("click", onEditList);
  title?.addEventListener("input", onMetaInput);
  description?.addEventListener("input", onMetaInput);
  keywords?.addEventListener("input", onMetaInput);
  leftColumn?.addEventListener("click", onLeftPhraseClick);

  updateActionButtons();

  const querySiteUrl = getSiteUrlFromQuery();
  const initialProject = querySiteUrl
    ? findOrSelectProjectBySiteUrl(querySiteUrl)
    : ensureDefaultProject();
  currentProjectId = initialProject.id;
  applyProjectToForm(initialProject);

  return {
    getState: () => ({ mode, phraseText }),
    destroy: () => {
      autosaveProject.cancel();
      workspaceProjectSelect.removeEventListener("change", onWorkspaceProjectChange);
      workspaceNewProjectBtn.removeEventListener("click", onWorkspaceNewProject);
      workspaceDeleteProjectBtn.removeEventListener("click", onWorkspaceDeleteProject);
      workspaceExportBtn.removeEventListener("click", onWorkspaceExport);
      workspaceImportBtn.removeEventListener("click", onWorkspaceImportClick);
      workspaceImportInput.removeEventListener("change", onWorkspaceImportChangeHandler);
      textarea.removeEventListener("input", onCalculatorInput);
      calculateBtn.removeEventListener("click", onCalculate);
      editListBtn.removeEventListener("click", onEditList);
      title?.removeEventListener("input", onMetaInput);
      description?.removeEventListener("input", onMetaInput);
      keywords?.removeEventListener("input", onMetaInput);
      leftColumn?.removeEventListener("click", onLeftPhraseClick);
      container.innerHTML = "";
    },
  };
}
