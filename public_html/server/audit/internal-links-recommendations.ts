import type { ClusterBlock } from "../../shared/cluster-meta/types";
import type {
  ClusterTarget,
  LinkGraph,
  LinkRecommendation,
  PageRankEntry,
  PageWithLinks,
} from "../../shared/internal-links/types";
import { computePageRank } from "../../src/core/pagerank";
import { isPhraseRelevantToPage } from "../../src/core/relevance";
import { getTopPhrases, matchClusterToPage } from "./cluster-match";
import {
  buildLinkGraph,
  countInlinks,
  countOutlinks,
  hasLinkBetween,
} from "./build-link-graph";

const MAX_DONORS_PER_TARGET = 3;
const MAX_RECOMMENDATIONS = 50;
const TITLE_ANCHOR_MAX_LENGTH = 60;

export type BuildPageRankEntriesInput = {
  graph: LinkGraph;
  pagesByUrl: Map<string, PageWithLinks>;
};

export function buildPageRankEntries(
  input: BuildPageRankEntriesInput,
): PageRankEntry[] {
  const { graph, pagesByUrl } = input;
  const pr = computePageRank({
    pages: graph.pages,
    edges: graph.edges.map((edge) => ({
      source: edge.sourceUrl,
      target: edge.targetUrl,
    })),
  });

  const inlinks = countInlinks(graph);
  const outlinks = countOutlinks(graph);

  return graph.pages
    .map((url) => {
      const page = pagesByUrl.get(url);
      return {
        url,
        pageRank: pr.scores.get(url) ?? 0,
        normalizedScore: pr.normalizedScores.get(url) ?? 0,
        inlinks: inlinks.get(url) ?? 0,
        outlinks: outlinks.get(url) ?? 0,
        title: page?.title ?? "",
      };
    })
    .sort((left, right) => right.normalizedScore - left.normalizedScore);
}

export function resolveClusterTargets(
  clusters: ClusterBlock[],
  crawlPages: PageWithLinks[],
  pageRanks: PageRankEntry[],
): ClusterTarget[] {
  const pageRankByUrl = new Map(pageRanks.map((entry) => [entry.url, entry]));
  const pageByUrl = new Map(
    crawlPages.filter((page) => page.error === null).map((page) => [page.url, page]),
  );

  const targets: ClusterTarget[] = [];

  for (const cluster of clusters) {
    let url = cluster.url?.trim() ?? "";
    if (!url) {
      const suggestion = matchClusterToPage(
        cluster,
        crawlPages.map((page) => ({
          url: page.url,
          title: page.title,
          description: page.description,
          keywords: page.keywords,
          h1: page.h1,
          bodyText: page.bodyText,
          status: page.status,
          error: page.error,
        })),
      );
      if (!suggestion) {
        continue;
      }
      url = suggestion.suggestedUrl;
    }

    const page = pageByUrl.get(url);
    const rank = pageRankByUrl.get(url);
    const topPhrases = getTopPhrases(cluster.phrases, 1);
    const topPhrase = topPhrases[0]?.phrase ?? page?.h1 ?? page?.title ?? cluster.name;
    const topFrequency = topPhrases[0]?.frequency ?? 0;
    const normalizedScore = rank?.normalizedScore ?? 0;
    const inlinks = rank?.inlinks ?? 0;

    const priorityScore =
      (100 - normalizedScore) * 0.6 +
      Math.min(topFrequency / 100, 50) +
      Math.max(0, 10 - inlinks) * 2;

    targets.push({
      clusterName: cluster.name,
      url,
      phrases: cluster.phrases,
      topPhrase,
      title: page?.title ?? "",
      h1: page?.h1 ?? "",
      priorityScore,
    });
  }

  return targets.sort((left, right) => right.priorityScore - left.priorityScore);
}

function percentileThreshold(
  values: number[],
  percentile: number,
): number {
  if (values.length === 0) {
    return 0;
  }
  const sorted = [...values].sort((left, right) => left - right);
  const index = Math.min(
    sorted.length - 1,
    Math.max(0, Math.floor((percentile / 100) * sorted.length)),
  );
  return sorted[index] ?? 0;
}

function suggestAnchor(target: ClusterTarget): string {
  const topPhrase = target.topPhrase.trim();
  if (topPhrase) {
    return topPhrase;
  }
  if (target.h1.trim()) {
    return target.h1.trim();
  }
  const title = target.title.trim();
  if (title.length <= TITLE_ANCHOR_MAX_LENGTH) {
    return title;
  }
  return `${title.slice(0, TITLE_ANCHOR_MAX_LENGTH - 1)}…`;
}

