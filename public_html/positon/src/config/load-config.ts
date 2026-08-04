import type { AlertRulesConfig, AppConfig } from "./types.js";
import { DEFAULT_ALERT_RULES, DEFAULT_BASE_URL } from "./types.js";

function requireNonEmpty(value: string | undefined, name: string): string {
  const trimmed = value?.trim();
  if (!trimmed) {
    throw new Error(`Missing required config: ${name}`);
  }
  return trimmed;
}

function parseIntEnv(
  value: string | undefined,
  name: string,
  defaultValue: number,
): number {
  if (value === undefined || value.trim() === "") {
    return defaultValue;
  }
  const parsed = Number.parseInt(value, 10);
  if (Number.isNaN(parsed)) {
    throw new Error(`Invalid integer config ${name}: ${value}`);
  }
  return parsed;
}

function parseProjectIds(value: string | undefined): number[] {
  if (!value?.trim()) {
    return [];
  }
  return value
    .split(",")
    .map((part) => part.trim())
    .filter(Boolean)
    .map((part) => {
      const id = Number.parseInt(part, 10);
      if (Number.isNaN(id)) {
        throw new Error(`Invalid PROJECT_IDS entry: ${part}`);
      }
      return id;
    });
}

function parseAlertRules(env: NodeJS.ProcessEnv): AlertRulesConfig {
  return {
    minImproveDelta: parseIntEnv(
      env.ALERT_MIN_IMPROVE_DELTA,
      "ALERT_MIN_IMPROVE_DELTA",
      DEFAULT_ALERT_RULES.minImproveDelta,
    ),
    minDeclineDelta: parseIntEnv(
      env.ALERT_MIN_DECLINE_DELTA,
      "ALERT_MIN_DECLINE_DELTA",
      DEFAULT_ALERT_RULES.minDeclineDelta,
    ),
    top20EnterExit: env.ALERT_TOP20_ENTER_EXIT !== "0",
    landingUrlChanged: env.ALERT_LANDING_URL_CHANGED !== "0",
  };
}

export function loadConfig(env: NodeJS.ProcessEnv = process.env): AppConfig {
  return {
    positon: {
      login: requireNonEmpty(env.POSITON_LOGIN, "POSITON_LOGIN"),
      apiKey: requireNonEmpty(env.POSITON_API_KEY, "POSITON_API_KEY"),
      baseUrl: env.POSITON_BASE_URL?.trim() || DEFAULT_BASE_URL,
    },
    smtp: {
      host: env.SMTP_HOST?.trim() ?? "",
      port: parseIntEnv(env.SMTP_PORT, "SMTP_PORT", 587),
      user: env.SMTP_USER?.trim() ?? "",
      pass: env.SMTP_PASS?.trim() ?? "",
      from: env.SMTP_FROM?.trim() ?? "",
      to: env.ALERT_EMAIL_TO?.trim() ?? "",
    },
    scheduler: {
      pollCron: env.POLL_CRON?.trim() || "*/30 * * * *",
      alertDedupHours: parseIntEnv(
        env.ALERT_DEDUP_HOURS,
        "ALERT_DEDUP_HOURS",
        24,
      ),
    },
    storage: {
      snapshotDbPath:
        env.SNAPSHOT_DB_PATH?.trim() || "./data/snapshots.db",
    },
    web: {
      port: parseIntEnv(env.WEB_PORT, "WEB_PORT", 3000),
      enableScheduler: env.WEB_ENABLE_SCHEDULER !== "0",
    },
    projectIds: parseProjectIds(env.PROJECT_IDS),
    alerts: parseAlertRules(env),
  };
}

export function isSmtpConfigured(config: AppConfig): boolean {
  return Boolean(
    config.smtp.host &&
      config.smtp.from &&
      config.smtp.to,
  );
}
