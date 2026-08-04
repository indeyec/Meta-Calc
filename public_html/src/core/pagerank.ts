export type PageRankEdge = {
  source: string;
  target: string;
};

export type PageRankInput = {
  pages: string[];
  edges: PageRankEdge[];
  damping?: number;
  maxIterations?: number;
  tolerance?: number;
};

export type PageRankOutput = {
  scores: Map<string, number>;
  normalizedScores: Map<string, number>;
};

const DEFAULT_DAMPING = 0.85;
const DEFAULT_MAX_ITERATIONS = 100;
const DEFAULT_TOLERANCE = 1e-6;

export function computePageRank(input: PageRankInput): PageRankOutput {
  const damping = input.damping ?? DEFAULT_DAMPING;
  const maxIterations = input.maxIterations ?? DEFAULT_MAX_ITERATIONS;
  const tolerance = input.tolerance ?? DEFAULT_TOLERANCE;

  const pages = [...new Set(input.pages)];
  const pageCount = pages.length;

  if (pageCount === 0) {
    return { scores: new Map(), normalizedScores: new Map() };
  }

  const outlinks = new Map<string, string[]>();
  const inlinks = new Map<string, string[]>();

  for (const page of pages) {
    outlinks.set(page, []);
    inlinks.set(page, []);
  }

  for (const edge of input.edges) {
    if (!outlinks.has(edge.source) || !inlinks.has(edge.target)) {
      continue;
    }
    outlinks.get(edge.source)?.push(edge.target);
    inlinks.get(edge.target)?.push(edge.source);
  }

  const teleport = (1 - damping) / pageCount;
  let ranks = new Map<string, number>(
    pages.map((page) => [page, 1 / pageCount]),
  );

  for (let iteration = 0; iteration < maxIterations; iteration += 1) {
    const nextRanks = new Map<string, number>();
    let maxDelta = 0;

    for (const page of pages) {
      const incoming = inlinks.get(page) ?? [];
      let rankSum = 0;

      for (const source of incoming) {
        const sourceOutlinks = outlinks.get(source) ?? [];
        const divisor = sourceOutlinks.length > 0 ? sourceOutlinks.length : pageCount;
        rankSum += (ranks.get(source) ?? 0) / divisor;
      }

      const danglingSum = pages.reduce((sum, danglingPage) => {
        const danglingOutlinks = outlinks.get(danglingPage) ?? [];
        if (danglingOutlinks.length === 0) {
          return sum + (ranks.get(danglingPage) ?? 0);
        }
        return sum;
      }, 0);

      const danglingContribution = (damping * danglingSum) / pageCount;
      const nextRank = teleport + damping * rankSum + danglingContribution;
      nextRanks.set(page, nextRank);

      const delta = Math.abs(nextRank - (ranks.get(page) ?? 0));
      if (delta > maxDelta) {
        maxDelta = delta;
      }
    }

    ranks = nextRanks;
    if (maxDelta < tolerance) {
      break;
    }
  }

  const normalizedScores = normalizeScoresToHundred(ranks);
  return { scores: ranks, normalizedScores };
}

function normalizeScoresToHundred(scores: Map<string, number>): Map<string, number> {
  const values = [...scores.values()];
  if (values.length === 0) {
    return new Map();
  }

  const min = Math.min(...values);
  const max = Math.max(...values);
  const normalized = new Map<string, number>();

  if (max === min) {
    for (const [page] of scores) {
      normalized.set(page, 50);
    }
    return normalized;
  }

  for (const [page, score] of scores) {
    normalized.set(page, Math.round(((score - min) / (max - min)) * 100));
  }

  return normalized;
}
