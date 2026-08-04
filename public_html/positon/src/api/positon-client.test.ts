import { describe, expect, it, vi } from "vitest";
import { PositonApiError } from "./errors.js";
import { PositonClient } from "./positon-client.js";

function mockFetch(body: unknown, status = 200): typeof fetch {
  return vi.fn().mockResolvedValue({
    ok: status >= 200 && status < 300,
    status,
    statusText: status === 200 ? "OK" : "Error",
    json: async () => body,
  }) as unknown as typeof fetch;
}

describe("PositonClient", () => {
  it("PingAPI sends form body and parses success", async () => {
    const fetchImpl = mockFetch({ data: { Result: 1 }, error: 0 });
    const client = new PositonClient({
      login: "user",
      apiKey: "key",
      fetchImpl,
    });

    const result = await client.ping();
    expect(result).toEqual({ Result: 1 });

    const call = (fetchImpl as ReturnType<typeof vi.fn>).mock.calls[0];
    expect(call[0]).toBe("http://positon.ru/api-json-v2/");
    const init = call[1] as RequestInit;
    expect(init.method).toBe("POST");
    const params = new URLSearchParams(init.body as string);
    expect(params.get("login")).toBe("user");
    expect(params.get("key")).toBe("key");
    expect(params.get("method")).toBe("PingAPI");
    expect(JSON.parse(params.get("param")!)).toEqual({ Ping: 1 });
  });

  it("GetBalance parses Units", async () => {
    const fetchImpl = mockFetch({ data: { Units: 42.5 }, error: 0 });
    const client = new PositonClient({
      login: "u",
      apiKey: "k",
      fetchImpl,
    });

    const result = await client.getBalance();
    expect(result.Units).toBe(42.5);

    const params = new URLSearchParams(
      ((fetchImpl as ReturnType<typeof vi.fn>).mock.calls[0][1] as RequestInit)
        .body as string,
    );
    expect(JSON.parse(params.get("param")!)).toEqual([0]);
  });

  it("throws PositonApiError when error !== 0", async () => {
    const fetchImpl = mockFetch({ data: [], error: 1 });
    const client = new PositonClient({
      login: "u",
      apiKey: "bad",
      fetchImpl,
    });

    await expect(client.ping()).rejects.toBeInstanceOf(PositonApiError);
    await expect(client.ping()).rejects.toMatchObject({
      code: 1,
      method: "PingAPI",
    });
  });

  it("throws on HTTP error", async () => {
    const fetchImpl = mockFetch({}, 500);
    const client = new PositonClient({
      login: "u",
      apiKey: "k",
      fetchImpl,
    });

    await expect(client.ping()).rejects.toThrow(/HTTP 500/);
  });
});

describe("createPositonClientFromEnv", () => {
  it("requires env vars", async () => {
    const { createPositonClientFromEnv } = await import("./positon-client.js");
    expect(() => createPositonClientFromEnv({})).toThrow(
      /POSITON_LOGIN and POSITON_API_KEY/,
    );
  });
});
