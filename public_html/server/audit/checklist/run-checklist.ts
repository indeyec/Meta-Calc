import { CHECKLIST_SECTIONS } from "../../../shared/checklist/definitions";
import type {
  ChecklistAuditResult,
  ChecklistItemResult,
  ChecklistSectionResult,
  ChecklistStatus,
} from "../../../shared/checklist/types";
import { collectSiteSnapshot } from "./collect-site-snapshot";
import { CHECK_FUNCTIONS } from "./checks";
import type { SiteSnapshot } from "./types";

const MANUAL_MESSAGE = "Требует ручной проверки";

export async function runChecklistAudit(siteUrl: string): Promise<ChecklistAuditResult> {
  const snapshot = await collectSiteSnapshot(siteUrl);
  return buildChecklistResult(snapshot);
}

export function buildChecklistResult(snapshot: SiteSnapshot): ChecklistAuditResult {
  const sections: ChecklistSectionResult[] = CHECKLIST_SECTIONS.map((section) => ({
    id: section.id,
    title: section.title,
    items: section.items.map((item): ChecklistItemResult => {
      if (item.automation === "manual" || !item.checkId) {
        return {
          id: item.id,
          label: item.label,
          status: "manual",
          message: MANUAL_MESSAGE,
        };
      }

      const checkFn = CHECK_FUNCTIONS[item.checkId];
      if (!checkFn) {
        return {
          id: item.id,
          label: item.label,
          status: "manual",
          message: MANUAL_MESSAGE,
        };
      }

      const result = checkFn(snapshot);
      return {
        id: item.id,
        label: item.label,
        status: result.status as ChecklistStatus,
        message: result.message,
        ...(result.affectedUrls?.length ? { affectedUrls: result.affectedUrls } : {}),
      };
    }),
  }));

  const summary = {
    pass: 0,
    fail: 0,
    warning: 0,
    manual: 0,
    total: 0,
  };

  for (const section of sections) {
    for (const item of section.items) {
      summary.total += 1;
      summary[item.status] += 1;
    }
  }

  return {
    siteUrl: snapshot.siteUrl,
    checkedAt: new Date().toISOString(),
    summary,
    sections,
  };
}
