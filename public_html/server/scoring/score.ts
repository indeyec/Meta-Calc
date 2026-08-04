import {
  getPhraseMarks,
  phraseMatchesKeyword,
  parseKeywordsText,
} from "../../src/core/matchers";
import type {
  PageCoverage,
  PageScoreResult,
  PhraseScore,
  ScorePagesResult,
  ScoringPageInput,
} from "./types";
import { DESCRIPTION_WEIGHT, TITLE_WEIGHT } from "./types";

function scorePhrase(
  phrase: string,
  title: string,
  description: string,
  keywords: string[],
): PhraseScore {
  const marks = getPhraseMarks(phrase, title, description);
  const inKeywords = phraseMatchesKeyword(phrase, keywords);

  let score = 0;
  if (marks.title) {
    score = TITLE_WEIGHT;
  } else if (marks.description) {
    score = DESCRIPTION_WEIGHT;
  }

  return {
    text: phrase,
    marks: {
      title: marks.title,
      description: marks.description,
      keywords: inKeywords,
    },
    score,
  };
}

function computeCoverage(phrases: PhraseScore[]): PageCoverage {
  if (phrases.length === 0) {
    return { title: 0, description: 0, keywords: 0 };
  }

  const total = phrases.length;
  const titleCount = phrases.filter((phrase) => phrase.marks.title).length;
  const descriptionCount = phrases.filter(
    (phrase) => phrase.marks.description,
  ).length;
  const keywordCount = phrases.filter((phrase) => phrase.marks.keywords).length;

  return {
    title: titleCount / total,
    description: descriptionCount / total,
    keywords: keywordCount / total,
  };
}

function computePageScore(phrases: PhraseScore[]): number {
  if (phrases.length === 0) {
    return 0;
  }

  const total = phrases.reduce((sum, phrase) => sum + phrase.score, 0);
  return roundScore((total / phrases.length) * 100);
}

function roundScore(value: number): number {
  return Math.round(value * 10) / 10;
}

export function scorePages(
  phrases: string[],
  pages: ScoringPageInput[],
): ScorePagesResult {
  const normalizedPhrases = phrases
    .map((phrase) => phrase.trim())
    .filter((phrase) => phrase.length > 0);

  const scoredPages = pages.map((page) => {
    const keywords = parseKeywordsText(page.keywords ?? "");
    const phraseScores = normalizedPhrases.map((phrase) =>
      scorePhrase(phrase, page.title, page.description, keywords),
    );

    return {
      url: page.url,
      score: computePageScore(phraseScores),
      coverage: computeCoverage(phraseScores),
      phrases: phraseScores,
    } satisfies PageScoreResult;
  });

  const averageScore =
    scoredPages.length === 0
      ? 0
      : roundScore(
          scoredPages.reduce((sum, page) => sum + page.score, 0) /
            scoredPages.length,
        );

  return {
    pages: scoredPages,
    summary: {
      averageScore,
      phraseCount: normalizedPhrases.length,
      pageCount: scoredPages.length,
    },
  };
}
