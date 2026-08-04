import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { WorkspaceProject } from "../../shared/workspace/types";
import {
  buildWorkspaceExportFilename,
  exportWorkspaceProjectJson,
  importWorkspaceProjectFromJson,
  parseWorkspaceProjectImport,
} from "./workspace-export";
import { getProject, listProjects, WORKSPACE_STORAGE_KEY } from "./workspace-store";

const sampleProject: WorkspaceProject = {
  id: "project-1",
  name: "Example Site",
  createdAt: "2026-07-27T00:00:00.000Z",
  updatedAt: "2026-07-27T00:00:00.000Z",
  siteUrl: "https://example.com",
  calculatorPhraseText: "купить диван",
  auditPhraseText: "диван купить",
  metaTitle: "Title",
  metaDescription: "Description",
  metaKeywords: "keywords",
};

describe("workspace-export", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  afterEach(() => {
    localStorage.clear();
  });

  it("builds export filename from project name", () => {
    expect(buildWorkspaceExportFilename(sampleProject)).toBe("workspace-example-site.json");
  });

  it("exports project as versioned JSON", () => {
    const json = exportWorkspaceProjectJson(sampleProject);
    const parsed = JSON.parse(json) as {
      exportVersion: number;
      exportedAt: string;
      project: WorkspaceProject;
    };

    expect(parsed.exportVersion).toBe(1);
    expect(parsed.exportedAt).toBeTruthy();
    expect(parsed.project.name).toBe("Example Site");
    expect(parsed.project.calculatorPhraseText).toBe("купить диван");
  });

  it("parses valid export JSON", () => {
    const json = exportWorkspaceProjectJson(sampleProject);
    const result = parseWorkspaceProjectImport(json);

    expect(result.errors).toEqual([]);
    expect(result.payload?.name).toBe("Example Site");
    expect(result.payload?.data.siteUrl).toBe("https://example.com");
  });

  it("rejects invalid JSON", () => {
    const result = parseWorkspaceProjectImport("{");
    expect(result.payload).toBeNull();
    expect(result.errors).toContain("Некорректный JSON");
  });

  it("rejects export with wrong version", () => {
    const result = parseWorkspaceProjectImport(
      JSON.stringify({
        exportVersion: 99,
        exportedAt: "2026-07-27T00:00:00.000Z",
        project: sampleProject,
      }),
    );

    expect(result.payload).toBeNull();
    expect(result.errors.some((error) => error.includes("Неподдерживаемая версия"))).toBe(
      true,
    );
  });

  it("rejects export with invalid project fields", () => {
    const result = parseWorkspaceProjectImport(
      JSON.stringify({
        exportVersion: 1,
        exportedAt: "2026-07-27T00:00:00.000Z",
        project: {
          name: "",
          siteUrl: "https://example.com",
        },
      }),
    );

    expect(result.payload).toBeNull();
    expect(result.errors).toContain("Пустое имя проекта");
  });

  it("imports project into store with new id", () => {
    const json = exportWorkspaceProjectJson(sampleProject);
    const { project, errors } = importWorkspaceProjectFromJson(json);

    expect(errors).toEqual([]);
    expect(project).not.toBeNull();
    expect(project?.id).not.toBe(sampleProject.id);
    expect(project?.name).toBe("Example Site");
    expect(listProjects()).toHaveLength(1);
    expect(getProject(project!.id)?.calculatorPhraseText).toBe("купить диван");
    expect(localStorage.getItem(WORKSPACE_STORAGE_KEY)).toContain("купить диван");
  });
});

describe("downloadWorkspaceProject", () => {
  it("creates downloadable JSON blob", async () => {
    const { downloadWorkspaceProject } = await import("./workspace-export");
    const createObjectURL = vi.fn(() => "blob:workspace-export");
    const revokeObjectURL = vi.fn();
    vi.stubGlobal("URL", { createObjectURL, revokeObjectURL });

    const click = vi.fn();
    const link = { click } as HTMLAnchorElement;
    const createElement = vi.spyOn(document, "createElement").mockReturnValue(link);

    downloadWorkspaceProject(sampleProject);

    expect(createObjectURL).toHaveBeenCalled();
    expect(click).toHaveBeenCalled();
    expect(revokeObjectURL).toHaveBeenCalledWith("blob:workspace-export");

    createElement.mockRestore();
    vi.unstubAllGlobals();
  });
});
