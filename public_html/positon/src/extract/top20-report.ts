import type { PositonClient } from "../api/positon-client.js";
import type { ProjectParamsResult } from "../api/types.js";
import {
  computePositionStatus,
  isInTop20,
} from "./position-status.js";
import { filterYandexGoogleSearchers } from "./searcher-filter.js";
import type { Top20Report } from "./types.js";

export function buildTop20ReportFromProjectParams(
  data: ProjectParamsResult,
): Top20Report {
  const phraseMap = new Map<
    string,
    {
      phraseId?: number;
      positions: Top20Report["phrases"][number]["positions"];
    }
  >();

  for (const group of data.Groups ?? []) {
    const searchers = filterYandexGoogleSearchers(group.Searchers ?? []);
    for (const phrase of group.Phrases ?? []) {
      const lastArr = phrase.PositionsLast?.BySearchers ?? [];
      const prevArr = phrase.PositionsPrev?.BySearchers ?? [];
      const positions: Top20Report["phrases"][number]["positions"] = [];

      for (const { index, name } of searchers) {
        const last = lastArr[index] ?? -1;
        const prev = prevArr[index];
        const computed = computePositionStatus(last, prev);
        if (computed.position !== null && isInTop20(computed.position)) {
          positions.push({
            searcher: name,
            ...computed,
          });
        }
      }

      if (positions.length === 0) {
        continue;
      }

      const existing = phraseMap.get(phrase.Name);
      if (existing) {
        existing.positions.push(...positions);
        continue;
      }
      phraseMap.set(phrase.Name, {
        phraseId: phrase.PhraseID,
        positions,
      });
    }
  }

  return {
    projectName: data.Name,
    projectId: data.ProjectID,
    reportDate: data.DateLastCheck,
    source: "api",
    phrases: [...phraseMap.entries()].map(([phrase, meta]) => ({
      phrase,
      phraseId: meta.phraseId,
      positions: meta.positions,
    })),
  };
}

export async function fetchTop20Report(
  client: PositonClient,
  projectId: number,
  dateCheck?: string,
): Promise<Top20Report> {
  const data = await client.getProjectParams({
    ProjectID: projectId,
    ShowProject: 1,
    ShowGroups: 1,
    ShowPhrases: 1,
    ShowLastCheck: 1,
    ShowPreviousCheck: 1,
    ...(dateCheck ? { DateCheck: dateCheck } : {}),
  });
  return buildTop20ReportFromProjectParams(data);
}
