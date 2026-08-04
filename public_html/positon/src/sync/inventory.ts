import type { PositonClient } from "../api/positon-client.js";
import type { AppConfig } from "../config/types.js";
import type { ProjectInventory, ProjectInventoryItem } from "../extract/types.js";
import { projectHasYandexGoogle } from "../extract/searcher-filter.js";
import { compareByLastCheckDesc } from "../util/compare-by-last-check.js";

export interface SyncOptions {
  warnMissingSearchers?: (message: string) => void;
}

export async function syncProjectInventory(
  client: PositonClient,
  config: AppConfig,
  options: SyncOptions = {},
): Promise<ProjectInventory> {
  const warn = options.warnMissingSearchers ?? ((msg) => console.warn(msg));

  const [directories, projects] = await Promise.all([
    client.getDirectoryList(),
    client.getProjectsList(),
  ]);

  const directoryById = new Map(
    directories.map((d) => [d.DirectoryID, d.Name]),
  );

  let filtered = projects;
  if (config.projectIds.length > 0) {
    const allowed = new Set(config.projectIds);
    filtered = projects.filter((p) => allowed.has(p.ProjectID));
  }

  const items: ProjectInventoryItem[] = filtered.map((p) => ({
    projectId: p.ProjectID,
    name: p.Name,
    directoryId: p.DirectoryID,
    dateLastCheck: p.DateLastCheck,
    phrasesAll: p.PhrasesAll,
    checkNow: p.CheckNow === 1,
    directoryName: directoryById.get(p.DirectoryID),
  }));

  for (const item of items.slice(0, 5)) {
    try {
      const params = await client.getProjectParams({
        ProjectID: item.projectId,
        ShowProject: 0,
        ShowGroups: 1,
        ShowPhrases: 0,
        ShowLastCheck: 0,
        ShowPreviousCheck: 0,
      });
      const searchers =
        params.Groups?.flatMap((group) => group.Searchers ?? []) ?? [];
      if (!projectHasYandexGoogle(searchers)) {
        warn(
          `[inventory] Project ${item.projectId} "${item.name}": no Yandex/Google in Searchers`,
        );
      }
    } catch {
      // skip probe errors for inventory listing
    }
  }

  return {
    syncedAt: new Date().toISOString(),
    directories: directories.map((d) => ({
      id: d.DirectoryID,
      name: d.Name,
    })),
    projects: [...items].sort(compareByLastCheckDesc),
  };
}
