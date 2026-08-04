import type { ServerResponse } from "node:http";

export function applyCorsHeaders(
  res: ServerResponse,
  origin: string | undefined,
): void {
  if (!origin) {
    return;
  }

  res.setHeader("Access-Control-Allow-Origin", origin);
  res.setHeader("Vary", "Origin");
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");
}
