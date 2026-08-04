import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { evaluateDiffs } from "../alerts/rules-engine.js";
import { DEFAULT_ALERT_RULES } from "../config/types.js";
import type { LandingReport, Top20Report } from "../extract/types.js";
import { diffLandingReports, diffTop20Reports } from "./diff.js";
import { openSnapshotStore } from "./snapshot-store.js";

describe("diffTop20Reports", () => {
  it("detects top20 enter and exit", () => {
    const previous: Top20Report = {
      projectName: "P",
      reportDate: "01.08.2026",
      source: "api",
      phrases: [
        {
          phrase: "x",
          positions: [
            {
              searcher: "Yandex",
              position: 25,
              delta: null,
              status: "unchanged",
            },
          ],
        },
      ],
    };
    const current: Top20Report = {
      projectName: "P",
      reportDate: "02.08.2026",
      source: "api",
      phrases: [
        {
          phrase: "x",
          positions: [
            {
              searcher: "Yandex",
              position: 18,
              delta: 7,
              status: "entered",
            },
          ],
        },
      ],
    };

    const diffs = diffTop20Reports(previous, current);
    expect(diffs[0]?.kind).toBe("top20_enter");
    const events = evaluateDiffs(diffs, DEFAULT_ALERT_RULES);
    expect(events).toHaveLength(1);
  });
});

describe("diffLandingReports", () => {
  it("detects landing URL changes", () => {
    const previous: LandingReport = {
      projectName: "P",
      groupName: "G",
      reportDate: "01.08.2026",
      source: "html",
      landingPages: [
        {
          url: "https://old.example",
          phrases: [{ phrase: "q", searcher: "Yandex", position: 5 }],
        },
      ],
      unmapped: [],
    };
    const current: LandingReport = {
      projectName: "P",
      groupName: "G",
      reportDate: "02.08.2026",
      source: "html",
      landingPages: [
        {
          url: "https://new.example",
          phrases: [{ phrase: "q", searcher: "Yandex", position: 4 }],
        },
      ],
      unmapped: [],
    };

    const diffs = diffLandingReports(previous, current);
    expect(diffs[0]?.kind).toBe("landing_url_changed");
  });
});

describe("SnapshotStore", () => {
  it("saves and loads previous snapshot", () => {
    const dir = mkdtempSync(join(tmpdir(), "positon-test-"));
    const dbPath = join(dir, "snapshots.db");
    const store = openSnapshotStore(dbPath);

    const report: Top20Report = {
      projectName: "P",
      projectId: 1,
      reportDate: "01.08.2026",
      source: "api",
      phrases: [],
    };
    store.saveTop20(report);

    const prev = store.getPreviousSnapshot({
      reportType: "top20",
      projectKey: "1",
      reportDate: "02.08.2026",
      source: "api",
    });
    expect(prev).toEqual(report);

    store.close();
    rmSync(dir, { recursive: true, force: true });
  });
});
