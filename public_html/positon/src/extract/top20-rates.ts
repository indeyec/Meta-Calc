import type { ProjectParamsResult } from "../api/types.js";
import { isInTop20 } from "./position-status.js";

export interface Top20Rates {
  yandex: number | null;
  google: number | null;
  totalPhrases: number;
}

function isYandexSearcher(name: string): boolean {
  return /yandex/i.test(name);
}

function isGoogleSearcher(name: string): boolean {
  return /google/i.test(name);
}

export function computeTop20Rates(data: ProjectParamsResult): Top20Rates {
  let totalPhrases = 0;
  let yandexInTop20 = 0;
  let googleInTop20 = 0;
  let hasYandex = false;
  let hasGoogle = false;

  for (const group of data.Groups ?? []) {
    const searchers = (group.Searchers ?? []).map((name, index) => ({
      index,
      name,
    }));
    const yandexIndices = searchers.filter((s) => isYandexSearcher(s.name));
    const googleIndices = searchers.filter((s) => isGoogleSearcher(s.name));
    if (yandexIndices.length > 0) hasYandex = true;
    if (googleIndices.length > 0) hasGoogle = true;

    for (const phrase of group.Phrases ?? []) {
      totalPhrases += 1;
      const lastArr = phrase.PositionsLast?.BySearchers ?? [];

      const yandexHit = yandexIndices.some(({ index }) =>
        isInTop20(lastArr[index] ?? -1),
      );
      const googleHit = googleIndices.some(({ index }) =>
        isInTop20(lastArr[index] ?? -1),
      );

      if (yandexHit) yandexInTop20 += 1;
      if (googleHit) googleInTop20 += 1;
    }
  }

  const pct = (count: number): number =>
    totalPhrases > 0 ? Math.round((count / totalPhrases) * 100) : 0;

  return {
    yandex: hasYandex ? pct(yandexInTop20) : null,
    google: hasGoogle ? pct(googleInTop20) : null,
    totalPhrases,
  };
}

export function formatTop20Rates(rates: Top20Rates): string {
  const y = rates.yandex === null ? "—" : `${rates.yandex}%`;
  const g = rates.google === null ? "—" : `${rates.google}%`;
  return `Я:${y}/G:${g}`;
}
