import { PositonApiError } from "./errors.js";
import type {
  ActionResult,
  BalanceResult,
  CreateProjectParams,
  CreateProjectResult,
  DateChecksResult,
  DeleteProjectParams,
  FormalZeroParam,
  GetDateChecksParams,
  GetPhraseChecksParams,
  GetProjectParamsInput,
  GetProjectStatisticParams,
  PhraseChecksResult,
  PingParams,
  PingResult,
  PositonApiResponse,
  PositonClientConfig,
  PositonMethod,
  ProjectListEntry,
  ProjectParamsResult,
  ProjectStatisticResult,
  PhrasesAddParams,
  SearchRegionParams,
  SearchRegionResult,
  StartProjectEntry,
  StartProjectParams,
  DirectoryEntry,
} from "./types.js";

const DEFAULT_BASE_URL = "http://positon.ru/api-json-v2/";

export class PositonClient {
  private readonly login: string;
  private readonly apiKey: string;
  private readonly baseUrl: string;
  private readonly fetchImpl: typeof fetch;

  constructor(config: PositonClientConfig) {
    this.login = config.login;
    this.apiKey = config.apiKey;
    this.baseUrl = config.baseUrl ?? DEFAULT_BASE_URL;
    this.fetchImpl = config.fetchImpl ?? fetch;
  }

  async callMethod<TData>(
    method: PositonMethod,
    param: unknown,
  ): Promise<TData> {
    const body = new URLSearchParams({
      login: this.login,
      key: this.apiKey,
      method,
      param: JSON.stringify(param),
    });

    const response = await this.fetchImpl(this.baseUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body,
    });

    if (!response.ok) {
      throw new Error(
        `Positon HTTP ${response.status} ${response.statusText} (${method})`,
      );
    }

    const payload = (await response.json()) as PositonApiResponse<TData>;
    if (payload.error !== 0) {
      throw new PositonApiError(method, payload.error);
    }

    return payload.data;
  }

  ping(): Promise<PingResult> {
    const param: PingParams = { Ping: 1 };
    return this.callMethod<PingResult>("PingAPI", param);
  }

  getBalance(): Promise<BalanceResult> {
    const param: FormalZeroParam = [0];
    return this.callMethod<BalanceResult>("GetBalance", param);
  }

  searchRegion(params: SearchRegionParams): Promise<SearchRegionResult> {
    return this.callMethod<SearchRegionResult>("SearchRegion", params);
  }

  getDirectoryList(): Promise<DirectoryEntry[]> {
    const param: FormalZeroParam = [0];
    return this.callMethod<DirectoryEntry[]>("GetDirectoryList", param);
  }

  getProjectsList(): Promise<ProjectListEntry[]> {
    const param: FormalZeroParam = [0];
    return this.callMethod<ProjectListEntry[]>("GetProjectsList", param);
  }

  getProjectParams(params: GetProjectParamsInput): Promise<ProjectParamsResult> {
    return this.callMethod<ProjectParamsResult>("GetProjectParams", params);
  }

  getPhraseChecks(params: GetPhraseChecksParams): Promise<PhraseChecksResult> {
    return this.callMethod<PhraseChecksResult>("GetPhraseChecks", params);
  }

  getProjectStatistic(
    params: GetProjectStatisticParams,
  ): Promise<ProjectStatisticResult> {
    return this.callMethod<ProjectStatisticResult>("GetProjectStatistic", params);
  }

  getDateChecks(params: GetDateChecksParams): Promise<DateChecksResult> {
    return this.callMethod<DateChecksResult>("GetDateChecks", params);
  }

  createProject(params: CreateProjectParams): Promise<CreateProjectResult> {
    return this.callMethod<CreateProjectResult>("CreateProject", params);
  }

  phrasesAdd(params: PhrasesAddParams): Promise<ActionResult> {
    return this.callMethod<ActionResult>("PhrasesAdd", params);
  }

  startProject(params: StartProjectParams): Promise<StartProjectEntry[]> {
    return this.callMethod<StartProjectEntry[]>("StartProject", params);
  }

  deleteProject(params: DeleteProjectParams): Promise<ActionResult> {
    return this.callMethod<ActionResult>("DeleteProject", params);
  }
}

export function createPositonClientFromEnv(
  env: NodeJS.ProcessEnv = process.env,
): PositonClient {
  const login = env.POSITON_LOGIN;
  const apiKey = env.POSITON_API_KEY;
  if (!login || !apiKey) {
    throw new Error("POSITON_LOGIN and POSITON_API_KEY are required");
  }
  return new PositonClient({ login, apiKey });
}
