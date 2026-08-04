import request from "supertest";
import { describe, expect, it } from "vitest";
import { PositonClient } from "../api/positon-client.js";
import { loadConfig } from "../config/load-config.js";
import type { AppContext } from "../app/context.js";
import { createApp } from "./server.js";

function testContext(): AppContext {
  const config = loadConfig({
    POSITON_LOGIN: "test",
    POSITON_API_KEY: "key",
    WEB_ENABLE_SCHEDULER: "0",
  });
  return {
    config,
    client: new PositonClient({
      login: config.positon.login,
      apiKey: config.positon.apiKey,
    }),
  };
}

describe("web server", () => {
  it("GET /api/health", async () => {
    const app = createApp(testContext());
    const res = await request(app).get("/api/health");
    expect(res.status).toBe(200);
    expect(res.body.ok).toBe(true);
  });

  it("GET /api/status", async () => {
    const app = createApp(testContext());
    const res = await request(app).get("/api/status");
    expect(res.status).toBe(200);
    expect(res.body.pollCron).toBeTruthy();
    expect(res.body.smtpConfigured).toBe(false);
  });

  it("serves index.html", async () => {
    const app = createApp(testContext());
    const res = await request(app).get("/");
    expect(res.status).toBe(200);
    expect(res.text).toContain('page-header__title">Positon</h1>');
  });
});
