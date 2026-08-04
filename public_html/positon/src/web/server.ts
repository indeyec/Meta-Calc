import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import express from "express";
import type { AppContext } from "../app/context.js";
import { createApiRouter } from "./routes.js";
import { errorHandler } from "./error-handler.js";

const packageRoot = join(dirname(fileURLToPath(import.meta.url)), "..", "..");

export function createApp(ctx: AppContext): express.Application {
  const app = express();
  const publicDir = join(packageRoot, "public");

  app.use(express.json({ limit: "1mb" }));
  app.use("/api", createApiRouter(ctx));
  app.use(express.static(publicDir));

  app.use((req, res, next) => {
    if (req.method !== "GET" || req.path.startsWith("/api")) {
      next();
      return;
    }
    res.sendFile(join(publicDir, "index.html"), (err) => {
      if (err) next(err);
    });
  });

  app.use((_req, res) => {
    res.status(404).json({ error: "Not found" });
  });

  app.use(errorHandler);
  return app;
}
