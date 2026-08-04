import { phraseMatchesInTextUnordered } from "./matchers";
import { tokenizeWords } from "./tokenize";

export type QualityStatus = "good" | "warning" | "bad";

export type PageQualityTitle = {
  score: number;
  status: QualityStatus;
  keyQuery: string;
  hasKeyQuery: boolean;
};

export type PageQualityDescription = {
  score: number;
  status: QualityStatus;
  length: number;
  matchedCount: number;
  lengthStatus: QualityStatus;
  countStatus: QualityStatus;
};

export type PageQualityContent = {
  score: number;
  status: QualityStatus;
  wordCount: number;
  matchedCount: number;
  densityPer500: number;
};

export type PageQualityResult = {
  score: number;
  title: PageQualityTitle;
  description: PageQualityDescription;
  content: PageQualityContent;
};

const DESCRIPTION_MIN_LENGTH = 120;
const DESCRIPTION_MAX_LENGTH = 300;
const DESCRIPTION_MIN_PHRASES = 3;
const DESCRIPTION_MAX_PHRASES = 7;
const DESCRIPTION_OPTIMAL_MIN = 4;
const DESCRIPTION_OPTIMAL_MAX = 5;

const CONTENT_OPTIMAL_MIN = 2;
const CONTENT_OPTIMAL_MAX = 3;
const CONTENT_LOW_DENSITY = 1;
const CONTENT_SPAM_DENSITY = 4;

function clampScore(value: number): number {
  return Math.max(0, Math.min(100, Math.round(value)));
}

function overallStatus(score: number): QualityStatus {
  if (score >= 70) {
    return "good";
  }
  if (score >= 40) {
    return "warning";
  }
  return "bad";
}

function scoreTitleQuality(title: string, keyQuery: string): PageQualityTitle {
  const hasKeyQuery =
    keyQuery !== "" && phraseMatchesInTextUnordered(title, keyQuery);

  return {
    score: hasKeyQuery ? 100 : 0,
    status: hasKeyQuery ? "good" : "bad",
    keyQuery,
    hasKeyQuery,
  };
}

function scoreDescriptionLength(length: number): {
  score: number;
  status: QualityStatus;
} {
  if (length >= DESCRIPTION_MIN_LENGTH && length <= DESCRIPTION_MAX_LENGTH) {
    return { score: 100, status: "good" };
  }

  if (length === 0) {
    return { score: 0, status: "bad" };
  }

  if (length < DESCRIPTION_MIN_LENGTH) {
    const ratio = length / DESCRIPTION_MIN_LENGTH;
    return { score: clampScore(ratio * 70), status: "warning" };
  }

  const overflow = length - DESCRIPTION_MAX_LENGTH;
  const penalty = Math.min(70, overflow / 5);
  return { score: clampScore(100 - penalty), status: "warning" };
}

function scoreDescriptionPhraseCount(matchedCount: number): {
  score: number;
  status: QualityStatus;
} {
  if (
    matchedCount >= DESCRIPTION_OPTIMAL_MIN &&
    matchedCount <= DESCRIPTION_OPTIMAL_MAX
  ) {
    return { score: 100, status: "good" };
  }

  if (matchedCount < DESCRIPTION_MIN_PHRASES) {
    if (matchedCount === 0) {
      return { score: 0, status: "bad" };
    }
    return {
      score: clampScore((matchedCount / DESCRIPTION_MIN_PHRASES) * 60),
      status: "warning",
    };
  }

  if (matchedCount <= DESCRIPTION_MAX_PHRASES) {
    return { score: 75, status: "warning" };
  }

  const overflow = matchedCount - DESCRIPTION_MAX_PHRASES;
  return {
    score: clampScore(Math.max(20, 60 - overflow * 15)),
    status: "bad",
  };
}

function scoreDescriptionPresence(
  matchedCount: number,
  totalPhrases: number,
): number {
  if (totalPhrases === 0) {
    return 0;
  }

  return clampScore((matchedCount / totalPhrases) * 100);
}

function scoreDescriptionQuality(
  description: string,
  phrases: string[],
): PageQualityDescription {
  const matchedCount = phrases.filter((phrase) =>
    phraseMatchesInTextUnordered(description, phrase),
  ).length;
  const length = description.length;
  const lengthResult = scoreDescriptionLength(length);
  const countResult = scoreDescriptionPhraseCount(matchedCount);
  const presenceScore = scoreDescriptionPresence(matchedCount, phrases.length);
  const score = clampScore(
    presenceScore * 0.4 + lengthResult.score * 0.3 + countResult.score * 0.3,
  );

  return {
    score,
    status: overallStatus(score),
    length,
    matchedCount,
    lengthStatus: lengthResult.status,
    countStatus: countResult.status,
  };
}

function scoreContentDensity(densityPer500: number): {
  score: number;
  status: QualityStatus;
} {
  if (densityPer500 === 0) {
    return { score: 0, status: "bad" };
  }

  if (
    densityPer500 >= CONTENT_OPTIMAL_MIN &&
    densityPer500 <= CONTENT_OPTIMAL_MAX
  ) {
    return { score: 100, status: "good" };
  }

  if (densityPer500 <= CONTENT_LOW_DENSITY) {
    return { score: 50, status: "warning" };
  }

  if (densityPer500 > CONTENT_SPAM_DENSITY) {
    return { score: 20, status: "bad" };
  }

  if (densityPer500 < CONTENT_OPTIMAL_MIN) {
    return { score: 70, status: "warning" };
  }

  return { score: 60, status: "warning" };
}

function scoreContentQuality(
  bodyText: string | undefined,
  phrases: string[],
): PageQualityContent {
  const normalizedBodyText = bodyText ?? "";
  const wordCount = tokenizeWords(normalizedBodyText).length;
  const matchedCount = phrases.filter((phrase) =>
    phraseMatchesInTextUnordered(normalizedBodyText, phrase),
  ).length;
  const densityPer500 =
    wordCount === 0 ? 0 : matchedCount / (wordCount / 500);
  const densityResult = scoreContentDensity(densityPer500);

  return {
    score: densityResult.score,
    status: densityResult.status,
    wordCount,
    matchedCount,
    densityPer500: Math.round(densityPer500 * 10) / 10,
  };
}

function computeOverallScore(
  title: PageQualityTitle,
  description: PageQualityDescription,
  content: PageQualityContent,
): number {
  const weighted =
    title.score * 0.3 + description.score * 0.4 + content.score * 0.3;
  return Math.max(1, Math.min(100, Math.round(weighted)));
}

export function computePageQuality(input: {
  title: string;
  description: string;
  bodyText: string;
  phrases: string[];
  keyQuery: string;
}): PageQualityResult {
  const title = scoreTitleQuality(input.title, input.keyQuery);
  const description = scoreDescriptionQuality(
    input.description,
    input.phrases,
  );
  const content = scoreContentQuality(input.bodyText, input.phrases);
  const score = computeOverallScore(title, description, content);

  return {
    score,
    title,
    description,
    content,
  };
}
