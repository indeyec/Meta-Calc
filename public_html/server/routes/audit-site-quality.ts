import type { IncomingMessage, ServerResponse } from "node:http";
import { auditSiteQuality } from "../audit/site-quality-audit";
import {
  parsePhrasesWithFrequencyInput,
  parseSiteUrl,
} from "../audit/parse-input";
import { discoverUrls } from "../crawler/discover";
import { fetchPagesMeta } from "../crawler/fetch-meta";
import { loadConfig } from "../config";
import { readJsonBody } from "../http/read-json-body";

type AuditSiteQualityRequestBody = {
  siteUrl?: unknown;
  phrases?: unknown;
  maxPages?: unknown;
};

function sendJson(res: ServerResponse, status: number, payload: unknown): void {
  res.statusCode = status;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.end(JSON.stringify(payload));
}

export async function handleAuditSiteQuality(
  req: IncomingMessage,
  res: ServerResponse,
): Promise<void> {
  if (req.method !== "POST") {
    sendJson(res, 405, { error: "Method Not Allowed" });
    return;
  }

  let body: AuditSiteQualityRequestBody;
  try {
    body = await readJsonBody<AuditSiteQualityRequestBody>(req);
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

  const phrases = parsePhrasesWithFrequencyInput(body.phrases);
  if (!phrases) {
    sendJson(res, 400, {
      error:
        "Field 'phrases' must be a non-empty array of { phrase, frequency }",
    });
    return;
  }

  const config = loadConfig();
  let maxPages = config.crawlMaxPages;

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

  const discovered = await discoverUrls(siteUrl, { maxPages });
  if (discovered.urls.length === 0) {
    sendJson(res, 400, { error: "No pages found on site" });
    return;
  }

  const fetched = await fetchPagesMeta(discovered.urls);
  const pages = fetched.pages
    .filter((page) => page.error === null)
    .map((page) => ({
      url: page.url,
      title: page.title,
      description: page.description,
      h1: page.h1,
      bodyText: page.bodyText,
    }));

  if (pages.length === 0) {
    sendJson(res, 400, { error: "Failed to fetch meta from any page" });
    return;
  }

  const result = auditSiteQuality(siteUrl, pages, phrases);
  sendJson(res, 200, result);
}
