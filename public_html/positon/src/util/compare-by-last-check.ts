const LAST_CHECK_RE = /^(\d{2})\.(\d{2})\.(\d{4})$/;

export function parseLastCheckDate(value: string): number | null {
  const match = value.trim().match(LAST_CHECK_RE);
  if (!match) {
    return null;
  }

  const day = Number.parseInt(match[1], 10);
  const month = Number.parseInt(match[2], 10);
  const year = Number.parseInt(match[3], 10);
  const timestamp = Date.UTC(year, month - 1, day);
  return Number.isNaN(timestamp) ? null : timestamp;
}

export function compareByLastCheckDesc(
  a: { dateLastCheck: string; projectId: number },
  b: { dateLastCheck: string; projectId: number },
): number {
  const ta = parseLastCheckDate(a.dateLastCheck);
  const tb = parseLastCheckDate(b.dateLastCheck);

  if (ta === null && tb === null) {
    return a.projectId - b.projectId;
  }
  if (ta === null) {
    return 1;
  }
  if (tb === null) {
    return -1;
  }
  if (tb !== ta) {
    return tb - ta;
  }

  return a.projectId - b.projectId;
}
