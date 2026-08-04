import type {
  InternalLinkEdge,
  LinkGraph,
  PageWithLinks,
} from "../../shared/internal-links/types";

export function buildLinkGraph(pages: PageWithLinks[]): LinkGraph {
  const pageSet = new Set<string>();
  const edges: InternalLinkEdge[] = [];
  const edgeKeys = new Set<string>();

  for (const page of pages) {
    if (page.error !== null) {
      continue;
    }
    pageSet.add(page.url);
    for (const link of page.outboundLinks) {
      pageSet.add(link.targetUrl);
      const key = `${page.url}\0${link.targetUrl}\0${link.anchor}`;
      if (edgeKeys.has(key)) {
        continue;
      }
      edgeKeys.add(key);
      edges.push({
        sourceUrl: page.url,
        targetUrl: link.targetUrl,
        anchor: link.anchor,
      });
    }
  }

  return {
    pages: [...pageSet],
    edges,
  };
}

export function countInlinks(graph: LinkGraph): Map<string, number> {
  const counts = new Map<string, number>();
  for (const page of graph.pages) {
    counts.set(page, 0);
  }
  for (const edge of graph.edges) {
    counts.set(edge.targetUrl, (counts.get(edge.targetUrl) ?? 0) + 1);
  }
  return counts;
}

export function countOutlinks(graph: LinkGraph): Map<string, number> {
  const counts = new Map<string, number>();
  for (const page of graph.pages) {
    counts.set(page, 0);
  }
  for (const edge of graph.edges) {
    counts.set(edge.sourceUrl, (counts.get(edge.sourceUrl) ?? 0) + 1);
  }
  return counts;
}

export function hasLinkBetween(
  graph: LinkGraph,
  fromUrl: string,
  toUrl: string,
): boolean {
  return graph.edges.some(
    (edge) => edge.sourceUrl === fromUrl && edge.targetUrl === toUrl,
  );
}
