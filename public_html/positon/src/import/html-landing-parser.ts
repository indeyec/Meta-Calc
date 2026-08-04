import * as cheerio from "cheerio";
import type { CheerioAPI } from "cheerio";
import type { Element } from "domhandler";
import type { ParsedLandingTable, LandingPhraseRow } from "../extract/types.js";

function cellText($: CheerioAPI, cells: Element[], index: number): string {
  return (cells[index] ? $(cells[index]).text() : "").trim();
}

function parseIntCell(value: string): number {
  const n = Number.parseInt(value, 10);
  return Number.isNaN(n) ? 0 : n;
}

export function parseLandingHtml(html: string): ParsedLandingTable {
  const $ = cheerio.load(html);
  const table = $("#sheet0");
  if (!table.length) {
    throw new Error("Landing HTML: table #sheet0 not found");
  }

  const rows = table.find("tr").toArray();
  if (rows.length < 5) {
    throw new Error("Landing HTML: header rows missing");
  }

  const projectName = $(rows[0]).find("td").first().text().trim();
  const groupName = $(rows[1]).find("td").first().text().trim();

  const dateRow = $(rows[2]).find("td").toArray();
  let reportDate = "";
  for (const td of dateRow) {
    const text = $(td).text().trim();
    if (/^\d{2}\.\d{2}\.\d{4}$/.test(text)) {
      reportDate = text;
      break;
    }
  }

  const searcherCells = $(rows[3]).find("td").toArray();
  const searchers: string[] = [];
  for (const td of searcherCells) {
    const text = $(td).text().trim();
    if (text.includes(" - ") && /yandex|google/i.test(text)) {
      searchers.push(text);
    }
  }

  if (searchers.length === 0) {
    throw new Error("Landing HTML: no Yandex/Google searchers in header");
  }

  const dataRows = rows.slice(5);
  const parsedRows: LandingPhraseRow[] = [];

  for (const row of dataRows) {
    const cells = $(row).find("td").toArray();
    if (cells.length < 2 + searchers.length * 2) {
      continue;
    }

    const phrase = cellText($, cells, 0);
    if (!phrase) {
      continue;
    }

    const wordstatRaw = cellText($, cells, 1);
    const wordstat = wordstatRaw ? parseIntCell(wordstatRaw) : undefined;

    searchers.forEach((searcher, i) => {
      const positionCol = 2 + i * 2;
      const urlCol = 3 + i * 2;
      const position = parseIntCell(cellText($, cells, positionCol));
      const landingUrl = cellText($, cells, urlCol) || "-";
      parsedRows.push({
        phrase,
        searcher,
        position,
        landingUrl,
        ...(wordstat !== undefined ? { wordstat } : {}),
      });
    });
  }

  return {
    projectName,
    groupName,
    reportDate,
    searchers,
    rows: parsedRows,
  };
}
