export type ViewMode = "input" | "result";

export interface AppState {
  mode: ViewMode;
  phraseText: string;
}
