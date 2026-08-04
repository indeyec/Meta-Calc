import type { Fetcher } from "../../crawler/types";

export type MarkdownMirrorResult = {
  pageUrl: string;
  mirrorUrl: string | null;
  found: boolean;
};

export function markdownMirrorCandidates(pageUrl: string): string[] {
  try {
    const parsed = new URL(pageUrl);
    const candidates: string[] = [];
    const pathname = parsed.pathname;

    if (pathname === "/" || pathname === "") {
      candidates.push(`${parsed.origin}/index.md`);
    } else {
      const trimmed = pathname.replace(/\/$/, "");
      candidates.push(`${parsed.origin}${trimmed}.md`);
      if (pathname.endsWith("/")) {
        candidates.push(`${parsed.origin}${pathname}index.md`);
      }
    }

    return [...new Set(candidates)];
  } catch {
    return [];
  }
}

function looksLikeMarkdown(text: string): boolean {
  const trimmed = text.trim();
  if (trimmed.length < 40) {
    return false;
  }
  if (/^\s*</.test(trimmed)) {
    return false;
  }
  return /^#\s/m.test(trimmed) || trimmed.includes("\n\n");
}

async function fetchMirrorText(
  fetcher: Fetcher,
  url: string,
): Promise<{ ok: boolean; status: number; text: string } | null> {
  try {
    const response = await fetcher(url);
    const text = await response.text();
    return { ok: response.ok, status: response.status, text };
  } catch {
    return null;
  }
}

export async function probeMarkdownMirrors(
  fetcher: Fetcher,
  pageUrls: string[],
): Promise<MarkdownMirrorResult[]> {
  const results: MarkdownMirrorResult[] = [];

  for (const pageUrl of pageUrls) {
    let mirrorUrl: string | null = null;

    for (const candidate of markdownMirrorCandidates(pageUrl)) {
      const response = await fetchMirrorText(fetcher, candidate);
      if (
        response?.ok &&
        response.status === 200 &&
        looksLikeMarkdown(response.text)
      ) {
        mirrorUrl = candidate;
        break;
      }
    }

    results.push({
      pageUrl,
      mirrorUrl,
      found: mirrorUrl !== null,
    });
  }

  return results;
}
