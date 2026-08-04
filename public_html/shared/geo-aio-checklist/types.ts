export type GeoAioPriority = "P0" | "P1" | "P2";

export type GeoAioAutomation = "auto" | "manual";

export type GeoAioItemDef = {
  id: string;
  sectionId: string;
  label: string;
  priority: GeoAioPriority;
  automation: GeoAioAutomation;
  checkId?: string;
  comment?: string;
};

export type GeoAioSectionDef = {
  id: string;
  title: string;
  items: GeoAioItemDef[];
};

export type GeoAioStatus = "pass" | "fail" | "warning" | "manual";

export type GeoAioGrade = "good" | "medium" | "critical";

export type GeoAioItemResult = {
  id: string;
  label: string;
  priority: GeoAioPriority;
  automation: GeoAioAutomation;
  status: GeoAioStatus;
  message?: string;
  weight: number;
  earnedPoints: number;
};

export type GeoAioSectionResult = {
  id: string;
  title: string;
  items: GeoAioItemResult[];
};

export type GeoAioScoreSummary = {
  earned: number;
  max: number;
  grade: GeoAioGrade;
};

export type GeoAioMarkdownMirror = {
  pageUrl: string;
  mirrorUrl: string | null;
  found: boolean;
};

export type GeoAioAuditResult = {
  siteUrl: string;
  checkedAt: string;
  pagesChecked: number;
  pageUrls: string[];
  markdownMirrors: GeoAioMarkdownMirror[];
  summary: {
    pass: number;
    fail: number;
    warning: number;
    manual: number;
    total: number;
  };
  autoScore: GeoAioScoreSummary;
  totalScoreMax: GeoAioScoreSummary;
  sections: GeoAioSectionResult[];
  p0Issues: Array<{ id: string; label: string; status: GeoAioStatus; message?: string }>;
};

export type GeoAioManualState = Record<string, boolean>;
