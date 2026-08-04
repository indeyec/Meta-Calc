export interface AlertRulesConfig {
  /** Notify when position improves by at least this many places */
  minImproveDelta: number;
  /** Notify when position declines by at least this many places */
  minDeclineDelta: number;
  /** Notify on enter/exit TOP20 */
  top20EnterExit: boolean;
  /** Notify when landing URL changes between snapshots */
  landingUrlChanged: boolean;
}

export interface AppConfig {
  positon: {
    login: string;
    apiKey: string;
    baseUrl: string;
  };
  smtp: {
    host: string;
    port: number;
    user: string;
    pass: string;
    from: string;
    to: string;
  };
  scheduler: {
    pollCron: string;
    alertDedupHours: number;
  };
  storage: {
    snapshotDbPath: string;
  };
  web: {
    port: number;
    enableScheduler: boolean;
  };
  projectIds: number[];
  alerts: AlertRulesConfig;
}

export const DEFAULT_ALERT_RULES: AlertRulesConfig = {
  minImproveDelta: 1,
  minDeclineDelta: 1,
  top20EnterExit: true,
  landingUrlChanged: true,
};

export const DEFAULT_BASE_URL = "http://positon.ru/api-json-v2/";
