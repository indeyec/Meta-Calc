import { PositonClient } from "../api/positon-client.js";
import { loadConfig, isSmtpConfigured } from "../config/load-config.js";
import type { AppConfig } from "../config/types.js";

export interface AppContext {
  config: AppConfig;
  client: PositonClient;
}

export function createAppContext(env: NodeJS.ProcessEnv = process.env): AppContext {
  const config = loadConfig(env);
  const client = new PositonClient({
    login: config.positon.login,
    apiKey: config.positon.apiKey,
    baseUrl: config.positon.baseUrl,
  });
  return { config, client };
}

export function getAppStatus(config: AppConfig): {
  smtpConfigured: boolean;
  pollCron: string;
  projectIds: number[];
  snapshotDbPath: string;
} {
  return {
    smtpConfigured: isSmtpConfigured(config),
    pollCron: config.scheduler.pollCron,
    projectIds: config.projectIds,
    snapshotDbPath: config.storage.snapshotDbPath,
  };
}
