import { existsSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import {
  ALLOWED_REPORT_HOST,
  DEFAULT_REPORT_PROJECTS_URL,
} from "./report/fetch-projects";

const projectRoot = join(dirname(fileURLToPath(import.meta.url)), "..");

export type ServerConfig = {
  port: number;
  host: string;
  crawlMaxPages: number;
  staticDir: string | null;
  reportProjectsUrl: string;
  positonUpstreamUrl: string | null;
};

function resolveStaticDir(env: NodeJS.ProcessEnv): string | null {
  const raw = env.STATIC_DIR?.trim();
  if (raw === "0" || raw === "false") {
    return null;
  }

  if (raw) {
    return resolve(raw);
  }

  const defaultDir = join(projectRoot, "dist");
  return existsSync(join(defaultDir, "index.html")) ? defaultDir : null;
}

export function loadConfig(env: NodeJS.ProcessEnv = process.env): ServerConfig {
  const port = Number(env.PORT ?? "3001");
  const host = env.HOST ?? "127.0.0.1";
  const crawlMaxPages = Number(env.CRAWL_MAX_PAGES ?? "100");

  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error(`Invalid PORT: ${env.PORT ?? ""}`);
  }

  if (!Number.isInteger(crawlMaxPages) || crawlMaxPages < 1) {
    throw new Error(`Invalid CRAWL_MAX_PAGES: ${env.CRAWL_MAX_PAGES ?? ""}`);
  }

  const reportProjectsUrl = env.REPORT_PROJECTS_URL?.trim() || DEFAULT_REPORT_PROJECTS_URL;
  let reportHost: string;
  try {
    reportHost = new URL(reportProjectsUrl).hostname;
  } catch {
    throw new Error(`Invalid REPORT_PROJECTS_URL: ${reportProjectsUrl}`);
  }

  if (reportHost !== ALLOWED_REPORT_HOST) {
    throw new Error(`REPORT_PROJECTS_URL host must be ${ALLOWED_REPORT_HOST}`);
  }

  const positonUpstreamRaw = env.POSITON_UPSTREAM_URL?.trim();
  const positonUpstreamUrl = positonUpstreamRaw || null;

  return {
    port,
    host,
    crawlMaxPages,
    staticDir: resolveStaticDir(env),
    reportProjectsUrl,
    positonUpstreamUrl,
  };
}
