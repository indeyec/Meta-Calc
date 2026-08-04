export const WORKSPACE_STORE_VERSION = 1 as const;

export type WorkspaceProjectData = {
  siteUrl: string;
  calculatorPhraseText: string;
  auditPhraseText: string;
  metaTitle: string;
  metaDescription: string;
  metaKeywords: string;
};

export type WorkspaceProject = WorkspaceProjectData & {
  id: string;
  name: string;
  createdAt: string;
  updatedAt: string;
};

export type WorkspaceStore = {
  version: typeof WORKSPACE_STORE_VERSION;
  projects: WorkspaceProject[];
  currentProjectId: string | null;
};

export type WorkspaceProjectExport = {
  exportVersion: 1;
  exportedAt: string;
  project: WorkspaceProject;
};
