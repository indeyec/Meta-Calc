import type { IncomingMessage, ServerResponse } from "node:http";
import type { ReportProjectsResponse } from "../../shared/report/types";
import { loadConfig } from "../config";
import { DEFAULT_REPORT_PROJECTS_URL, fetchReportProjects } from "../report/fetch-projects";

function sendJson(res: ServerResponse, status: number, payload: unknown): void {
  res.statusCode = status;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.end(JSON.stringify(payload));
}

export async function handleReportProjects(
  req: IncomingMessage,
  res: ServerResponse,
): Promise<void> {
  if (req.method !== "GET") {
    sendJson(res, 405, { error: "Method Not Allowed" });
    return;
  }

  const config = loadConfig();
  const sourceUrl = config.reportProjectsUrl;

  try {
    const projects = await fetchReportProjects(sourceUrl);
    const payload: ReportProjectsResponse = {
      projects,
      fetchedAt: new Date().toISOString(),
      sourceUrl,
    };
    sendJson(res, 200, payload);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to fetch report projects";
    sendJson(res, 502, { error: message });
  }
}

export { DEFAULT_REPORT_PROJECTS_URL };
