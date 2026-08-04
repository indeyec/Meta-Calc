import type { PositionStatus } from "./types.js";

export function computePositionStatus(
  last: number,
  prev: number | undefined,
): { position: number | null; delta: number | null; status: PositionStatus } {
  if (last === -1) {
    return { position: null, delta: null, status: "not_checked" };
  }
  if (last === 0) {
    if (prev === undefined || prev === -1) {
      return { position: 0, delta: null, status: "not_found" };
    }
    if (prev > 0) {
      return { position: 0, delta: null, status: "dropped" };
    }
    return { position: 0, delta: null, status: "not_found" };
  }

  if (prev === undefined || prev === -1) {
    return { position: last, delta: null, status: "entered" };
  }
  if (prev === 0) {
    return { position: last, delta: null, status: "entered" };
  }

  const delta = prev - last;
  if (delta === 0) {
    return { position: last, delta: 0, status: "unchanged" };
  }
  if (delta > 0) {
    return { position: last, delta, status: "improved" };
  }
  return { position: last, delta, status: "declined" };
}

export function isInTop20(position: number): boolean {
  return position >= 1 && position <= 20;
}

export function isInRankRange(position: number, max = 150): boolean {
  return position >= 1 && position <= max;
}
