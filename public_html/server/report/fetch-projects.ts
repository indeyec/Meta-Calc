import type { ReportProject } from "../../shared/report/types";
import { parseProjectsHtml } from "./parse-projects-html";

export const DEFAULT_REPORT_PROJECTS_URL = "http://report.avroraweb.beget.tech/";
export const ALLOWED_REPORT_HOST = "report.avroraweb.beget.tech";

export type ReportFetcher = (url: string) => Promise<{
  ok: boolean;
  status: number;
  contentType: string;
  text: () => Promise<string>;
}>;

const defaultFetcher: ReportFetcher = async (url) => {
  const response = await fetch(url, {
    redirect: "follow",
    headers: {
      "User-Agent": "metaCalkulator/1.0 (+https://github.com/meta-calkulator)",
    },
    signal: AbortSignal.timeout(12_000),
  });

  return {
    ok: response.ok,
    status: response.status,
    contentType: response.headers.get("content-type") ?? "",
    text: () => response.text(),
  };
};

export function assertAllowedReportUrl(sourceUrl: string): void {
  let parsed: URL;
  try {
    parsed = new URL(sourceUrl);
  } catch {
    throw new Error(`Invalid report source URL: ${sourceUrl}`);
  }

  if (parsed.hostname !== ALLOWED_REPORT_HOST) {
    throw new Error(`Report source host is not allowed: ${parsed.hostname}`);
  }
}

export async function fetchReportProjects(
  sourceUrl: string,
  fetcher: ReportFetcher = defaultFetcher,
): Promise<ReportProject[]> {
  assertAllowedReportUrl(sourceUrl);

  const response = await fetcher(sourceUrl);
  if (!response.ok) {
    throw new Error(`Failed to fetch report projects: HTTP ${response.status}`);
  }

  const html = await response.text();
  return parseProjectsHtml(html);
}
