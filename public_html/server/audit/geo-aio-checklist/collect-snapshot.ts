import { collectSiteSnapshot } from "../checklist/collect-site-snapshot";
import type { Fetcher } from "../../crawler/types";
import { getOrigin, parseHttpUrl } from "../../crawler/url";
import { probeMarkdownMirrors } from "./markdown-mirrors";
import type { AiDataJsonInfo, GeoAioSnapshot, LlmsTxtInfo } from "./types";

async function fetchText(
  fetcher: Fetcher,
  url: string,
): Promise<{ status: number; text: string; ok: boolean } | null> {
  try {
    const response = await fetcher(url);
    const text = await response.text();
    return { status: response.status, text, ok: response.ok };
  } catch {
    return null;
  }
}

function analyzeLlmsTxt(content: string): Omit<LlmsTxtInfo, "exists" | "content" | "error"> {
  const hasHeading = /^#\s+.+/m.test(content);
  const hasDescription = content.replace(/^#.*$/m, "").trim().length > 20;
  const hasLinks = /\[[^\]]+\]\([^)]+\)/.test(content);
  const hasSections = /^##\s+.+/m.test(content);
  const hasFullLink = /llms-full\.txt/i.test(content);
  return { hasHeading, hasDescription, hasLinks, hasSections, hasFullLink };
}

function analyzeAiDataJson(text: string): Omit<AiDataJsonInfo, "exists" | "error"> {
  try {
    const data = JSON.parse(text) as Record<string, unknown>;
    const required = ["name", "description", "services", "contacts", "faq"];
    const fields = required.filter((field) => data[field] !== undefined && data[field] !== null);
    return {
      valid: fields.length === required.length,
      fields,
    };
  } catch {
    return { valid: false, fields: [] };
  }
}

async function loadLlmsTxt(fetcher: Fetcher, origin: string): Promise<LlmsTxtInfo> {
  const url = `${origin}/llms.txt`;
  const result = await fetchText(fetcher, url);
  if (!result || result.status === 404) {
    return {
      exists: false,
      content: "",
      hasHeading: false,
      hasDescription: false,
      hasLinks: false,
      hasSections: false,
      hasFullLink: false,
      error: result ? `HTTP ${result.status}` : "Не удалось загрузить",
    };
  }
  if (!result.ok) {
    return {
      exists: false,
      content: result.text,
      hasHeading: false,
      hasDescription: false,
      hasLinks: false,
      hasSections: false,
      hasFullLink: false,
      error: `HTTP ${result.status}`,
    };
  }
  const analysis = analyzeLlmsTxt(result.text);
  return {
    exists: true,
    content: result.text,
    error: null,
    ...analysis,
  };
}

async function loadAiDataJson(fetcher: Fetcher, origin: string): Promise<AiDataJsonInfo> {
  const url = `${origin}/ai-data.json`;
  const result = await fetchText(fetcher, url);
  if (!result || result.status === 404) {
    return {
      exists: false,
      valid: false,
      fields: [],
      error: result ? `HTTP ${result.status}` : "Не удалось загрузить",
    };
  }
  if (!result.ok) {
    return {
      exists: false,
      valid: false,
      fields: [],
      error: `HTTP ${result.status}`,
    };
  }
  const analysis = analyzeAiDataJson(result.text);
  return {
    exists: true,
    error: null,
    ...analysis,
  };
}

export type CollectGeoAioOptions = {
  fetcher?: Fetcher;
  maxPages?: number;
};

export async function collectGeoAioSnapshot(
  siteUrl: string,
  options: CollectGeoAioOptions = {},
): Promise<GeoAioSnapshot> {
  const snapshot = await collectSiteSnapshot(siteUrl, {
    fetcher: options.fetcher,
    maxPages: options.maxPages ?? 10,
  });

  const parsed = parseHttpUrl(siteUrl);
  const origin = parsed ? getOrigin(parsed) : snapshot.origin;

  const fetcher =
    options.fetcher ??
    (async (url: string) => {
      const response = await fetch(url, {
        redirect: "follow",
        headers: {
          "user-agent": "metaCalkulator/1.0 (+https://github.com/meta-calkulator)",
        },
      });
      return {
        ok: response.ok,
        status: response.status,
        contentType: response.headers.get("content-type") ?? "",
        text: () => response.text(),
      };
    });

  const [llmsTxt, aiDataJson] = await Promise.all([
    loadLlmsTxt(fetcher, origin),
    loadAiDataJson(fetcher, origin),
  ]);

  const pageUrls = snapshot.pages.map((page) => page.url);
  const markdownMirrors = await probeMarkdownMirrors(fetcher, pageUrls);

  return {
    ...snapshot,
    llmsTxt,
    aiDataJson,
    markdownMirrors,
    pagesChecked: snapshot.pages.length,
  };
}
