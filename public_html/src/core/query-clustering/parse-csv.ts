import type { ImportedPhrase } from "../../../shared/query-clustering/types";
import { filterMinusWords, getEffectiveMinusPhrases } from "../minus-phrases";

export type CsvParseResult = {
  rows: ImportedPhrase[];
  errors: string[];
  filteredByMinusWords: number;
};

export type CsvParseOptions = {
  sourceName: string;
  maxRows?: number;
  /** Additional minus-phrases on top of `base-minus-phrases.txt`. */
  minusWords?: string[];
};

const DEFAULT_MAX_ROWS = 50_000;
const UTF8_BOM = "\uFEFF";

function stripBom(text: string): string {
  return text.startsWith(UTF8_BOM) ? text.slice(1) : text;
}

function parseFrequencyToken(token: string): number | null {
  const normalized = token.replace(/\s+/g, "");
  if (!normalized) {
    return null;
  }
  const value = Number.parseInt(normalized, 10);
  return Number.isNaN(value) ? null : value;
}

function detectDelimiter(line: string): string {
  const tabCount = (line.match(/\t/g) ?? []).length;
  const semicolonCount = (line.match(/;/g) ?? []).length;
  const commaCount = (line.match(/,/g) ?? []).length;

  if (tabCount > 0) {
    return "\t";
  }
  if (semicolonCount > commaCount) {
    return ";";
  }
  return ",";
}

function parseCsvLine(line: string, delimiter: string): string[] {
  const fields: string[] = [];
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

    if (char === delimiter && !inQuotes) {
      fields.push(current.trim());
      current = "";
      continue;
    }

    current += char;
  }

  fields.push(current.trim());
  return fields;
}

function parsePhraseFrequencyFields(
  fields: string[],
  lineNumber: number,
): { row: ImportedPhrase | null; error: string | null } {
  if (fields.length < 1 || fields.every((field) => !field.trim())) {
    return { row: null, error: null };
  }

  if (fields.length === 1) {
    const phrase = fields[0].trim();
    if (!phrase) {
      return { row: null, error: `Строка ${lineNumber}: пустая фраза` };
    }
    return {
      row: { phrase, frequency: null, source: "" },
      error: null,
    };
  }

  const phrase = fields[0].trim();
  if (!phrase) {
    return { row: null, error: `Строка ${lineNumber}: пустая фраза` };
  }

  const frequency = parseFrequencyToken(fields[1]);
  if (fields[1].trim() && frequency === null) {
    return {
      row: null,
      error: `Строка ${lineNumber}: некорректная частотность «${fields[1]}»`,
    };
  }

  return { row: { phrase, frequency, source: "" }, error: null };
}

/**
 * Parses CSV text with phrase + frequency columns (comma, semicolon, or tab).
 */
export function parsePhrasesCsv(
  text: string,
  options: CsvParseOptions,
): CsvParseResult {
  const normalized = stripBom(text).replace(/\r\n/g, "\n").replace(/\r/g, "\n");
  const lines = normalized.split("\n");
  const rows: ImportedPhrase[] = [];
  const errors: string[] = [];
  const maxRows = options.maxRows ?? DEFAULT_MAX_ROWS;

  let delimiter: string | null = null;

  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index];
    if (!line.trim()) {
      continue;
    }

    if (delimiter === null) {
      delimiter = detectDelimiter(line);
    }

    const fields = parseCsvLine(line, delimiter);
    const { row, error } = parsePhraseFrequencyFields(fields, index + 1);

    if (error) {
      errors.push(error);
      continue;
    }

    if (!row) {
      continue;
    }

    if (rows.length >= maxRows) {
      errors.push(`Превышен лимит строк (${maxRows})`);
      break;
    }

    rows.push({ ...row, source: options.sourceName });
  }

  const { kept, filteredCount } = filterMinusWords(
    rows,
    getEffectiveMinusPhrases(options.minusWords ?? []),
  );

  return { rows: kept, errors, filteredByMinusWords: filteredCount };
}
