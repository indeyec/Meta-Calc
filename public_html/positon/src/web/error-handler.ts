import type { NextFunction, Request, Response } from "express";
import { PositonApiError } from "../api/errors.js";

export class HttpError extends Error {
  readonly status: number;

  constructor(status: number, message: string) {
    super(message);
    this.name = "HttpError";
    this.status = status;
  }
}

export function asyncHandler(
  fn: (req: Request, res: Response, next: NextFunction) => Promise<void>,
) {
  return (req: Request, res: Response, next: NextFunction): void => {
    fn(req, res, next).catch(next);
  };
}

export function errorHandler(
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction,
): void {
  if (err instanceof HttpError) {
    res.status(err.status).json({ error: err.message });
    return;
  }
  if (err instanceof PositonApiError) {
    res.status(502).json({ error: err.message, code: err.code });
    return;
  }
  if (err instanceof Error && err.message.includes("Missing required config")) {
    res.status(500).json({ error: err.message });
    return;
  }
  const message = err instanceof Error ? err.message : "Internal server error";
  console.error("[web]", err);
  res.status(500).json({ error: message });
}
