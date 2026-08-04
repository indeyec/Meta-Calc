import { createReadStream, existsSync, statSync } from "node:fs";
import { extname, join, resolve } from "node:path";
import type { IncomingMessage, ServerResponse } from "node:http";

const MIME_TYPES: Record<string, string> = {
  ".html": "text/html; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".ico": "image/x-icon",
  ".woff": "font/woff",
  ".woff2": "font/woff2",
  ".txt": "text/plain; charset=utf-8",
};

function resolveSafeFile(staticDir: string, pathname: string): string | null {
  const decoded = decodeURIComponent(pathname);
  const relativePath = decoded === "/" ? "index.html" : decoded.replace(/^\/+/, "");
  if (relativePath.includes("..")) {
    return null;
  }

  const absoluteStaticDir = resolve(staticDir);
  const candidate = resolve(absoluteStaticDir, relativePath);
  if (!candidate.startsWith(absoluteStaticDir)) {
    return null;
  }

  return candidate;
}

function getContentType(filePath: string): string {
  return MIME_TYPES[extname(filePath).toLowerCase()] ?? "application/octet-stream";
}

function sendFile(
  res: ServerResponse,
  filePath: string,
  headOnly: boolean,
): void {
  const stats = statSync(filePath);
  res.statusCode = 200;
  res.setHeader("Content-Type", getContentType(filePath));
  res.setHeader("Content-Length", stats.size);

  if (headOnly) {
    res.end();
    return;
  }

  createReadStream(filePath).pipe(res);
}

export function tryServeStatic(
  req: IncomingMessage,
  res: ServerResponse,
  staticDir: string,
): boolean {
  const method = req.method ?? "GET";
  if (method !== "GET" && method !== "HEAD") {
    return false;
  }

  const pathname = new URL(req.url ?? "/", "http://localhost").pathname;
  if (pathname.startsWith("/api/")) {
    return false;
  }

  const filePath = resolveSafeFile(staticDir, pathname);
  if (filePath && existsSync(filePath) && statSync(filePath).isFile()) {
    sendFile(res, filePath, method === "HEAD");
    return true;
  }

  const indexPath = join(resolve(staticDir), "index.html");
  if (existsSync(indexPath)) {
    sendFile(res, indexPath, method === "HEAD");
    return true;
  }

  return false;
}
