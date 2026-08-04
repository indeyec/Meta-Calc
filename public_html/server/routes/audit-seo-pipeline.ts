import type { IncomingMessage, ServerResponse } from "node:http";
import type { PhraseWithFrequency } from "../../src/core/parse";
import { parseSiteUrl } from "../audit/parse-input";
import { CLUSTER_META_DEFAULT_MAX_PAGES } from "../audit/run-cluster-meta-audit";
import { runSeoPipeline } from "../audit/run-seo-pipeline";
import { loadConfig } from "../config";
import { readJsonBody } from "../http/read-json-body";

type SeoPipelineClusterBody = {
  name?: unknown;
  url?: unknown;
  phrases?: unknown;
};

type SeoPipelineRequestBody = {
  siteUrl?: unknown;
  clusters?: unknown;
  maxPages?: unknown;
};

function sendJson(res: ServerResponse, status: number, payload: unknown): void {
  res.statusCode = status;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.end(JSON.stringify(payload));
}

function parsePhraseList(value: unknown): PhraseWithFrequency[] | null {
  if (!Array.isArray(value)) {
    return null;
  }

  const phrases: PhraseWithFrequency[] = [];
  for (const item of value) {
    if (
      typeof item !== "object" ||
      item === null ||
      typeof (item as { phrase?: unknown }).phrase !== "string"
    ) {
      return null;
    }

    const phrase = (item as { phrase: string }).phrase.trim();
    if (!phrase) {
      return null;
    }

    const frequencyValue = (item as { frequency?: unknown }).frequency;
    let frequency: number | null = null;
    if (frequencyValue !== undefined && frequencyValue !== null) {
      if (typeof frequencyValue !== "number" || !Number.isFinite(frequencyValue)) {
        return null;
      }
      frequency = frequencyValue;
    }

    phrases.push({ phrase, frequency });
  }

  return phrases;
}

function parseClusters(value: unknown): SeoPipelineClusterBody[] | null {
  if (!Array.isArray(value) || value.length === 0) {
    return null;
  }

  const clusters: SeoPipelineClusterBody[] = [];
  for (const item of value) {
    if (typeof item !== "object" || item === null) {
      return null;
    }

    const name = (item as { name?: unknown }).name;
    if (typeof name !== "string" || name.trim() === "") {
      return null;
    }

    const urlValue = (item as { url?: unknown }).url;
    let url: string | null = null;
    if (urlValue !== undefined && urlValue !== null) {
      if (typeof urlValue !== "string" || urlValue.trim() === "") {
        return null;
      }
      url = urlValue.trim();
    }

    const phrases = parsePhraseList((item as { phrases?: unknown }).phrases);
    if (!phrases || phrases.length === 0) {
      return null;
    }

    clusters.push({ name: name.trim(), url, phrases });
  }

  return clusters;
}

export async function handleAuditSeoPipeline(
  req: IncomingMessage,
  res: ServerResponse,
): Promise<void> {
  if (req.method !== "POST") {
    sendJson(res, 405, { error: "Method Not Allowed" });
    return;
  }

  let body: SeoPipelineRequestBody;
  try {
    body = await readJsonBody<SeoPipelineRequestBody>(req);
  } catch {
    sendJson(res, 400, { error: "Invalid JSON body" });
    return;
  }

  const siteUrl = parseSiteUrl(body.siteUrl);
  if (!siteUrl) {
    sendJson(res, 400, {
      error: "Field 'siteUrl' must be a non-empty string",
    });
    return;
  }

  const clusters = parseClusters(body.clusters);
  if (!clusters) {
    sendJson(res, 400, {
      error:
        "Field 'clusters' must be a non-empty array of { name, url?, phrases[] }",
    });
    return;
  }

  const config = loadConfig();
  let maxPages = Math.min(CLUSTER_META_DEFAULT_MAX_PAGES, config.crawlMaxPages);

  if (body.maxPages !== undefined) {
    if (
      typeof body.maxPages !== "number" ||
      !Number.isInteger(body.maxPages) ||
      body.maxPages < 1
    ) {
      sendJson(res, 400, { error: "Field 'maxPages' must be a positive integer" });
      return;
    }
    maxPages = Math.min(body.maxPages, config.crawlMaxPages);
  }

  try {
    const result = await runSeoPipeline({
      siteUrl,
      clusters: clusters.map((cluster) => ({
        name: cluster.name as string,
        url: (cluster.url as string | null) ?? null,
        phrases: cluster.phrases as PhraseWithFrequency[],
      })),
      maxPages,
    });
    sendJson(res, 200, result);
  } catch (error: unknown) {
    const message =
      error instanceof Error ? error.message : "SEO pipeline failed";
    sendJson(res, 400, { error: message });
  }
}
