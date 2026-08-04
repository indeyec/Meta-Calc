import type { WorkspaceProject } from "../../shared/workspace/types";

export const WORKSPACE_PICKER_SELECTORS = {
  root: '[data-testid="workspace-picker"]',
  select: '[data-testid="workspace-project-select"]',
  newBtn: '[data-testid="workspace-new-project-btn"]',
  deleteBtn: '[data-testid="workspace-delete-project-btn"]',
  exportBtn: '[data-testid="workspace-export-btn"]',
  importBtn: '[data-testid="workspace-import-btn"]',
  importInput: '[data-testid="workspace-import-input"]',
  indicator: '[data-testid="workspace-project-indicator"]',
  feedback: '[data-testid="workspace-picker-feedback"]',
} as const;

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

export function renderWorkspacePickerOptions(
  select: HTMLSelectElement,
  projects: WorkspaceProject[],
  currentId: string | null,
): void {
  select.innerHTML = projects
    .map(
      (project) =>
        `<option value="${escapeHtml(project.id)}"${project.id === currentId ? " selected" : ""}>${escapeHtml(project.name)}</option>`,
    )
    .join("");
}

export function setWorkspacePickerFeedback(
  feedback: HTMLElement | null,
  message: string,
  isError = false,
): void {
  if (!feedback) {
    return;
  }

  if (!message) {
    feedback.textContent = "";
    feedback.hidden = true;
    feedback.classList.remove("workspace-picker__feedback--error");
    return;
  }

  feedback.hidden = false;
  feedback.textContent = message;
  feedback.classList.toggle("workspace-picker__feedback--error", isError);
}

export function updateWorkspaceIndicator(
  indicator: HTMLElement,
  project: WorkspaceProject | null,
): void {
  if (!project) {
    indicator.textContent = "";
    indicator.hidden = true;
    return;
  }

  indicator.hidden = false;
  const siteHint = project.siteUrl.trim() ? ` · ${project.siteUrl.trim()}` : "";
  indicator.textContent = `${project.name}${siteHint}`;
}

export function refreshWorkspacePicker(
  container: HTMLElement,
  projects: WorkspaceProject[],
  currentProject: WorkspaceProject | null,
): void {
  const select = container.querySelector<HTMLSelectElement>(
    WORKSPACE_PICKER_SELECTORS.select,
  );
  const deleteBtn = container.querySelector<HTMLButtonElement>(
    WORKSPACE_PICKER_SELECTORS.deleteBtn,
  );
  const indicator = container.querySelector<HTMLElement>(
    WORKSPACE_PICKER_SELECTORS.indicator,
  );

  if (select) {
    renderWorkspacePickerOptions(select, projects, currentProject?.id ?? null);
  }

  if (deleteBtn) {
    deleteBtn.disabled = projects.length <= 1;
  }

  if (indicator) {
    updateWorkspaceIndicator(indicator, currentProject);
  }
}
