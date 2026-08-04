export type ParsedSheetUrl = {
  spreadsheetId: string;
  gid: string;
};

const SPREADSHEET_ID_PATTERN =
  /\/spreadsheets\/(?:u\/\d+\/)?d\/([a-zA-Z0-9-_]+)/;

function extractGid(url: URL): string {
  const hashMatch = /[#&]gid=([0-9]+)/.exec(url.hash);
  if (hashMatch) {
    return hashMatch[1];
  }

  const fromQuery = url.searchParams.get("gid");
  if (fromQuery) {
    return fromQuery;
  }

  return "0";
}

export function parseSheetUrl(raw: string): ParsedSheetUrl | null {
  const trimmed = raw.trim();
  if (!trimmed) {
    return null;
  }

  let url: URL;
  try {
    url = new URL(trimmed);
  } catch {
    return null;
  }

  if (
    url.hostname !== "docs.google.com" &&
    url.hostname !== "www.docs.google.com"
  ) {
    return null;
  }

  const idMatch = SPREADSHEET_ID_PATTERN.exec(url.pathname);
  if (!idMatch) {
    return null;
  }

  return {
    spreadsheetId: idMatch[1],
    gid: extractGid(url),
  };
}

export function buildSheetCsvExportUrl(parsed: ParsedSheetUrl): string {
  const params = new URLSearchParams({
    format: "csv",
    usp: "sharing",
    gid: parsed.gid,
  });
  return `https://docs.google.com/spreadsheets/d/${parsed.spreadsheetId}/export?${params.toString()}`;
}
