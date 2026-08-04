import type { PositonClient } from "../api/positon-client.js";
import type { PhraseChecksResult } from "../api/types.js";

export interface PhraseHistoryPoint {
  date: string;
  positions: number[];
}

export interface PhraseHistory {
  phraseId: number;
  name: string;
  searchers: string[];
  checks: PhraseHistoryPoint[];
}

export async function fetchPhraseHistory(
  client: PositonClient,
  phraseId: number,
): Promise<PhraseHistory> {
  const data = await client.getPhraseChecks({ PhraseID: phraseId });
  return normalizePhraseChecks(phraseId, data);
}

export function normalizePhraseChecks(
  phraseId: number,
  data: PhraseChecksResult,
): PhraseHistory {
  const checks: PhraseHistoryPoint[] = data.CheckDate.map((date, index) => ({
    date,
    positions: (data.Positions.BySearchers ?? []).map(
      (searcherPositions) => searcherPositions[index] ?? -1,
    ),
  }));

  return {
    phraseId,
    name: data.Name,
    searchers: data.Searchers,
    checks,
  };
}

/** Count consecutive declines for a searcher index (most recent checks first). */
export function countConsecutiveDeclines(
  history: PhraseHistory,
  searcherIndex: number,
): number {
  const sorted = [...history.checks].sort((a, b) => b.date.localeCompare(a.date));
  let count = 0;
  for (let i = 0; i < sorted.length - 1; i += 1) {
    const cur = sorted[i]?.positions[searcherIndex];
    const prev = sorted[i + 1]?.positions[searcherIndex];
    if (cur === undefined || prev === undefined || cur === -1 || prev === -1) {
      break;
    }
    if (cur > prev) {
      count += 1;
    } else {
      break;
    }
  }
  return count;
}
