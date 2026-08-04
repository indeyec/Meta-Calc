import { describe, expect, it } from "vitest";
import { CHECKLIST_ITEMS, CHECKLIST_SECTIONS } from "./definitions";

describe("checklist definitions", () => {
  it("contains 21 sections", () => {
    expect(CHECKLIST_SECTIONS).toHaveLength(21);
  });

  it("contains all checklist items from the source document", () => {
    expect(CHECKLIST_ITEMS.length).toBe(189);
  });

  it("has unique item ids", () => {
    const ids = CHECKLIST_ITEMS.map((item) => item.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("maps every auto item to a checkId", () => {
    for (const item of CHECKLIST_ITEMS) {
      if (item.automation === "auto") {
        expect(item.checkId).toBeTruthy();
      }
    }
  });
});
