import { describe, expect, it } from "vitest";
import { mkdirSync, writeFileSync, rmSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { createApp } from "./app";
import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";

function createTempStaticDir(): string {
  const dir = join(tmpdir(), `meta-calc-static-${Date.now()}-${Math.random()}`);
  mkdirSync(join(dir, "assets"), { recursive: true });
  writeFileSync(join(dir, "index.html"), "<!doctype html><title>App</title>", "utf8");
  writeFileSync(join(dir, "assets", "app.js"), "console.log('ok');", "utf8");
  return dir;
}

async function withStaticServer(
  staticDir: string,
  run: (baseUrl: string) => Promise<void>,
): Promise<void> {
  const app = createApp({ staticDir });
  const server: Server = createServer(app);

  await new Promise<void>((resolve) => {
    server.listen(0, "127.0.0.1", () => resolve());
  });

  const address = server.address() as AddressInfo;
  const baseUrl = `http://127.0.0.1:${address.port}`;

  try {
    await run(baseUrl);
  } finally {
    await new Promise<void>((resolve, reject) => {
      server.close((error) => (error ? reject(error) : resolve()));
    });
    rmSync(staticDir, { recursive: true, force: true });
  }
}

describe("static file serving", () => {
  it("serves index.html for /", async () => {
    const staticDir = createTempStaticDir();
    await withStaticServer(staticDir, async (baseUrl) => {
      const response = await fetch(baseUrl);
      expect(response.status).toBe(200);
      expect(response.headers.get("content-type")).toContain("text/html");
      await expect(response.text()).resolves.toContain("<title>App</title>");
    });
  });

  it("serves asset files", async () => {
    const staticDir = createTempStaticDir();
    await withStaticServer(staticDir, async (baseUrl) => {
      const response = await fetch(`${baseUrl}/assets/app.js`);
      expect(response.status).toBe(200);
      expect(response.headers.get("content-type")).toContain("javascript");
      await expect(response.text()).resolves.toContain("console.log");
    });
  });

  it("falls back to index.html for unknown routes", async () => {
    const staticDir = createTempStaticDir();
    await withStaticServer(staticDir, async (baseUrl) => {
      const response = await fetch(`${baseUrl}/unknown-route`);
      expect(response.status).toBe(200);
      await expect(response.text()).resolves.toContain("<title>App</title>");
    });
  });

  it("does not serve static for /api routes", async () => {
    const staticDir = createTempStaticDir();
    await withStaticServer(staticDir, async (baseUrl) => {
      const response = await fetch(`${baseUrl}/api/health`);
      expect(response.status).toBe(200);
      expect(response.headers.get("content-type")).toContain("application/json");
    });
  });
});
