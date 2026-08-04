export type PageMeta = {
  title: string;
  description: string;
  keywords: string;
  h1: string;
  bodyText: string;
};

export type FetchedPageMeta = PageMeta & {
  url: string;
  status: number | null;
  error: string | null;
};

export type FetchPagesMetaStats = {
  total: number;
  success: number;
  failed: number;
};

export type FetchPagesMetaResult = {
  pages: FetchedPageMeta[];
  stats: FetchPagesMetaStats;
};
