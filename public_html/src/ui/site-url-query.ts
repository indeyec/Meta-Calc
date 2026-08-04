export function normalizeSiteUrlForComparison(siteUrl: string): string {
  const trimmed = siteUrl.trim();
  if (trimmed === "") {
    return "";
  }

  try {
    const url = new URL(/^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`);
    url.hash = "";
    url.hostname = url.hostname.toLowerCase();

    if (url.pathname !== "/" && url.pathname.endsWith("/")) {
      url.pathname = url.pathname.replace(/\/+$/, "");
    }

    return url.href;
  } catch {
    return trimmed.toLowerCase();
  }
}

export function getSiteUrlFromQuery(): string | null {
  const params = new URLSearchParams(window.location.search);
  const url = params.get("url")?.trim();
  return url || null;
}

export function applySiteUrlFromQuery(
  container: HTMLElement,
  selector: string,
): string | null {
  const url = getSiteUrlFromQuery();
  if (!url) {
    return null;
  }

  const input = container.querySelector<HTMLInputElement>(selector);
  if (input) {
    input.value = url;
  }

  return url;
}

export function buildToolHref(toolHref: string, siteUrl: string, withSiteUrl: boolean): string {
  if (!withSiteUrl) {
    return toolHref;
  }

  const separator = toolHref.includes("?") ? "&" : "?";
  return `${toolHref}${separator}url=${encodeURIComponent(siteUrl)}`;
}
