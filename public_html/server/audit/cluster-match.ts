import type { ClusterBlock, ClusterUrlSuggestion } from "../../shared/cluster-meta/types";
import type { PhraseWithFrequency } from "../../src/core/parse";
import {
  getPhraseMarks,
  parseKeywordsText,
  phraseMatchesKeyword,
} from "../../src/core/matchers";
import { stemRussian } from "../../src/core/stem/russian";
import { tokenizeWords } from "../../src/core/tokenize";
import type { FetchedPageMeta } from "../crawler/meta-types";

export type ClusterPageScore = {
  score: number;
  matchedPhrasesCount: number;
};

export const CLUSTER_URL_MATCH_PHRASE_LIMIT = 20;

type PageMatchContext = {
  title: string;
  description: string;
  keywords: string[];
  stemSet: Set<string>;
};

function extractPathname(url: string): string {
  try {
    return new URL(url).pathname;
  } catch {
    return url;
  }
}

function toPageMatchContext(page: FetchedPageMeta): PageMatchContext {
  const title = page.title;
  const description = page.description;
  const h1 = page.h1;
  const bodySnippet = page.bodyText.slice(0, 500);
  const pathname = extractPathname(page.url);
  const searchableText = [title, description, h1, bodySnippet, pathname].join(" ");
  const stemSet = new Set(
    tokenizeWords(searchableText).map((token) => stemRussian(token)),
  );

  return {
    title,
    description,
    keywords: parseKeywordsText(page.keywords),
    stemSet,
  };
}

function phraseStemsMatchPage(phrase: string, stemSet: Set<string>): boolean {
  const phraseStems = tokenizeWords(phrase)
    .map((token) => stemRussian(token))
    .filter((stem) => stem.length >= 3);

  if (phraseStems.length === 0) {
    return false;
  }

  return phraseStems.every((stem) => stemSet.has(stem));
}

/** Fast lemma/path matching for URL suggestion — no LSI or intent per phrase. */
function isPhraseRelevantForClusterUrl(
  phrase: string,
  page: PageMatchContext,
): boolean {
  const marks = getPhraseMarks(phrase, page.title, page.description);
  if (marks.title || marks.description) {
    return true;
  }
  if (phraseMatchesKeyword(phrase, page.keywords)) {
    return true;
  }
  return phraseStemsMatchPage(phrase, page.stemSet);
}

function phraseWeight(frequency: number | null): number {
  return frequency ?? 1;
}

export function scoreClusterPage(
  cluster: ClusterBlock,
  page: FetchedPageMeta,
  pageContext = toPageMatchContext(page),
  phrases: PhraseWithFrequency[] = cluster.phrases,
): ClusterPageScore {
  let score = 0;
  let matchedPhrasesCount = 0;

  for (const { phrase, frequency } of phrases) {
    if (!isPhraseRelevantForClusterUrl(phrase, pageContext)) {
      continue;
    }

    matchedPhrasesCount += 1;
    score += phraseWeight(frequency);
  }

  return { score, matchedPhrasesCount };
}

export function matchClusterToPage(
  cluster: ClusterBlock,
  pages: FetchedPageMeta[],
): ClusterUrlSuggestion | null {
  const successfulPages = pages.filter((page) => page.error === null);
  if (successfulPages.length === 0) {
    return null;
  }

  const phrases = getTopPhrases(cluster.phrases, CLUSTER_URL_MATCH_PHRASE_LIMIT);
  const pageContexts = successfulPages.map((page) => ({
    page,
    context: toPageMatchContext(page),
  }));

  let bestPage: FetchedPageMeta | null = null;
  let bestScore: ClusterPageScore = { score: 0, matchedPhrasesCount: 0 };

  for (const { page, context } of pageContexts) {
    const pageScore = scoreClusterPage(cluster, page, context, phrases);
    if (
      pageScore.score > bestScore.score ||
      (pageScore.score === bestScore.score &&
        pageScore.matchedPhrasesCount > bestScore.matchedPhrasesCount)
    ) {
      bestPage = page;
      bestScore = pageScore;
    }
  }

  if (!bestPage || bestScore.matchedPhrasesCount === 0) {
    return null;
  }

  return {
    clusterName: cluster.name,
    suggestedUrl: bestPage.url,
    score: bestScore.score,
    matchedPhrasesCount: bestScore.matchedPhrasesCount,
  };
}

export function getTopPhrases(
  phrases: PhraseWithFrequency[],
  limit = 7,
): PhraseWithFrequency[] {
  return [...phrases]
    .sort((left, right) => (right.frequency ?? 0) - (left.frequency ?? 0))
    .slice(0, limit);
}
