import { describe, expect, it } from "vitest";
import {
  POSITON_MOUNT_PATH,
  redirectPositonTrailingSlash,
  shouldProxyToPositon,
} from "./positon-proxy";

describe("positon-proxy", () => {
  it("detects positon mount paths", () => {
    expect(shouldProxyToPositon("/positon")).toBe(true);
    expect(shouldProxyToPositon("/positon/")).toBe(true);
    expect(shouldProxyToPositon("/positon/api/status")).toBe(true);
    expect(shouldProxyToPositon("/positon-extra")).toBe(false);
    expect(shouldProxyToPositon("/report")).toBe(false);
  });

  it("redirects /positon to trailing slash", () => {
    const headers: Record<string, string> = {};
    let statusCode = 0;
    let body = "";

    const redirected = redirectPositonTrailingSlash(POSITON_MOUNT_PATH, {
      get statusCode() {
        return statusCode;
      },
      set statusCode(value: number) {
        statusCode = value;
      },
      setHeader(name: string, value: string) {
        headers[name] = value;
      },
      end(chunk?: string) {
        body = chunk ?? "";
      },
    } as never);

    expect(redirected).toBe(true);
    expect(statusCode).toBe(308);
    expect(headers.Location).toBe("/positon/");
    expect(body).toBe("");
  });
});
