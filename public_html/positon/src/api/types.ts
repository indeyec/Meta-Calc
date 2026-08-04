export type PositonMethod =
  | "PingAPI"
  | "GetBalance"
  | "SearchRegion"
  | "GetDirectoryList"
  | "GetProjectsList"
  | "GetProjectParams"
  | "GetPhraseChecks"
  | "GetProjectStatistic"
  | "GetDateChecks"
  | "CreateProject"
  | "PhrasesAdd"
  | "StartProject"
  | "DeleteProject";

export interface PositonApiResponse<T> {
  data: T;
  error: number;
}

export interface PingParams {
  Ping: 1;
}

export interface PingResult {
  Result: 1;
}

export interface BalanceResult {
  Units: number;
}

export interface SearchRegionParams {
  Searcher: string;
  Region: string;
}

export interface SearchRegionResult {
  Searchers: string[];
}

export interface DirectoryEntry {
  DirectoryID: number;
  Name: string;
  SortNumber: number;
}

export interface ProjectListEntry {
  ProjectID: number;
  Name: string;
  DirectoryID: number;
  SortNumber: number;
  DateCreate: string;
  DateLastCheck: string;
  FrequencyMode: number;
  FrequencyDays: string;
  FrequencyHour: number;
  PhrasesAll: number;
  RequestsAll: number;
  RequestsUp: number;
  RequestsDown: number;
  RequestsVisibile: number;
  RequestsTop3: number;
  RequestsTop10: number;
  CheckNow: number;
  CheckTimer: string;
}

export interface GetProjectParamsInput {
  ProjectID: number;
  ShowProject?: 0 | 1;
  ShowGroups?: 0 | 1;
  ShowPhrases?: 0 | 1;
  ShowLastCheck?: 0 | 1;
  ShowPreviousCheck?: 0 | 1;
  DateCheck?: string;
}

export interface PhrasePositions {
  BySearchers: number[];
}

export interface PhraseData {
  PhraseID: number;
  Name: string;
  SortNumber: number;
  DateCreate: string;
  Wordstat: number;
  PositionsLast?: PhrasePositions;
  PositionsPrev?: PhrasePositions;
}

export interface GroupData {
  GroupID: number;
  Name: string;
  SortNumber: number;
  DateCreate: string;
  Domains: string[];
  Searchers: string[];
  Statistics: string;
  PhrasesAll: number;
  RequestsAll: number;
  RequestsVisibile: number;
  Phrases: PhraseData[];
}

export interface ProjectParamsResult {
  ProjectID: number;
  Name: string;
  DirectoryID: number;
  SortNumber: number;
  DateCreate: string;
  DateLastCheck: string;
  FrequencyMode: number;
  FrequencyDays: string;
  FrequencyHour: number;
  PhrasesAll: number;
  RequestsAll: number;
  RequestsUp: number;
  RequestsDown: number;
  RequestsVisibile: number;
  RequestsTop3: number;
  RequestsTop10: number;
  CheckNow: number;
  CheckTimer: string;
  Groups?: GroupData[];
}

export interface GetPhraseChecksParams {
  PhraseID: number;
}

export interface PhraseChecksResult {
  ProjectID: number;
  GroupID: number;
  Name: string;
  SortNumber: number;
  DateCreate: string;
  Wordstat: number;
  CheckDate: string[];
  Searchers: string[];
  Positions: {
    BySearchers: number[][];
  };
}

export interface GetProjectStatisticParams {
  ProjectID: number;
  DateBegin?: string;
  DateEnd?: string;
}

export interface SearcherStatistic {
  Searcher: string;
  Visibility: number;
  Top3: number;
  Top10: number;
  Top30: number;
}

export interface DayStatistic {
  DateCheck: string;
  AllSearchers: Omit<SearcherStatistic, "Searcher">;
  Searchers: SearcherStatistic[];
}

export interface ProjectStatisticResult {
  ProjectID: number;
  DateBegin: string;
  DateEnd: string;
  Statistic: DayStatistic[];
}

export interface GetDateChecksParams {
  ProjectID: number;
}

export interface DateChecksResult {
  ProjectID: number;
  DateCreate: string;
  DateLastCheck: string;
  DateChecks: string[];
}

export interface CreateProjectParams {
  ProjectName: string;
  ProjectCheckMode: 0 | 1 | 2;
  ProjectCheckDay: string;
  ProjectCheckHour: number;
  GroupName: string;
  Domains: string[];
  Searchers: string[];
  Phrases: string[];
  DirectoryID?: number;
}

export interface CreateProjectResult {
  ProjectID: number;
  Result: "success" | "error";
  Description: string;
}

export interface PhrasesAddParams {
  ProjectID: number;
  Phrases: string[];
  GroupID?: number;
}

export interface ActionResult {
  Result: "success" | "error";
  Description: string;
}

export interface StartProjectParams {
  ProjectIDs: number[];
}

export interface StartProjectEntry {
  ProjectID: number;
  Result: "success" | "error";
  Description: string;
  ErrorCode: number;
}

export interface DeleteProjectParams {
  ProjectID: number;
}

/** Formal empty param used by several methods */
export type FormalZeroParam = [0];

export interface PositonClientConfig {
  login: string;
  apiKey: string;
  baseUrl?: string;
  fetchImpl?: typeof fetch;
}
