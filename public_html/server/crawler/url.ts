const SKIP_EXTENSIONS = new Set([
  ".jpg",
  ".jpeg",
  ".png",
  ".gif",
  ".webp",
  ".svg",
  ".ico",
  ".css",
  ".js",
  ".mjs",
  ".map",
  ".pdf",
  ".zip",
  ".rar",
  ".7z",
  ".mp3",
  ".mp4",
  ".avi",
  ".woff",
  ".woff2",
  ".ttf",
  ".eot",
]);

export function parseHttpUrl(raw: string): URL | null {
  try {
    const url = new URL(raw);
    if (url.protocol !== "http:" && url.protocol !== "https:") {
      return null;
    }
    return url;
  } catch {
    return null;
  }
}

export function getOrigin(url: URL): string {
  return url.origin;
}

export function normalizePageUrl(raw: string, base?: string): string | null {
  const resolved = base ? resolveUrl(raw, base) : parseHttpUrl(raw);
  if (!resolved) {
    return null;
  }

  resolved.hash = "";

  if (resolved.pathname !== "/" && resolved.pathname.endsWith("/")) {
    resolved.pathname = resolved.pathname.replace(/\/+$/, "");
  }

  if (shouldSkipUrl(resolved)) {
    return null;
  }

  return resolved.href;
}

export function isSameOrigin(url: URL, origin: string): boolean {
  return url.origin === origin;
}

function resolveUrl(raw: string, base: string): URL | null {
  try {
    return new URL(raw, base);
  } catch {
    return null;
  }
}

function shouldSkipUrl(url: URL): boolean {
  const protocol = url.protocol;
  if (protocol !== "http:" && protocol !== "https:") {
    return true;
  }

  const pathname = url.pathname.toLowerCase();
  const extension = pathname.includes(".")
    ? pathname.slice(pathname.lastIndexOf("."))
    : "";

  return SKIP_EXTENSIONS.has(extension);
}
