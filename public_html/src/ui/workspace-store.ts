import {
  WORKSPACE_STORE_VERSION,
  type WorkspaceProject,
  type WorkspaceProjectData,
  type WorkspaceStore,
} from "../../shared/workspace/types";
import { normalizeSiteUrlForComparison } from "./site-url-query";

export const WORKSPACE_STORAGE_KEY = "workspace-projects";

export function createEmptyProjectData(): WorkspaceProjectData {
  return {
    siteUrl: "",
    calculatorPhraseText: "",
    auditPhraseText: "",
    metaTitle: "",
    metaDescription: "",
    metaKeywords: "",
  };
}

export function createEmptyStore(): WorkspaceStore {
  return {
    version: WORKSPACE_STORE_VERSION,
    projects: [],
    currentProjectId: null,
  };
}

function generateProjectId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }

  return `project-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

function defaultProjectName(store: WorkspaceStore): string {
  return `Проект ${store.projects.length + 1}`;
}

export function loadWorkspaceStore(): WorkspaceStore {
  if (typeof localStorage === "undefined") {
    return createEmptyStore();
  }

  const raw = localStorage.getItem(WORKSPACE_STORAGE_KEY);
  if (!raw) {
    return createEmptyStore();
  }

  try {
    const parsed = JSON.parse(raw) as Partial<WorkspaceStore>;
    if (parsed.version !== WORKSPACE_STORE_VERSION || !Array.isArray(parsed.projects)) {
      return createEmptyStore();
    }

    const projects = parsed.projects
      .filter((item): item is WorkspaceProject => isWorkspaceProject(item))
      .map(normalizeProject);

    const currentProjectId =
      parsed.currentProjectId &&
      projects.some((project) => project.id === parsed.currentProjectId)
        ? parsed.currentProjectId
        : projects[0]?.id ?? null;

    return {
      version: WORKSPACE_STORE_VERSION,
      projects,
      currentProjectId,
    };
  } catch {
    return createEmptyStore();
  }
}

export function saveWorkspaceStore(store: WorkspaceStore): void {
  if (typeof localStorage === "undefined") {
    return;
  }

  localStorage.setItem(WORKSPACE_STORAGE_KEY, JSON.stringify(store));
}

export function listProjects(): WorkspaceProject[] {
  return loadWorkspaceStore().projects;
}

export function getProject(id: string): WorkspaceProject | null {
  return loadWorkspaceStore().projects.find((project) => project.id === id) ?? null;
}

export function getCurrentProject(): WorkspaceProject | null {
  const store = loadWorkspaceStore();
  if (!store.currentProjectId) {
    return null;
  }

  return getProject(store.currentProjectId);
}

export function createProject(name?: string, data?: Partial<WorkspaceProjectData>): WorkspaceProject {
  const store = loadWorkspaceStore();
  const now = new Date().toISOString();
  const project: WorkspaceProject = {
    id: generateProjectId(),
    name: name?.trim() || defaultProjectName(store),
    createdAt: now,
    updatedAt: now,
    ...createEmptyProjectData(),
    ...data,
  };

  store.projects.push(project);
  store.currentProjectId = project.id;
  saveWorkspaceStore(store);
  return project;
}

export function switchProject(id: string): WorkspaceProject | null {
  const store = loadWorkspaceStore();
  const project = store.projects.find((item) => item.id === id);
  if (!project) {
    return null;
  }

  store.currentProjectId = id;
  saveWorkspaceStore(store);
  return project;
}

export function deleteProject(id: string): boolean {
  const store = loadWorkspaceStore();
  const index = store.projects.findIndex((project) => project.id === id);
  if (index === -1) {
    return false;
  }

  store.projects.splice(index, 1);

  if (store.currentProjectId === id) {
    store.currentProjectId = store.projects[0]?.id ?? null;
  }

  saveWorkspaceStore(store);
  return true;
}

export function updateProject(
  id: string,
  patch: Partial<WorkspaceProjectData> & { name?: string },
): WorkspaceProject | null {
  const store = loadWorkspaceStore();
  const project = store.projects.find((item) => item.id === id);
  if (!project) {
    return null;
  }

  if (patch.name !== undefined) {
    project.name = patch.name.trim() || project.name;
  }

  if (patch.siteUrl !== undefined) {
    project.siteUrl = patch.siteUrl;
  }
  if (patch.calculatorPhraseText !== undefined) {
    project.calculatorPhraseText = patch.calculatorPhraseText;
  }
  if (patch.auditPhraseText !== undefined) {
    project.auditPhraseText = patch.auditPhraseText;
  }
  if (patch.metaTitle !== undefined) {
    project.metaTitle = patch.metaTitle;
  }
  if (patch.metaDescription !== undefined) {
    project.metaDescription = patch.metaDescription;
  }
  if (patch.metaKeywords !== undefined) {
    project.metaKeywords = patch.metaKeywords;
  }

  project.updatedAt = new Date().toISOString();
  saveWorkspaceStore(store);
  return project;
}

function projectNameFromSiteUrl(siteUrl: string): string {
  try {
    const url = new URL(
      /^https?:\/\//i.test(siteUrl.trim()) ? siteUrl.trim() : `https://${siteUrl.trim()}`,
    );
    return url.hostname;
  } catch {
    return siteUrl.trim() || "Проект";
  }
}

