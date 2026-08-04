export type FetchResult = {
  ok: boolean;
  status: number;
  contentType: string;
  text: () => Promise<string>;
};

export type Fetcher = (url: string) => Promise<FetchResult>;

export type DiscoverOptions = {
  maxPages?: number;
  fetcher?: Fetcher;
  /** Не обходить сайт BFS — только sitemap/robots (быстрее для подбора URL). */
  sitemapOnly?: boolean;
};

export type DiscoverStats = {
  fromSitemap: number;
  fromBfs: number;
  total: number;
};

export type DiscoverResult = {
  startUrl: string;
  origin: string;
  urls: string[];
  stats: DiscoverStats;
};

export type {
  FetchedPageMeta,
  FetchPagesMetaResult,
  FetchPagesMetaStats,
  PageMeta,
} from "./meta-types";
