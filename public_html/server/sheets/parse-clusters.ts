import type { ClusterBlock } from "../../shared/cluster-meta/types";
import type { PhraseWithFrequency } from "../../src/core/parse";

export type SheetRow = [string, string, string];

function parseFrequencyToken(token: string): number | null {
  const normalized = token.replace(/\s+/g, "");
  if (!normalized) {
    return null;
  }
  const value = Number.parseInt(normalized, 10);
  return Number.isNaN(value) ? null : value;
}

function parseCsvRow(line: string): string[] {
  const cells: string[] = [];
  let current = "";
  let inQuotes = false;

  for (let index = 0; index < line.length; index += 1) {
    const char = line[index];

    if (char === '"') {
      if (inQuotes && line[index + 1] === '"') {
        current += '"';
        index += 1;
      } else {
        inQuotes = !inQuotes;
      }
      continue;
    }

    if (char === "," && !inQuotes) {
      cells.push(current);
      current = "";
      continue;
    }

    current += char;
  }

  cells.push(current);
  return cells;
}

export function parseCsvRows(csv: string): SheetRow[] {
  const normalized = csv.replace(/^\uFEFF/, "");
  const lines = normalized.split(/\r?\n/);

  return lines.map((line) => {
    const cells = parseCsvRow(line);
    return [
      (cells[0] ?? "").trim(),
      (cells[1] ?? "").trim(),
      (cells[2] ?? "").trim(),
    ];
  });
}

function isEmptyRow(row: SheetRow): boolean {
  return row[0] === "" && row[1] === "" && row[2] === "";
}

function toPhrase(row: SheetRow): PhraseWithFrequency | null {
  const phrase = row[0].trim();
  if (!phrase) {
    return null;
  }

  return {
    phrase,
    frequency: parseFrequencyToken(row[1]),
  };
}

function normalizeUrl(raw: string): string | null {
  const trimmed = raw.trim();
  return trimmed.length > 0 ? trimmed : null;
}

function isClusterHeaderRow(row: SheetRow): boolean {
  return row[1].trim().toLowerCase() === "частотность";
}

function isValidClusterBlock(rows: SheetRow[]): boolean {
  if (rows.length === 0) {
    return false;
  }

  const [header] = rows;
  if (!header[0].trim()) {
    return false;
  }

  if (isClusterHeaderRow(header)) {
    return true;
  }

  if (parseFrequencyToken(header[1]) !== null) {
    return true;
  }

  return normalizeUrl(header[2]) !== null;
}

function buildClusterBlock(rows: SheetRow[]): ClusterBlock | null {
  if (rows.length === 0) {
    return null;
  }

  const [header, ...phraseRows] = rows;
  const name = header[0].trim();
  if (!name) {
    return null;
  }

  const phrases: PhraseWithFrequency[] = [];
  const headerPhrase = toPhrase(header);
  if (headerPhrase) {
    phrases.push(headerPhrase);
  }

  for (const row of phraseRows) {
    const phrase = toPhrase(row);
    if (phrase) {
      phrases.push(phrase);
    }
  }

  if (phrases.length === 0) {
    return null;
  }

  return {
    name,
    url: normalizeUrl(header[2]),
    phrases,
  };
}

export function splitRowsIntoBlocks(rows: SheetRow[]): SheetRow[][] {
  const blocks: SheetRow[][] = [];
  let current: SheetRow[] = [];

  for (const row of rows) {
    if (isEmptyRow(row)) {
      if (current.length > 0) {
        blocks.push(current);
        current = [];
      }
      continue;
    }

    current.push(row);
  }

  if (current.length > 0) {
    blocks.push(current);
  }

  return blocks;
}

export function parseClustersFromCsv(csv: string): ClusterBlock[] {
  const rows = parseCsvRows(csv);
  const blocks = splitRowsIntoBlocks(rows);

  return blocks
    .filter((blockRows) => isValidClusterBlock(blockRows))
    .map((blockRows) => buildClusterBlock(blockRows))
    .filter((block): block is ClusterBlock => block !== null);
}

export function inferSiteUrlFromClusters(clusters: ClusterBlock[]): string | null {
  for (const cluster of clusters) {
    if (cluster.url) {
      try {
        return new URL(cluster.url).origin;
      } catch {
        continue;
      }
    }
  }

  return null;
}