function collectAllPhraseTexts(clusters: ClusterBlock[]): string[] {
  const phrases = new Set<string>();
  for (const cluster of clusters) {
    for (const item of cluster.phrases) {
      if (item.phrase.trim()) {
        phrases.add(item.phrase.trim());
      }
    }
  }
  return [...phrases];
}

export type BuildRecommendationsInput = {
  graph: LinkGraph;
  pageRanks: PageRankEntry[];
  targets: ClusterTarget[];
  pagesByUrl: Map<string, PageWithLinks>;
  clusters: ClusterBlock[];
};

export function buildLinkRecommendations(
  input: BuildRecommendationsInput,
): LinkRecommendation[] {
  const { graph, pageRanks, targets, pagesByUrl, clusters } = input;
  const allPhraseTexts = collectAllPhraseTexts(clusters);
  const rankByUrl = new Map(pageRanks.map((entry) => [entry.url, entry]));
  const normalizedScores = pageRanks.map((entry) => entry.normalizedScore);
  const donorThreshold = percentileThreshold(normalizedScores, 75);

  const donors = pageRanks.filter(
    (entry) => entry.normalizedScore >= donorThreshold,
  );

  const recommendations: LinkRecommendation[] = [];
  const donorsPerTarget = new Map<string, number>();

  for (const target of targets) {
    const targetRank = rankByUrl.get(target.url);
    const suggestedAnchor = suggestAnchor(target);
    const candidateDonors: Array<{
      donor: PageRankEntry;
      relevanceScore: number;
    }> = [];

    for (const donor of donors) {
      if (donor.url === target.url) {
        continue;
      }

      const donorPage = pagesByUrl.get(donor.url);
      if (!donorPage) {
        continue;
      }

      const relevance = isPhraseRelevantToPage(
        target.topPhrase,
        {
          url: donorPage.url,
          title: donorPage.title,
          description: donorPage.description,
          keywords: donorPage.keywords,
          h1: donorPage.h1,
          bodySnippet: donorPage.bodyText.slice(0, 500),
        },
        allPhraseTexts,
      );

      if (!relevance.relevant) {
        continue;
      }

      candidateDonors.push({
        donor,
        relevanceScore: relevance.reasons.length,
      });
    }

    candidateDonors.sort((left, right) => {
      if (right.donor.normalizedScore !== left.donor.normalizedScore) {
        return right.donor.normalizedScore - left.donor.normalizedScore;
      }
      return right.relevanceScore - left.relevanceScore;
    });

    for (const { donor } of candidateDonors) {
      if (recommendations.length >= MAX_RECOMMENDATIONS) {
        return recommendations;
      }

      const usedDonors = donorsPerTarget.get(target.url) ?? 0;
      if (usedDonors >= MAX_DONORS_PER_TARGET) {
        break;
      }

      const alreadyLinked = hasLinkBetween(graph, donor.url, target.url);
      const reason = alreadyLinked
        ? `Уже есть ссылка; усилить анкор для кластера «${target.clusterName}»`
        : `Низкий PR цели; релевантность кластеру «${target.clusterName}»`;

      recommendations.push({
        fromUrl: donor.url,
        toUrl: target.url,
        suggestedAnchor,
        clusterName: target.clusterName,
        fromPageRank: donor.normalizedScore,
        toPageRank: targetRank?.normalizedScore ?? 0,
        alreadyLinked,
        reason,
      });

      donorsPerTarget.set(target.url, usedDonors + 1);
    }
  }

  return recommendations;
}

export function auditInternalLinksFromData(input: {
  graph: LinkGraph;
  pages: PageWithLinks[];
  clusters: ClusterBlock[];
}): {
  pageRanks: PageRankEntry[];
  recommendations: LinkRecommendation[];
  targets: ClusterTarget[];
} {
  const successfulPages = input.pages.filter((page) => page.error === null);
  const pagesByUrl = new Map(successfulPages.map((page) => [page.url, page]));
  const pageRanks = buildPageRankEntries({
    graph: input.graph,
    pagesByUrl,
  });
  const targets = resolveClusterTargets(
    input.clusters,
    successfulPages,
    pageRanks,
  );
  const recommendations = buildLinkRecommendations({
    graph: input.graph,
    pageRanks,
    targets,
    pagesByUrl,
    clusters: input.clusters,
  });

  return { pageRanks, recommendations, targets };
}

export { buildLinkGraph };
