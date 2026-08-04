import { parseHttpUrl } from "../crawler/url";

function prepareSiteLabel(raw: string): string {
  const trimmed = raw.trim().replace(/^--+>\s*/, "");
  if (trimmed === "") {
    return "";
  }

  if (/^https?:\/[^/]/i.test(trimmed)) {
    return trimmed.replace(/^(https?:)\/(?!\/)/i, "$1//");
  }

  return /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
}

function isValidProjectHost(hostname: string): boolean {
  return hostname.includes(".");
}

export function normalizeSiteLabel(raw: string): string | null {
  const prepared = prepareSiteLabel(raw);
  if (prepared === "") {
    return null;
  }

  const parsed = parseHttpUrl(prepared);
  if (!parsed || !isValidProjectHost(parsed.hostname)) {
    return null;
  }

  parsed.hash = "";

  if (parsed.pathname !== "/" && parsed.pathname.endsWith("/")) {
    parsed.pathname = parsed.pathname.replace(/\/+$/, "");
  }

  return parsed.href;
}

export function labelFromSiteUrl(siteUrl: string): string {
  try {
    const url = new URL(siteUrl);
    return url.hostname + (url.pathname !== "/" ? url.pathname : "");
  } catch {
    return siteUrl;
  }
}
