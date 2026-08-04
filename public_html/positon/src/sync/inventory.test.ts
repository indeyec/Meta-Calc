import { describe, expect, it, vi } from "vitest";
import type { PositonClient } from "../api/positon-client.js";
import { syncProjectInventory } from "./inventory.js";

describe("syncProjectInventory", () => {
  it("merges directories and filters by PROJECT_IDS", async () => {
    const client = {
      getDirectoryList: vi.fn().mockResolvedValue([
        { DirectoryID: 1, Name: "Dir A", SortNumber: 0 },
      ]),
      getProjectsList: vi.fn().mockResolvedValue([
        {
          ProjectID: 10,
          Name: "P10",
          DirectoryID: 1,
          SortNumber: 0,
          DateCreate: "",
          DateLastCheck: "01.08.2026",
          FrequencyMode: 0,
          FrequencyDays: "",
          FrequencyHour: 9,
          PhrasesAll: 5,
          RequestsAll: 5,
          RequestsUp: 0,
          RequestsDown: 0,
          RequestsVisibile: 0,
          RequestsTop3: 0,
          RequestsTop10: 0,
          CheckNow: 0,
          CheckTimer: "",
        },
        {
          ProjectID: 20,
          Name: "P20",
          DirectoryID: 1,
          SortNumber: 1,
          DateCreate: "",
          DateLastCheck: "01.08.2026",
          FrequencyMode: 0,
          FrequencyDays: "",
          FrequencyHour: 9,
          PhrasesAll: 3,
          RequestsAll: 3,
          RequestsUp: 0,
          RequestsDown: 0,
          RequestsVisibile: 0,
          RequestsTop3: 0,
          RequestsTop10: 0,
          CheckNow: 0,
          CheckTimer: "",
        },
      ]),
      getProjectParams: vi.fn().mockResolvedValue({
        Groups: [{ Searchers: ["Yandex.ru - MSK"] }],
      }),
    } as unknown as PositonClient;

    const warnings: string[] = [];
    const inventory = await syncProjectInventory(
      client,
      {
        projectIds: [10],
        positon: { login: "", apiKey: "", baseUrl: "" },
        smtp: { host: "", port: 587, user: "", pass: "", from: "", to: "" },
        scheduler: { pollCron: "", alertDedupHours: 24 },
        storage: { snapshotDbPath: "" },
        web: { port: 3000, enableScheduler: false },
        alerts: {
          minImproveDelta: 1,
          minDeclineDelta: 1,
          top20EnterExit: true,
          landingUrlChanged: true,
        },
      },
      { warnMissingSearchers: (msg) => warnings.push(msg) },
    );

    expect(inventory.projects).toHaveLength(1);
    expect(inventory.projects[0]?.projectId).toBe(10);
    expect(inventory.projects[0]?.directoryName).toBe("Dir A");
    expect(warnings).toHaveLength(0);
  });
});
