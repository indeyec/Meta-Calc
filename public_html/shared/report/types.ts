export type ReportProject = {
  siteUrl: string;
  label: string;
  projectPath?: string;
};

export type ReportProjectsResponse = {
  projects: ReportProject[];
  fetchedAt: string;
  sourceUrl: string;
};
