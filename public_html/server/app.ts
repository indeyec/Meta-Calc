import type { IncomingMessage, ServerResponse } from "node:http";
import { applyCorsHeaders } from "./cors";
import { handleAuditGap } from "./routes/audit-gap";
import { handleAuditGapReport } from "./routes/audit-gap-report";
import { handleAuditPage } from "./routes/audit-page";
import { handleAuditReport } from "./routes/audit-report";
import { handleAuditScore } from "./routes/audit-score";
import { handleCrawlDiscover } from "./routes/crawl";
import { handleCrawlMeta } from "./routes/crawl-meta";
import { handleHealth } from "./routes/health";
import { handleAuditChecklist } from "./routes/audit-checklist";
import { handleAuditChecklistReport } from "./routes/audit-checklist-report";
import { handleAuditClusterMeta } from "./routes/audit-cluster-meta";
import { handleAuditContentBriefReport } from "./routes/audit-content-brief-report";
import { handleAuditContentBriefXlsx } from "./routes/audit-content-brief-xlsx";
import { handleAuditSeoPipeline } from "./routes/audit-seo-pipeline";
import { handleAuditSiteQuality } from "./routes/audit-site-quality";
import { handleAuditSiteQualityReport } from "./routes/audit-site-quality-report";
import { handleAuditInternalLinks } from "./routes/audit-internal-links";
import { handleAuditInternalLinksReport } from "./routes/audit-internal-links-report";
import { handleAuditGeoAio } from "./routes/audit-geo-aio";
import { handleAuditGeoAioReport } from "./routes/audit-geo-aio-report";
import { handleReportProjects } from "./routes/report-projects";
import {
  proxyToPositon,
  redirectPositonTrailingSlash,
  shouldProxyToPositon,
} from "./positon-proxy";
import { tryServeStatic } from "./static";

type RouteHandler = (
  req: IncomingMessage,
  res: ServerResponse,
) => void | Promise<void>;

type Route = {
  method: string;
  path: string;
  handler: RouteHandler;
};

export type AppOptions = {
  staticDir?: string | null;
  positonUpstreamUrl?: string | null;
};

const routes: Route[] = [
  { method: "GET", path: "/api/health", handler: handleHealth },
  { method: "GET", path: "/api/report/projects", handler: handleReportProjects },
  { method: "POST", path: "/api/crawl/discover", handler: handleCrawlDiscover },
  { method: "POST", path: "/api/crawl/meta", handler: handleCrawlMeta },
  { method: "POST", path: "/api/audit/score", handler: handleAuditScore },
  { method: "POST", path: "/api/audit/page", handler: handleAuditPage },
  { method: "POST", path: "/api/audit/gap", handler: handleAuditGap },
  { method: "POST", path: "/api/audit/gap-report", handler: handleAuditGapReport },
  { method: "POST", path: "/api/audit/report", handler: handleAuditReport },
  { method: "POST", path: "/api/audit/checklist", handler: handleAuditChecklist },
  {
    method: "POST",
    path: "/api/audit/checklist-report",
    handler: handleAuditChecklistReport,
  },
  {
    method: "POST",
    path: "/api/audit/cluster-meta",
    handler: handleAuditClusterMeta,
  },
  {
    method: "POST",
    path: "/api/audit/seo-pipeline",
    handler: handleAuditSeoPipeline,
  },
  {
    method: "POST",
    path: "/api/audit/site-quality",
    handler: handleAuditSiteQuality,
  },
  {
    method: "POST",
    path: "/api/audit/site-quality-report",
    handler: handleAuditSiteQualityReport,
  },
  {
    method: "POST",
    path: "/api/audit/content-brief-report",
    handler: handleAuditContentBriefReport,
  },
  {
    method: "POST",
    path: "/api/audit/content-brief-xlsx",
    handler: handleAuditContentBriefXlsx,
  },
  {
    method: "POST",
    path: "/api/audit/internal-links",
    handler: handleAuditInternalLinks,
  },
  {
    method: "POST",
    path: "/api/audit/internal-links-report",
    handler: handleAuditInternalLinksReport,
  },
  {
    method: "POST",
    path: "/api/audit/geo-aio",
    handler: handleAuditGeoAio,
  },
  {
    method: "POST",
    path: "/api/audit/geo-aio-report",
    handler: handleAuditGeoAioReport,
  },
];

function matchRoute(
  method: string,
  pathname: string,
): RouteHandler | undefined {
  return routes.find(
    (route) => route.method === method && route.path === pathname,
  )?.handler;
}

export function createApp(options: AppOptions = {}): (
  req: IncomingMessage,
  res: ServerResponse,
) => void {
  const staticDir = options.staticDir ?? null;
  const positonUpstreamUrl = options.positonUpstreamUrl ?? null;

  return (req, res) => {
    const method = req.method ?? "GET";
    const pathname = new URL(req.url ?? "/", "http://localhost").pathname;
    const origin = req.headers.origin;

    if (pathname.startsWith("/api/")) {
      applyCorsHeaders(res, origin);

      if (method === "OPTIONS") {
        res.statusCode = 204;
        res.end();
        return;
      }
    }

    const handler = matchRoute(method, pathname);

    if (handler) {
      void Promise.resolve(handler(req, res)).catch((error: unknown) => {
        console.error(error);
        if (!res.headersSent) {
          res.statusCode = 500;
          res.setHeader("Content-Type", "text/plain; charset=utf-8");
          res.end("Internal Server Error");
        }
      });
      return;
    }

    if (positonUpstreamUrl && shouldProxyToPositon(pathname)) {
      if (redirectPositonTrailingSlash(pathname, res)) {
        return;
      }
      proxyToPositon(req, res, { upstreamUrl: positonUpstreamUrl });
      return;
    }

    if (staticDir && tryServeStatic(req, res, staticDir)) {
      return;
    }

    res.statusCode = 404;
    res.setHeader("Content-Type", "text/plain; charset=utf-8");
    res.end("Not Found");
  };
}
