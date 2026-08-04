import { classifyIntent, classifyPageIntent, intentsMatch } from "./intent";
import {
  buildCooccurrenceIndex,
  getLsiTerms,
  type CooccurrenceIndex,
} from "./lsi";
import {
  getPhraseMarks,
  parseKeywordsText,
  phraseMatchesInText,
  phraseMatchesKeyword,
} from "./matchers";
import { stemRussian } from "./stem/russian";
import { tokenizeWords } from "./tokenize";

export type PageContext = {
  url: string;
  title: string;
  description: string;
  keywords: string;
  h1: string;
  bodySnippet?: string;
};

export type RelevanceReason = "lemma" | "lsi" | "intent";

export type RelevanceResult = {
  relevant: boolean;
  reasons: RelevanceReason[];
};

const TOPICAL_STOP_STEMS = new Set(
  [
    "как",
    "что",
    "купить",
    "заказать",
    "цена",
    "сайт",
    "контакт",
    "выбрать",
    "официальн",
  ].map((word) => stemRussian(word)),
);

function extractPathname(url: string): string {
  try {
    return new URL(url).pathname;
  } catch {
    return url;
  }
}

function hasTopicalStemOverlap(phrase: string, page: PageContext): boolean {
  const phraseStems = tokenizeWords(phrase)
    .map((token) => stemRussian(token))
    .filter((stem) => stem.length >= 3 && !TOPICAL_STOP_STEMS.has(stem));

  if (phraseStems.length === 0) {
    return false;
  }

  const pageText = `${extractPathname(page.url)} ${page.title} ${page.description} ${page.h1}`;
  const pageStems = new Set(
    tokenizeWords(pageText).map((token) => stemRussian(token)),
  );

  return phraseStems.some((stem) => pageStems.has(stem));
}

function intentRelevanceApplies(
  phraseIntent: ReturnType<typeof classifyIntent>,
  page: PageContext,
  phrase: string,
): boolean {
  if (phraseIntent !== "informational") {
    return true;
  }

  return hasTopicalStemOverlap(phrase, page);
}

/**
 * Determines whether a phrase is relevant to a page via lemmas, LSI, or intent.
 */
export function isPhraseRelevantToPage(
  phrase: string,
  page: PageContext,
  allPhrases: string[],
  lsiIndex?: CooccurrenceIndex,
): RelevanceResult {
  const reasons: RelevanceReason[] = [];
  const metaText = [page.title, page.description, page.h1, page.bodySnippet ?? ""].join(
    " ",
  );

  const marks = getPhraseMarks(phrase, page.title, page.description);
  const inKeywords = phraseMatchesKeyword(
    phrase,
    parseKeywordsText(page.keywords),
  );
  const inH1 = phraseMatchesInText(page.h1, phrase);
  const inBody = page.bodySnippet
    ? phraseMatchesInText(page.bodySnippet, phrase)
    : false;

  if (marks.title || marks.description || inKeywords || inH1 || inBody) {
    reasons.push("lemma");
  }

  const index = lsiIndex ?? buildCooccurrenceIndex(allPhrases);
  const lsiTerms = getLsiTerms(phrase, index, allPhrases);
  if (lsiTerms.some((term) => phraseMatchesInText(metaText, term))) {
    reasons.push("lsi");
  }

  const phraseIntent = classifyIntent(phrase);
  const pageIntent = classifyPageIntent(page.url, {
    title: page.title,
    description: page.description,
    h1: page.h1,
  });

  if (
    intentsMatch(phraseIntent, pageIntent) &&
    intentRelevanceApplies(phraseIntent, page, phrase)
  ) {
    reasons.push("intent");
  }

  return {
    relevant: reasons.length > 0,
    reasons,
  };
}
