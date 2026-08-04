import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  createDebouncedProjectAutosave,
  createProject,
  deleteProject,
  ensureDefaultProject,
  getCurrentProject,
  getProject,
  listProjects,
  loadWorkspaceStore,
  saveWorkspaceStore,
  switchProject,
  updateProject,
  WORKSPACE_STORAGE_KEY,
} from "./workspace-store";

describe("workspace-store", () => {
  beforeEach(() => {
    localStorage.clear();
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
    localStorage.clear();
  });

  it("creates project and sets it as current", () => {
    const project = createProject("Сайт example");

    expect(project.name).toBe("Сайт example");
    expect(getCurrentProject()?.id).toBe(project.id);
    expect(listProjects()).toHaveLength(1);
  });

  it("switches and deletes projects", () => {
    const first = createProject("Первый");
    const second = createProject("Второй");

    expect(switchProject(first.id)?.name).toBe("Первый");
    expect(getCurrentProject()?.id).toBe(first.id);

    expect(deleteProject(second.id)).toBe(true);
    expect(listProjects()).toHaveLength(1);
    expect(getProject(second.id)).toBeNull();
  });

  it("updates project fields", () => {
    const project = createProject();
    const updated = updateProject(project.id, {
      siteUrl: "https://example.com",
      calculatorPhraseText: "купить диван",
      metaTitle: "Title",
    });

    expect(updated?.siteUrl).toBe("https://example.com");
    expect(updated?.calculatorPhraseText).toBe("купить диван");
    expect(updated?.metaTitle).toBe("Title");
  });

  it("debounces autosave", () => {
    const project = createProject();
    const autosave = createDebouncedProjectAutosave(300);

    autosave(project.id, { metaDescription: "Описание" });
    expect(getProject(project.id)?.metaDescription).toBe("");

    vi.advanceTimersByTime(300);
    expect(getProject(project.id)?.metaDescription).toBe("Описание");
  });

  it("cancel clears pending autosave", () => {
    const project = createProject();
    const autosave = createDebouncedProjectAutosave(300);

    autosave(project.id, { metaDescription: "Описание" });
    autosave.cancel();

    vi.advanceTimersByTime(300);
    expect(getProject(project.id)?.metaDescription).toBe("");
  });

  it("loads persisted store from localStorage", () => {
    const project = createProject("Сохранённый");
    saveWorkspaceStore(loadWorkspaceStore());

    localStorage.removeItem(WORKSPACE_STORAGE_KEY);
    expect(listProjects()).toHaveLength(0);

    localStorage.setItem(
      WORKSPACE_STORAGE_KEY,
      JSON.stringify({
        version: 1,
        projects: [project],
        currentProjectId: project.id,
      }),
    );

    expect(loadWorkspaceStore().projects).toHaveLength(1);
    expect(getCurrentProject()?.name).toBe("Сохранённый");
  });

  it("ensureDefaultProject creates project when store is empty", () => {
    const project = ensureDefaultProject();
    expect(project.name).toBe("Проект 1");
    expect(getCurrentProject()?.id).toBe(project.id);
  });
});
