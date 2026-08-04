const YANDEX_GOOGLE = /yandex|google/i;

export function isYandexOrGoogleSearcher(searcher: string): boolean {
  return YANDEX_GOOGLE.test(searcher);
}

export function filterYandexGoogleSearchers(searchers: string[]): Array<{
  index: number;
  name: string;
}> {
  return searchers
    .map((name, index) => ({ index, name }))
    .filter(({ name }) => isYandexOrGoogleSearcher(name));
}

export function projectHasYandexGoogle(searchers: string[]): boolean {
  return filterYandexGoogleSearchers(searchers).length > 0;
}
