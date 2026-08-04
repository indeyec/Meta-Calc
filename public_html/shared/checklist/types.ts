export type ChecklistAutomation = "auto" | "manual";

export type ChecklistItemDef = {
  id: string;
  sectionId: string;
  label: string;
  automation: ChecklistAutomation;
  checkId?: string;
};

export type ChecklistSectionDef = {
  id: string;
  title: string;
  items: ChecklistItemDef[];
};

export type ChecklistStatus = "pass" | "fail" | "warning" | "manual";

export type ChecklistItemResult = {
  id: string;
  label: string;
  status: ChecklistStatus;
  message?: string;
  affectedUrls?: string[];
};

export type ChecklistSectionResult = {
  id: string;
  title: string;
  items: ChecklistItemResult[];
};

export type ChecklistAuditResult = {
  siteUrl: string;
  checkedAt: string;
  summary: {
    pass: number;
    fail: number;
    warning: number;
    manual: number;
    total: number;
  };
  sections: ChecklistSectionResult[];
};
