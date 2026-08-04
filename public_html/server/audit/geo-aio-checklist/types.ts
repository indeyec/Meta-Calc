import type { SiteSnapshot } from "../checklist/types";
import type { MarkdownMirrorResult } from "./markdown-mirrors";

export type LlmsTxtInfo = {
  exists: boolean;
  content: string;
  hasHeading: boolean;
  hasDescription: boolean;
  hasLinks: boolean;
  hasSections: boolean;
  hasFullLink: boolean;
  error: string | null;
};

export type AiDataJsonInfo = {
  exists: boolean;
  valid: boolean;
  fields: string[];
  error: string | null;
};

export type GeoAioSnapshot = SiteSnapshot & {
  llmsTxt: LlmsTxtInfo;
  aiDataJson: AiDataJsonInfo;
  markdownMirrors: MarkdownMirrorResult[];
  pagesChecked: number;
};
