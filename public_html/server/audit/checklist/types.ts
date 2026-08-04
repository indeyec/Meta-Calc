import type { FetchedPageMeta } from "../../crawler/meta-types";
import type { ParsedHtmlDetails } from "../../crawler/parse-html";

export type FetchHeaders = Record<string, string>;

export type SiteSnapshotPage = FetchedPageMeta & {
  html: string;
  details: ParsedHtmlDetails;
  responseTimeMs: number | null;
};

export type SiteSnapshot = {
  siteUrl: string;
  origin: string;
  homepage: SiteSnapshotPage | null;
  pages: SiteSnapshotPage[];
  discoveredUrls: string[];
  robotsTxt: { exists: boolean; content: string; error: string | null };
  sitemap: {
    exists: boolean;
    urls: string[];
    nestedSitemaps: string[];
    lastmods: string[];
    hasRecentLastmod: boolean;
    error: string | null;
  };
  headers: FetchHeaders;
  httpRedirect: {
    httpUrl: string;
    httpsUrl: string;
    redirectsToHttps: boolean;
    status: number | null;
  };
  wwwRedirect: {
    hasWww: boolean;
    hasNonWww: boolean;
    consistent: boolean;
  };
  brokenLinks: string[];
  linkStatuses: Array<{ url: string; status: number | null; error: string | null }>;
};

export type CheckResult = {
  status: "pass" | "fail" | "warning";
  message?: string;
  affectedUrls?: string[];
};

export type CheckFn = (snapshot: SiteSnapshot) => CheckResult;
