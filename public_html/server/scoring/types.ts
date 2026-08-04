export const TITLE_WEIGHT = 0.9;
export const DESCRIPTION_WEIGHT = 0.1;

export type ScoringPageInput = {
  url: string;
  title: string;
  description: string;
  keywords?: string;
};

export type PhraseScoreMarks = {
  title: boolean;
  description: boolean;
  keywords: boolean;
};

export type PhraseScore = {
  text: string;
  marks: PhraseScoreMarks;
  score: number;
};

export type PageCoverage = {
  title: number;
  description: number;
  keywords: number;
};

export type PageScoreResult = {
  url: string;
  score: number;
  coverage: PageCoverage;
  phrases: PhraseScore[];
};

export type ScoreSummary = {
  averageScore: number;
  phraseCount: number;
  pageCount: number;
};

export type ScorePagesResult = {
  pages: PageScoreResult[];
  summary: ScoreSummary;
};
