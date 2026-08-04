import { spawn } from "node:child_process";
import { execSync } from "node:child_process";
import { existsSync, statSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const distIndex = join(root, "dist", "index.html");
const positonDir = join(root, "positon");
const positonMain = join(positonDir, "dist", "web", "main.js");
const positonRoutesSrc = join(positonDir, "src", "web", "routes.ts");
const positonRoutesDist = join(positonDir, "dist", "web", "routes.js");
const tsxBin = join(
  root,
  "node_modules",
  ".bin",
  process.platform === "win32" ? "tsx.cmd" : "tsx",
);

function isPositonDistStale(): boolean {
  if (!existsSync(positonMain) || !existsSync(positonRoutesDist)) {
    return true;
  }
  if (!existsSync(positonRoutesSrc)) {
    return false;
  }
  return statSync(positonRoutesSrc).mtimeMs > statSync(positonRoutesDist).mtimeMs;
}

function ensurePositonBuilt(): void {
  if (!isPositonDistStale()) {
    return;
  }

  console.log("Building positon…");
  execSync("npm run build", { cwd: positonDir, stdio: "inherit" });
}

function startPositon(): ReturnType<typeof spawn> | null {
  if (process.env.POSITON_UPSTREAM_URL === "0") {
    return null;
  }

  ensurePositonBuilt();

  const port = process.env.POSITON_WEB_PORT ?? "3002";
  const child = spawn("node", ["dist/web/main.js"], {
    cwd: positonDir,
    stdio: "inherit",
    env: {
      ...process.env,
      WEB_PORT: port,
      WEB_ENABLE_SCHEDULER: process.env.POSITON_ENABLE_SCHEDULER ?? "1",
    },
    shell: process.platform === "win32",
  });

  child.on("exit", (code) => {
    if (code && code !== 0) {
      console.error(`Positon exited with code ${code}`);
    }
  });

  return child;
}

if (!existsSync(distIndex)) {
  execSync("npm run build", { cwd: root, stdio: "inherit" });
}

if (!process.env.STATIC_DIR) {
  process.env.STATIC_DIR = join(root, "dist");
}

if (!process.env.HOST) {
  process.env.HOST = "0.0.0.0";
}

if (!process.env.POSITON_UPSTREAM_URL) {
  const positonPort = process.env.POSITON_WEB_PORT ?? "3002";
  process.env.POSITON_UPSTREAM_URL = `http://127.0.0.1:${positonPort}`;
}

const positonChild = startPositon();

const child = spawn(tsxBin, ["server/index.ts"], {
  cwd: root,
  stdio: "inherit",
  env: process.env,
  shell: process.platform === "win32",
});

function shutdown(code = 0): void {
  if (!positonChild?.killed) {
    positonChild?.kill();
  }
  if (!child.killed) {
    child.kill();
  }
  process.exit(code);
}

child.on("exit", (code) => {
  shutdown(code ?? 0);
});

process.on("SIGINT", () => shutdown(0));
process.on("SIGTERM", () => shutdown(0));
