import { buildToolHref } from "./site-url-query";
import { findOrSelectProjectBySiteUrl } from "./workspace-store";

export type ReportToolId =
  | "home"
  | "wordstat-minusovka"
  | "checklist"
  | "geo-aio-checklist"
  | "site-audit"
  | "cluster-meta"
  | "internal-links";

export type ReportToolLink = {
  id: ReportToolId;
  label: string;
  href: string;
  withSiteUrl: boolean;
};

export const REPORT_TOOL_LINKS: ReportToolLink[] = [
  { id: "home", label: "Meta Calculator", href: "/", withSiteUrl: true },
  {
    id: "wordstat-minusovka",
    label: "Минусовка Вордстат",
    href: "/wordstat-minusovka",
    withSiteUrl: false,
  },
  { id: "checklist", label: "SEO-чеклист", href: "/checklist", withSiteUrl: true },
  {
    id: "geo-aio-checklist",
    label: "GEO / AIO-аудит",
    href: "/geo-aio-checklist",
    withSiteUrl: true,
  },
  { id: "site-audit", label: "Аудит сайта", href: "/site-audit", withSiteUrl: true },
  {
    id: "cluster-meta",
    label: "Meta по кластерам",
    href: "/cluster-meta",
    withSiteUrl: true,
  },
  {
    id: "internal-links",
    label: "PageRank и перелинковка",
    href: "/internal-links",
    withSiteUrl: true,
  },
];

export function buildToolNavigation(siteUrl: string, toolId: ReportToolId): string {
  const tool = REPORT_TOOL_LINKS.find((item) => item.id === toolId);
  if (!tool) {
    throw new Error(`Unknown report tool: ${toolId}`);
  }

  return buildToolHref(tool.href, siteUrl, tool.withSiteUrl);
}

export function navigateToToolWithSite(siteUrl: string, toolId: ReportToolId): void {
  findOrSelectProjectBySiteUrl(siteUrl);
  window.location.assign(buildToolNavigation(siteUrl, toolId));
}
