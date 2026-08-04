import type { ReportProjectsResponse } from "../../shared/report/types";
import { API_BASE } from "./config";

export class ReportApiError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ReportApiError";
  }
}

export async function fetchReportProjects(): Promise<ReportProjectsResponse> {
  const response = await fetch(`${API_BASE}/api/report/projects`);

  if (!response.ok) {
    const contentType = response.headers.get("content-type") ?? "";
    if (contentType.includes("application/json")) {
      const payload = (await response.json()) as { error?: string };
      throw new ReportApiError(payload.error ?? `Request failed (${response.status})`);
    }
    throw new ReportApiError(`Request failed (${response.status})`);
  }

  return response.json() as Promise<ReportProjectsResponse>;
}
