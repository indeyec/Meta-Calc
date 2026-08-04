import type { PositonClient } from "../api/positon-client.js";
import type {
  CreateProjectParams,
  PhrasesAddParams,
  SearchRegionParams,
} from "../api/types.js";

export async function validateSearchers(
  client: PositonClient,
  searchers: string[],
): Promise<string[]> {
  const valid: string[] = [];
  for (const searcher of searchers) {
    const [engine, region] = searcher.split(" - ");
    if (!engine || !region) {
      throw new Error(`Invalid searcher format: ${searcher}`);
    }
    const params: SearchRegionParams = { Searcher: engine.trim(), Region: region.trim() };
    const result = await client.searchRegion(params);
    if (result.Searchers.length === 0) {
      throw new Error(`Searcher not found: ${searcher}`);
    }
    valid.push(result.Searchers[0] ?? searcher);
  }
  return valid;
}

export async function createProjectWithSearchers(
  client: PositonClient,
  params: CreateProjectParams,
): Promise<number> {
  const validatedSearchers = await validateSearchers(client, params.Searchers);
  const result = await client.createProject({
    ...params,
    Searchers: validatedSearchers,
  });
  if (result.Result !== "success") {
    throw new Error(result.Description || "CreateProject failed");
  }
  return result.ProjectID;
}

export async function addPhrasesToProject(
  client: PositonClient,
  params: PhrasesAddParams,
): Promise<void> {
  const result = await client.phrasesAdd(params);
  if (result.Result !== "success") {
    throw new Error(result.Description || "PhrasesAdd failed");
  }
}
