import { describe, expect, it } from "vitest";
import { isSmtpConfigured, loadConfig } from "./load-config.js";

describe("loadConfig", () => {
  it("loads positon credentials and defaults", () => {
    const config = loadConfig({
      POSITON_LOGIN: "seoavrora",
      POSITON_API_KEY: "test-key",
    });

    expect(config.positon.login).toBe("seoavrora");
    expect(config.positon.apiKey).toBe("test-key");
    expect(config.scheduler.alertDedupHours).toBe(24);
    expect(config.alerts.top20EnterExit).toBe(true);
    expect(config.projectIds).toEqual([]);
    expect(config.web.port).toBe(3000);
    expect(config.web.enableScheduler).toBe(true);
  });

  it("parses PROJECT_IDS", () => {
    const config = loadConfig({
      POSITON_LOGIN: "a",
      POSITON_API_KEY: "b",
      PROJECT_IDS: "1, 42, 100",
    });
    expect(config.projectIds).toEqual([1, 42, 100]);
  });

  it("throws when positon credentials missing", () => {
    expect(() => loadConfig({})).toThrow(/POSITON_LOGIN/);
  });

  it("throws on invalid PROJECT_IDS", () => {
    expect(() =>
      loadConfig({
        POSITON_LOGIN: "a",
        POSITON_API_KEY: "b",
        PROJECT_IDS: "abc",
      }),
    ).toThrow(/PROJECT_IDS/);
  });
});

describe("isSmtpConfigured", () => {
  it("false when smtp incomplete", () => {
    const config = loadConfig({
      POSITON_LOGIN: "a",
      POSITON_API_KEY: "b",
    });
    expect(isSmtpConfigured(config)).toBe(false);
  });

  it("true when host, from, to set", () => {
    const config = loadConfig({
      POSITON_LOGIN: "a",
      POSITON_API_KEY: "b",
      SMTP_HOST: "smtp.example.com",
      SMTP_FROM: "bot@example.com",
      ALERT_EMAIL_TO: "ops@example.com",
    });
    expect(isSmtpConfigured(config)).toBe(true);
  });
});
