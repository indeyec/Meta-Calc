export type Intent = "commercial" | "informational" | "navigational";

const COMMERCIAL_MARKERS =
  /(?:^|[\s,.:;!?«"(-])(?:купить|заказать|цена|стоимость|недорого|дешев\w*|скидк\w*|доставк\w*|акци\w*|продаж\w*|каталог|магазин|оптом)/iu;

const INFORMATIONAL_MARKERS =
  /(?:^|[\s,.:;!?«"(-])(?:как|что\s+такое|почему|зачем|инструкци\w*|обзор|совет\w*|руководств\w*|виды|отличия|выбрать)/iu;

const NAVIGATIONAL_MARKERS =
  /(?:^|[\s,.:;!?«"(-])(?:официальн\w*|сайт|контакт\w*|вход|личн\w*\s+кабинет|регистраци\w*)/iu;

const URL_COMMERCIAL_PATTERN = /\/(?:catalog|shop|buy|cart|product|товар)/i;
const URL_INFORMATIONAL_PATTERN = /\/(?:blog|article|guide|how-|стать|совет)/i;
const URL_NAVIGATIONAL_PATTERN = /\/(?:contact|about|login|auth|вход|контакт)/i;

function scoreIntent(text: string): Record<Intent, number> {
  const normalized = text.toLocaleLowerCase();

  return {
    commercial: COMMERCIAL_MARKERS.test(normalized) ? 1 : 0,
    informational: INFORMATIONAL_MARKERS.test(normalized) ? 1 : 0,
    navigational: NAVIGATIONAL_MARKERS.test(normalized) ? 1 : 0,
  };
}

function pickIntent(scores: Record<Intent, number>): Intent {
  if (scores.navigational > 0) {
    return "navigational";
  }
  if (scores.commercial > 0) {
    return "commercial";
  }
  if (scores.informational > 0) {
    return "informational";
  }
  return "informational";
}

/**
 * Classifies search phrase intent using regex markers.
 */
export function classifyIntent(text: string): Intent {
  return pickIntent(scoreIntent(text));
}

function extractPathname(url: string): string {
  try {
    return new URL(url).pathname;
  } catch {
    return url;
  }
}

/**
 * Classifies page intent from URL path and meta fields.
 */
export function classifyPageIntent(
  url: string,
  meta: { title: string; description: string; h1: string },
): Intent {
  const pathname = extractPathname(url);

  if (URL_NAVIGATIONAL_PATTERN.test(pathname)) {
    return "navigational";
  }
  if (URL_INFORMATIONAL_PATTERN.test(pathname)) {
    return "informational";
  }
  if (URL_COMMERCIAL_PATTERN.test(pathname)) {
    return "commercial";
  }

  const combined = `${meta.title} ${meta.description} ${meta.h1}`;
  return pickIntent(scoreIntent(combined));
}

export function intentsMatch(left: Intent, right: Intent): boolean {
  return left === right;
}
