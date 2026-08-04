export class PositonApiError extends Error {
  readonly code: number;
  readonly method: string;

  constructor(method: string, code: number, message?: string) {
    super(message ?? `Positon API error ${code} in ${method}`);
    this.name = "PositonApiError";
    this.code = code;
    this.method = method;
  }
}

export function isRetryablePositonError(code: number): boolean {
  return code === 1001;
}
