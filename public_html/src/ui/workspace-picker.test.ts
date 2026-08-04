import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { Window } from "happy-dom";
import { createAppShell } from "./layout";
import {
  refreshWorkspacePicker,
  WORKSPACE_PICKER_SELECTORS,
} from "./workspace-picker";
import type { WorkspaceProject } from "../../shared/workspace/types";

const sampleProject: WorkspaceProject = {
  id: "project-1",
  name: "Example",
  createdAt: "2026-07-27T00:00:00.000Z",
  updatedAt: "2026-07-27T00:00:00.000Z",
  siteUrl: "https://example.com",
  calculatorPhraseText: "купить диван",
  auditPhraseText: "",
  metaTitle: "",
  metaDescription: "",
  metaKeywords: "",
};

describe("workspace-picker", () => {
  let window: Window;
  let container: HTMLElement;

  beforeEach(() => {
    window = new Window();
    container = window.document.createElement("div");
    window.document.body.appendChild(container);
    createAppShell(container);
  });

  afterEach(() => {
    window.close();
  });

  it("renders project options and indicator", () => {
    refreshWorkspacePicker(container, [sampleProject], sampleProject);

    const select = container.querySelector<HTMLSelectElement>(
      WORKSPACE_PICKER_SELECTORS.select,
    )!;
    expect(select.options.length).toBe(1);
    expect(select.value).toBe("project-1");

    const indicator = container.querySelector<HTMLElement>(
      WORKSPACE_PICKER_SELECTORS.indicator,
    )!;
    expect(indicator.textContent).toContain("Example");
    expect(indicator.textContent).toContain("https://example.com");
  });

  it("disables delete when only one project exists", () => {
    refreshWorkspacePicker(container, [sampleProject], sampleProject);

    const deleteBtn = container.querySelector<HTMLButtonElement>(
      WORKSPACE_PICKER_SELECTORS.deleteBtn,
    )!;
    expect(deleteBtn.disabled).toBe(true);
  });
});
