import type { PhraseWithFrequency } from "../../src/core/parse";
import {
  getPhraseMarks,
  parseKeywordsText,
  phraseMatchesInText,
  phraseMatchesKeyword,
} from "../../src/core/matchers";
import type { PageQualityResult } from "../../src/core/page-quality";
import { computePageQuality } from "../../src/core/page-quality";

export type PageAuditPhraseResult = {
  phrase: string;
  frequency: number | null;
  marks: {
    title: boolean;
    description: boolean;
    keywords: boolean;
  };
  used: boolean;
};

export type PageAuditResult = {
  url: string;
  snippet: {
    title: string;
    description: string;
    keywords: string;
    h1: string;
  };
  h1Checks: {
    isEmpty: boolean;
    missingKeyQuery: boolean;
    tooLong: boolean;
    keyQuery: string;
  };
  phrases: PageAuditPhraseResult[];
  unusedHighFrequency: Array<{
    phrase: string;
    frequency: number;
  }>;
  quality: PageQualityResult;
};

const UNUSED_TOP_N = 4;
const H1_MAX_LENGTH = 20;

export function auditPage(
  url: string,
  meta: {
    title: string;
    description: string;
    keywords: string;
    h1: string;
    bodyText: string;
  },
  phrases: PhraseWithFrequency[],
): PageAuditResult {
  const keywords = parseKeywordsText(meta.keywords);
  const keyQuery = resolveKeyQuery(phrases);
  const phraseResults = phrases.map(({ phrase, frequency }) => {
    const marks = getPhraseMarks(phrase, meta.title, meta.description);
    const inKeywords = phraseMatchesKeyword(phrase, keywords);
    const used = marks.title || marks.description || inKeywords;

    return {
      phrase,
      frequency,
      marks: {
        title: marks.title,
        description: marks.description,
        keywords: inKeywords,
      },
      used,
    };
  });

  const unusedHighFrequency = phraseResults
    .filter((item) => !item.used && item.frequency !== null)
    .sort((left, right) => (right.frequency ?? 0) - (left.frequency ?? 0))
    .slice(0, UNUSED_TOP_N)
    .map((item) => ({
      phrase: item.phrase,
      frequency: item.frequency as number,
    }));

  const h1 = meta.h1;
  const phraseTexts = phrases.map((item) => item.phrase);
  const quality = computePageQuality({
    title: meta.title,
    description: meta.description,
    bodyText: meta.bodyText,
    phrases: phraseTexts,
    keyQuery,
  });

  return {
    url,
    snippet: {
      title: meta.title,
      description: meta.description,
      keywords: meta.keywords,
      h1,
    },
    h1Checks: {
      isEmpty: h1.trim() === "",
      missingKeyQuery:
        keyQuery !== "" && !phraseMatchesInText(h1, keyQuery),
      tooLong: h1.length > H1_MAX_LENGTH,
      keyQuery,
    },
    phrases: phraseResults,
    unusedHighFrequency,
    quality,
  };
}

export function resolveKeyQuery(phrases: PhraseWithFrequency[]): string {
  let best: PhraseWithFrequency | null = null;

  for (const item of phrases) {
    if (item.frequency === null) {
      if (!best) {
        best = item;
      }
      continue;
    }

    if (!best || best.frequency === null || item.frequency > best.frequency) {
      best = item;
    }
  }

  return best?.phrase ?? "";
}
