import type { IncomingMessage, ServerResponse } from "node:http";
import { fetchPagesMeta } from "../crawler/fetch-meta";
import { readJsonBody } from "../http/read-json-body";
import { loadConfig } from "../config";

type MetaRequestBody = {
  urls?: unknown;
};

function sendJson(res: ServerResponse, status: number, payload: unknown): void {
  res.statusCode = status;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.end(JSON.stringify(payload));
}

function parseUrls(value: unknown): string[] | null {
  if (!Array.isArray(value) || value.length === 0) {
    return null;
  }

  const urls: string[] = [];
  for (const item of value) {
    if (typeof item !== "string" || item.trim() === "") {
      return null;
    }
    urls.push(item.trim());
  }

  return urls;
}

export async function handleCrawlMeta(
  req: IncomingMessage,
  res: ServerResponse,
): Promise<void> {
  if (req.method !== "POST") {
    sendJson(res, 405, { error: "Method Not Allowed" });
    return;
  }

  let body: MetaRequestBody;
  try {
    body = await readJsonBody<MetaRequestBody>(req);
  } catch {
    sendJson(res, 400, { error: "Invalid JSON body" });
    return;
  }

  const urls = parseUrls(body.urls);
  if (!urls) {
    sendJson(res, 400, { error: "Field 'urls' must be a non-empty array of strings" });
    return;
  }

  const config = loadConfig();
  if (urls.length > config.crawlMaxPages) {
    sendJson(res, 400, {
      error: `Field 'urls' exceeds limit of ${config.crawlMaxPages}`,
    });
    return;
  }

  const result = await fetchPagesMeta(urls);
  sendJson(res, 200, result);
}
