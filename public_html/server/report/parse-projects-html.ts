import type { ReportProject } from "../../shared/report/types";
import { labelFromSiteUrl, normalizeSiteLabel } from "./normalize-site-label";

const PROJECT_ITEM_PATTERN =
  /<div[^>]*class="[^"]*\bprojects__item\b[^"]*"[^>]*>([\s\S]*?)<\/div>/gi;

const PROJECT_LINK_PATTERN =
  /<a[^>]*href="([^"]*)"[^>]*>([\s\S]*?)<\/a>/i;

function decodeHtmlEntities(value: string): string {
  return value
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'");
}

function stripHtml(value: string): string {
  const withoutComments = value.replace(/<!--[\s\S]*?-->/g, "");
  return decodeHtmlEntities(withoutComments.replace(/<[^>]+>/g, "").trim());
}

function cleanProjectLabel(label: string): string {
  return label.replace(/^--+>/, "").trim();
}

export function parseProjectsHtml(html: string): ReportProject[] {
  const projects: ReportProject[] = [];
  const seen = new Set<string>();

  for (const match of html.matchAll(PROJECT_ITEM_PATTERN)) {
    const block = match[1] ?? "";
    const linkMatch = block.match(PROJECT_LINK_PATTERN);
    if (!linkMatch) {
      continue;
    }

    const projectPath = linkMatch[1]?.trim() ?? "";
    const label = cleanProjectLabel(stripHtml(linkMatch[2] ?? ""));
    if (label === "") {
      continue;
    }

    const siteUrl = normalizeSiteLabel(label);
    if (!siteUrl) {
      console.warn(`[report] skipped invalid project label: ${label}`);
      continue;
    }

    if (seen.has(siteUrl)) {
      continue;
    }

    seen.add(siteUrl);
    projects.push({
      siteUrl,
      label: label || labelFromSiteUrl(siteUrl),
      projectPath: projectPath || undefined,
    });
  }

  return projects;
}
