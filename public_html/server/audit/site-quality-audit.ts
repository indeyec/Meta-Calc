import type { PhraseWithFrequency } from "../../src/core/parse";
import type { PageQualityResult } from "../../src/core/page-quality";
import { computePageQuality } from "../../src/core/page-quality";
import { resolveKeyQuery } from "./page-audit";

export type SiteQualityPageInput = {
  url: string;
  title: string;
  description: string;
  h1: string;
  bodyText: string;
};

export type SiteQualityPageResult = {
  url: string;
  snippet: {
    title: string;
    description: string;
    h1: string;
  };
  keyQuery: string;
  quality: PageQualityResult;
};

export type SiteQualityAuditResult = {
  siteUrl: string;
  pages: SiteQualityPageResult[];
  summary: {
    pageCount: number;
    averageScore: number;
    phraseCount: number;
    goodCount: number;
    warningCount: number;
    badCount: number;
  };
};

function overallStatusFromScore(score: number): "good" | "warning" | "bad" {
  if (score >= 70) {
    return "good";
  }
  if (score >= 40) {
    return "warning";
  }
  return "bad";
}

export function auditSiteQuality(
  siteUrl: string,
  pages: SiteQualityPageInput[],
  phrases: PhraseWithFrequency[],
): SiteQualityAuditResult {
  const phraseTexts = phrases.map((item) => item.phrase);
  const keyQuery = resolveKeyQuery(phrases);

  const auditedPages = pages.map((page) => {
    const quality = computePageQuality({
      title: page.title,
      description: page.description,
      bodyText: page.bodyText,
      phrases: phraseTexts,
      keyQuery,
    });

    return {
      url: page.url,
      snippet: {
        title: page.title,
        description: page.description,
        h1: page.h1,
      },
      keyQuery,
      quality,
    };
  });

  auditedPages.sort((left, right) => right.quality.score - left.quality.score);

  let goodCount = 0;
  let warningCount = 0;
  let badCount = 0;
  let scoreSum = 0;

  for (const page of auditedPages) {
    scoreSum += page.quality.score;
    const status = overallStatusFromScore(page.quality.score);
    if (status === "good") {
      goodCount += 1;
    } else if (status === "warning") {
      warningCount += 1;
    } else {
      badCount += 1;
    }
  }

  const averageScore =
    auditedPages.length === 0
      ? 0
      : Math.round(scoreSum / auditedPages.length);

  return {
    siteUrl,
    pages: auditedPages,
    summary: {
      pageCount: auditedPages.length,
      averageScore,
      phraseCount: phrases.length,
      goodCount,
      warningCount,
      badCount,
    },
  };
}
