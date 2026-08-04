import { describe, expect, it } from "vitest";
import { allAiCrawlersAllowed, analyzeAiCrawlers } from "./ai-robots";

describe("ai-robots", () => {
  it("detects blocked GPTBot", () => {
    const robots = `User-agent: GPTBot
Disallow: /

User-agent: *
Allow: /`;

    const statuses = analyzeAiCrawlers(robots);
    const gpt = statuses.find((item) => item.bot === "GPTBot");
    expect(gpt?.blocked).toBe(true);
    expect(allAiCrawlersAllowed(robots).allowed).toBe(false);
  });

  it("allows bots when only wildcard blocks but bot has allow", () => {
    const robots = `User-agent: *
Disallow: /private/

User-agent: GPTBot
Allow: /`;

    const gpt = analyzeAiCrawlers(robots).find((item) => item.bot === "GPTBot");
    expect(gpt?.blocked).toBe(false);
  });
});
