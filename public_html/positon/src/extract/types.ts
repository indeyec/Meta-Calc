export type PositionStatus =
  | "unchanged"
  | "first_check"
  | "improved"
  | "declined"
  | "entered"
  | "dropped"
  | "not_found"
  | "not_checked";

export interface PhrasePosition {
  searcher: string;
  position: number | null;
  delta: number | null;
  status: PositionStatus;
}

export interface Top20Report {
  projectName: string;
  projectId?: number;
  reportDate: string;
  source: "api";
  phrases: Array<{
    phrase: string;
    phraseId?: number;
    positions: PhrasePosition[];
  }>;
}

export interface LandingPhraseRow {
  phrase: string;
  searcher: string;
  position: number;
  landingUrl: string;
  wordstat?: number;
}

export interface ParsedLandingTable {
  projectName: string;
  groupName: string;
  reportDate: string;
  searchers: string[];
  rows: LandingPhraseRow[];
}

export interface LandingReport {
  projectName: string;
  groupName: string;
  reportDate: string;
  source: "html";
  landingPages: Array<{
    url: string;
    phrases: Array<{
      phrase: string;
      searcher: string;
      position: number;
      wordstat?: number;
    }>;
  }>;
  unmapped: Array<{
    phrase: string;
    searcher: string;
    position: number;
    wordstat?: number;
  }>;
}

export interface ProjectInventoryItem {
  projectId: number;
  name: string;
  directoryId: number;
  dateLastCheck: string;
  phrasesAll: number;
  checkNow: boolean;
  directoryName?: string;
}

export interface ProjectInventory {
  syncedAt: string;
  directories: Array<{ id: number; name: string }>;
  projects: ProjectInventoryItem[];
}

export type ReportSource = "api" | "html";
export type ReportType = "top20" | "landing";
