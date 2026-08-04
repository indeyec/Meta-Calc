import type { IncomingMessage, ServerResponse } from "node:http";
import { DEFAULT_MAX_PAGES, discoverUrls } from "../crawler/discover";
import { readJsonBody } from "../http/read-json-body";
import { loadConfig } from "../config";

type DiscoverRequestBody = {
  url?: unknown;
  maxPages?: unknown;
};

function sendJson(res: ServerResponse, status: number, payload: unknown): void {
  res.statusCode = status;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.end(JSON.stringify(payload));
}

export async function handleCrawlDiscover(
  req: IncomingMessage,
  res: ServerResponse,
): Promise<void> {
  if (req.method !== "POST") {
    sendJson(res, 405, { error: "Method Not Allowed" });
    return;
  }

  let body: DiscoverRequestBody;
  try {
    body = await readJsonBody<DiscoverRequestBody>(req);
  } catch {
    sendJson(res, 400, { error: "Invalid JSON body" });
    return;
  }

  if (typeof body.url !== "string" || body.url.trim() === "") {
    sendJson(res, 400, { error: "Field 'url' is required" });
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

  try {
    const result = await discoverUrls(body.url.trim(), { maxPages });
    sendJson(res, 200, result);
  } catch (error: unknown) {
    const message =
      error instanceof Error ? error.message : "Failed to discover URLs";
    sendJson(res, 400, { error: message });
  }
}

export { DEFAULT_MAX_PAGES };