export function findOrSelectProjectBySiteUrl(siteUrl: string): WorkspaceProject {
  const normalizedTarget = normalizeSiteUrlForComparison(siteUrl);
  const store = loadWorkspaceStore();

  const existing = store.projects.find(
    (project) => normalizeSiteUrlForComparison(project.siteUrl) === normalizedTarget,
  );

  if (existing) {
    switchProject(existing.id);
    return existing;
  }

  return createProject(projectNameFromSiteUrl(siteUrl), {
    siteUrl: normalizedTarget || siteUrl.trim(),
  });
}

export function ensureDefaultProject(): WorkspaceProject {
  const store = loadWorkspaceStore();
  if (store.projects.length > 0) {
    const current = store.projects.find((project) => project.id === store.currentProjectId);
    if (current) {
      return current;
    }

    store.currentProjectId = store.projects[0].id;
    saveWorkspaceStore(store);
    return store.projects[0];
  }

  return createProject();
}

export type DebouncedProjectAutosave = ((
  id: string,
  patch: Partial<WorkspaceProjectData>,
) => void) & {
  cancel: () => void;
};

export function createDebouncedProjectAutosave(
  delayMs = 400,
): DebouncedProjectAutosave {
  const timers = new Map<string, ReturnType<typeof setTimeout>>();

  const cancel = (): void => {
    for (const timer of timers.values()) {
      clearTimeout(timer);
    }
    timers.clear();
  };

  const schedule = (id: string, patch: Partial<WorkspaceProjectData>): void => {
    const existing = timers.get(id);
    if (existing) {
      clearTimeout(existing);
    }

    timers.set(
      id,
      setTimeout(() => {
        timers.delete(id);
        updateProject(id, patch);
      }, delayMs),
    );
  };

  return Object.assign(schedule, { cancel });
}

function isWorkspaceProject(value: unknown): value is WorkspaceProject {
  if (!value || typeof value !== "object") {
    return false;
  }

  const project = value as Record<string, unknown>;
  return (
    typeof project.id === "string" &&
    typeof project.name === "string" &&
    typeof project.createdAt === "string" &&
    typeof project.updatedAt === "string" &&
    typeof project.siteUrl === "string" &&
    typeof project.calculatorPhraseText === "string" &&
    typeof project.auditPhraseText === "string" &&
    typeof project.metaTitle === "string" &&
    typeof project.metaDescription === "string" &&
    typeof project.metaKeywords === "string"
  );
}

function normalizeProject(project: WorkspaceProject): WorkspaceProject {
  return {
    ...createEmptyProjectData(),
    ...project,
  };
}
