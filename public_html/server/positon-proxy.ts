import { request as httpRequest } from "node:http";
import type { IncomingMessage, ServerResponse } from "node:http";

export const POSITON_MOUNT_PATH = "/positon";

export type PositonProxyOptions = {
  upstreamUrl: string;
};

function stripHopByHopHeaders(headers: IncomingMessage["headers"]): Record<string, string | string[]> {
  const result: Record<string, string | string[]> = {};
  for (const [key, value] of Object.entries(headers)) {
    if (value === undefined) {
      continue;
    }
    const lower = key.toLowerCase();
    if (lower === "host" || lower === "connection" || lower === "content-length") {
      continue;
    }
    result[key] = value;
  }
  return result;
}

export function shouldProxyToPositon(pathname: string): boolean {
  return (
    pathname === POSITON_MOUNT_PATH ||
    pathname.startsWith(`${POSITON_MOUNT_PATH}/`)
  );
}

export function redirectPositonTrailingSlash(
  pathname: string,
  res: ServerResponse,
): boolean {
  if (pathname !== POSITON_MOUNT_PATH) {
    return false;
  }

  res.statusCode = 308;
  res.setHeader("Location", `${POSITON_MOUNT_PATH}/`);
  res.end();
  return true;
}

export function proxyToPositon(
  req: IncomingMessage,
  res: ServerResponse,
  options: PositonProxyOptions,
): void {
  const requestUrl = new URL(req.url ?? "/", "http://localhost");
  const stripped =
    requestUrl.pathname.slice(POSITON_MOUNT_PATH.length) || "/";
  const target = new URL(`${stripped}${requestUrl.search}`, options.upstreamUrl);

  const proxyReq = httpRequest(
    target,
    {
      method: req.method,
      headers: stripHopByHopHeaders(req.headers),
    },
    (proxyRes) => {
      res.writeHead(proxyRes.statusCode ?? 502, proxyRes.headers);
      proxyRes.pipe(res);
    },
  );

  proxyReq.on("error", (error: unknown) => {
    console.error("Positon proxy error:", error);
    if (!res.headersSent) {
      res.statusCode = 502;
      res.setHeader("Content-Type", "text/plain; charset=utf-8");
      res.end("Positon service unavailable");
    }
  });

  req.pipe(proxyReq);
}
