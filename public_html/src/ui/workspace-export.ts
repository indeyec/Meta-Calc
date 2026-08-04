import type {
  WorkspaceProject,
  WorkspaceProjectData,
  WorkspaceProjectExport,
} from "../../shared/workspace/types";
import { createProject } from "./workspace-store";
import { downloadText } from "./query-clustering-helpers";

export const WORKSPACE_EXPORT_VERSION = 1 as const;

export type WorkspaceProjectImportPayload = {
  name: string;
  data: WorkspaceProjectData;
};

export type WorkspaceProjectImportResult = {
  payload: WorkspaceProjectImportPayload | null;
  errors: string[];
};

const PROJECT_STRING_FIELDS: (keyof WorkspaceProjectData)[] = [
  "siteUrl",
  "calculatorPhraseText",
  "auditPhraseText",
  "metaTitle",
  "metaDescription",
  "metaKeywords",
];

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function sanitizeFilename(name: string): string {
  const slug = name
    .trim()
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, "-")
    .replace(/^-+|-+$/g, "");

  return slug || "project";
}

export function buildWorkspaceExportFilename(project: WorkspaceProject): string {
  return `workspace-${sanitizeFilename(project.name)}.json`;
}

export function exportWorkspaceProjectJson(project: WorkspaceProject): string {
  const payload: WorkspaceProjectExport = {
    exportVersion: WORKSPACE_EXPORT_VERSION,
    exportedAt: new Date().toISOString(),
    project: { ...project },
  };

  return `${JSON.stringify(payload, null, 2)}\n`;
}

export function downloadWorkspaceProject(project: WorkspaceProject): void {
  downloadText(
    exportWorkspaceProjectJson(project),
    buildWorkspaceExportFilename(project),
    "application/json;charset=utf-8",
  );
}

function parseProjectPayload(value: unknown): WorkspaceProjectImportResult {
  if (!isRecord(value)) {
    return { payload: null, errors: ["Поле project должно быть объектом"] };
  }

  const errors: string[] = [];
  const name = typeof value.name === "string" ? value.name.trim() : "";
  if (!name) {
    errors.push("Пустое имя проекта");
  }

  const data = {} as WorkspaceProjectData;
  for (const field of PROJECT_STRING_FIELDS) {
    if (typeof value[field] !== "string") {
      errors.push(`Поле ${field} должно быть строкой`);
      continue;
    }
    data[field] = value[field];
  }

  if (errors.length > 0) {
    return { payload: null, errors };
  }

  return {
    payload: { name, data },
    errors: [],
  };
}

export function parseWorkspaceProjectImport(json: string): WorkspaceProjectImportResult {
  const normalized = json.replace(/^\uFEFF/, "").trim();
  if (!normalized) {
    return { payload: null, errors: ["Пустой JSON"] };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(normalized);
  } catch {
    return { payload: null, errors: ["Некорректный JSON"] };
  }

  if (!isRecord(parsed)) {
    return { payload: null, errors: ["Корень файла должен быть объектом"] };
  }

  const errors: string[] = [];
  if (parsed.exportVersion !== WORKSPACE_EXPORT_VERSION) {
    errors.push(`Неподдерживаемая версия экспорта: ${String(parsed.exportVersion)}`);
  }

  const projectResult = parseProjectPayload(parsed.project);
  if (!projectResult.payload) {
    return { payload: null, errors: [...errors, ...projectResult.errors] };
  }

  if (errors.length > 0) {
    return { payload: null, errors };
  }

  return projectResult;
}

export function importWorkspaceProjectFromJson(json: string): {
  project: WorkspaceProject | null;
  errors: string[];
} {
  const result = parseWorkspaceProjectImport(json);
  if (!result.payload) {
    return { project: null, errors: result.errors };
  }

  const project = createProject(result.payload.name, result.payload.data);
  return { project, errors: [] };
}
