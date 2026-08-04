import { Router, type Request } from "express";
import multer from "multer";
import type { AppContext } from "../app/context.js";
import { getAppStatus } from "../app/context.js";
import {
  buildLandingReportContent,
  getInventory,
  getTop20CsvExport,
  getTop20Report,
  getTop20Rates,
  getTop20RatesBatch,
  parseLandingHtmlContent,
  runAlerts,
  startChecks,
} from "../app/services.js";
import { runSchedulerCycle } from "../scheduler/run-cycle.js";
import { asyncHandler, HttpError } from "./error-handler.js";

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 },
});

function paramId(raw: string | string[]): string {
  return Array.isArray(raw) ? raw[0] ?? "" : raw;
}

function parseProjectId(raw: string | string[]): number {
  const id = Number.parseInt(paramId(raw), 10);
  if (Number.isNaN(id)) {
    throw new HttpError(400, "Invalid project ID");
  }
  return id;
}

export function createApiRouter(ctx: AppContext): Router {
  const router = Router();

  router.get(
    "/health",
    asyncHandler(async (_req, res) => {
      res.json({ ok: true, time: new Date().toISOString() });
    }),
  );

  router.get(
    "/status",
    asyncHandler(async (_req, res) => {
      res.json(getAppStatus(ctx.config));
    }),
  );

  router.get(
    "/inventory",
    asyncHandler(async (_req, res) => {
      const inventory = await getInventory(ctx);
      res.json(inventory);
    }),
  );

  router.post(
    "/projects/top20-rates",
    asyncHandler(async (req, res) => {
      const raw = req.body?.projectIds;
      if (!Array.isArray(raw) || raw.length === 0) {
        throw new HttpError(400, "projectIds array is required");
      }
      const projectIds = raw.map((id: unknown) => {
        const n = Number.parseInt(String(id), 10);
        if (Number.isNaN(n)) {
          throw new HttpError(400, "Invalid projectIds");
        }
        return n;
      });
      const rates = await getTop20RatesBatch(ctx, projectIds);
      res.json({ rates });
    }),
  );

  router.get(
    "/projects/:id/top20-rates",
    asyncHandler(async (req, res) => {
      const projectId = parseProjectId(req.params.id);
      const rates = await getTop20Rates(ctx, projectId);
      res.json(rates);
    }),
  );

  router.get(
    "/projects/:id/top20",
    asyncHandler(async (req, res) => {
      const projectId = parseProjectId(req.params.id);
      const date = typeof req.query.date === "string" ? req.query.date : undefined;
      const save = req.query.save === "1" || req.query.save === "true";
      const report = await getTop20Report(ctx, projectId, { date, save });
      res.json(report);
    }),
  );

  router.get(
    "/projects/:id/top20-csv",
    asyncHandler(async (req, res) => {
      const projectId = parseProjectId(req.params.id);
      const rawSearcher = typeof req.query.searcher === "string" ? req.query.searcher : "";
      const searcher =
        rawSearcher === "yandex" || rawSearcher === "google" ? rawSearcher : null;
      if (!searcher) {
        throw new HttpError(400, "searcher must be yandex or google");
      }
      const date = typeof req.query.date === "string" ? req.query.date : undefined;
      try {
        const { csv, filename } = await getTop20CsvExport(ctx, projectId, searcher, {
          date,
        });
        res.setHeader("Content-Type", "text/csv; charset=utf-8");
        res.setHeader("Content-Disposition", `attachment; filename="${filename}"`);
        res.send(csv);
      } catch (err) {
        const message = err instanceof Error ? err.message : "CSV export failed";
        throw new HttpError(404, message);
      }
    }),
  );

  router.post(
    "/projects/:id/start-check",
    asyncHandler(async (req, res) => {
      const projectId = parseProjectId(req.params.id);
      const results = await startChecks(ctx, [projectId]);
      res.json(results);
    }),
  );

  router.post(
    "/landing/parse",
    upload.single("file"),
    asyncHandler(async (req, res) => {
      const html = readUploadedHtml(req);
      res.json(parseLandingHtmlContent(html));
    }),
  );

  router.post(
    "/landing/report",
    upload.single("file"),
    asyncHandler(async (req, res) => {
      const html = readUploadedHtml(req);
      const save = req.body?.save === "1" || req.body?.save === "true";
      res.json(buildLandingReportContent(ctx, html, { save }));
    }),
  );

  router.post(
    "/alerts/run",
    upload.single("file"),
    asyncHandler(async (req, res) => {
      const projectIdRaw = req.body?.projectId;
      const projectId =
        projectIdRaw !== undefined && projectIdRaw !== ""
          ? Number.parseInt(String(projectIdRaw), 10)
          : undefined;
      if (projectIdRaw && Number.isNaN(projectId)) {
        throw new HttpError(400, "Invalid projectId");
      }
      const html = req.file ? req.file.buffer.toString("utf8") : undefined;
      const dryRun =
        req.body?.dryRun === "1" ||
        req.body?.dryRun === "true" ||
        req.body?.dryRun === true;
      const result = await runAlerts(ctx, { projectId, html, dryRun });
      res.json(result);
    }),
  );

  router.post(
    "/scheduler/cycle",
    asyncHandler(async (_req, res) => {
      await runSchedulerCycle(ctx.client, ctx.config);
      res.json({ ok: true });
    }),
  );

  return router;
}

function readUploadedHtml(req: Request): string {
  if (!req.file) {
    throw new HttpError(400, "HTML file is required (field: file)");
  }
  return req.file.buffer.toString("utf8");
}
