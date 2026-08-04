import { describe, expect, it } from "vitest";
import {
  markdownMirrorCandidates,
  probeMarkdownMirrors,
} from "./markdown-mirrors";

describe("markdown-mirrors", () => {
  it("builds candidate URLs for homepage and inner pages", () => {
    expect(markdownMirrorCandidates("https://example.com/")).toEqual([
      "https://example.com/index.md",
    ]);
    expect(markdownMirrorCandidates("https://example.com/about")).toEqual([
      "https://example.com/about.md",
    ]);
    expect(markdownMirrorCandidates("https://example.com/about/")).toEqual([
      "https://example.com/about.md",
      "https://example.com/about/index.md",
    ]);
  });

  it("probes markdown mirrors via fetcher", async () => {
    const fetcher = async (url: string) => {
      if (url === "https://example.com/about.md") {
        return {
          ok: true,
          status: 200,
          contentType: "text/markdown",
          text: async () => "# About\n\nLong enough markdown body for mirror check.",
        };
      }
      return {
        ok: false,
        status: 404,
        contentType: "text/html",
        text: async () => "not found",
      };
    };

    const results = await probeMarkdownMirrors(fetcher, [
      "https://example.com/",
      "https://example.com/about",
    ]);

    expect(results).toEqual([
      { pageUrl: "https://example.com/", mirrorUrl: null, found: false },
      {
        pageUrl: "https://example.com/about",
        mirrorUrl: "https://example.com/about.md",
        found: true,
      },
    ]);
  });
});
