export const AI_CRAWLER_BOTS = [
  "GPTBot",
  "OAI-SearchBot",
  "ClaudeBot",
  "PerplexityBot",
  "Google-Extended",
  "YandexBot",
  "YandexAI",
  "Applebot-Extended",
  "Bytespider",
  "CCBot",
  "Amazonbot",
  "Meta-ExternalAgent",
  "cohere-ai",
  "Diffbot",
  "anthropic-ai",
] as const;

export type AiCrawlerStatus = {
  bot: string;
  blocked: boolean;
};

type RobotsBlock = {
  agents: string[];
  rules: Array<{ directive: string; path: string }>;
};

function parseRobotsBlocks(content: string): RobotsBlock[] {
  const blocks: RobotsBlock[] = [];
  let current: RobotsBlock | null = null;

  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.split("#")[0]?.trim() ?? "";
    if (!line) {
      continue;
    }

    const colonIndex = line.indexOf(":");
    if (colonIndex === -1) {
      continue;
    }

    const directive = line.slice(0, colonIndex).trim().toLowerCase();
    const value = line.slice(colonIndex + 1).trim();

    if (directive === "user-agent") {
      if (current) {
        blocks.push(current);
      }
      current = { agents: [value.toLowerCase()], rules: [] };
      continue;
    }

    if (!current) {
      current = { agents: ["*"], rules: [] };
    }

    if (directive === "allow" || directive === "disallow") {
      current.rules.push({ directive, path: value });
    }
  }

  if (current) {
    blocks.push(current);
  }

  return blocks;
}

function isPathBlocked(rules: RobotsBlock["rules"], path: string): boolean {
  let blocked = false;
  for (const rule of rules) {
    if (rule.directive === "disallow") {
      if (rule.path === "" || rule.path === "/") {
        blocked = true;
      } else if (path.startsWith(rule.path)) {
        blocked = true;
      }
    }
    if (rule.directive === "allow") {
      if (rule.path === "/" || path.startsWith(rule.path)) {
        blocked = false;
      }
    }
  }
  return blocked;
}

function rulesForBot(blocks: RobotsBlock[], botName: string): RobotsBlock["rules"] {
  const bot = botName.toLowerCase();
  const specific = blocks.find((block) =>
    block.agents.some((agent) => agent === bot),
  );
  if (specific) {
    return specific.rules;
  }
  const wildcard = blocks.find((block) => block.agents.includes("*"));
  return wildcard?.rules ?? [];
}

export function analyzeAiCrawlers(robotsContent: string): AiCrawlerStatus[] {
  const blocks = parseRobotsBlocks(robotsContent);
  return AI_CRAWLER_BOTS.map((bot) => ({
    bot,
    blocked: isPathBlocked(rulesForBot(blocks, bot), "/"),
  }));
}

export function allAiCrawlersAllowed(robotsContent: string): {
  allowed: boolean;
  blocked: string[];
} {
  const statuses = analyzeAiCrawlers(robotsContent);
  const blocked = statuses.filter((item) => item.blocked).map((item) => item.bot);
  return { allowed: blocked.length === 0, blocked };
}
