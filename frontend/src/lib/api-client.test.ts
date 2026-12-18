import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { apiClient, reportDownloadUrl } from "./api-client";
import { resetMockStateForTests } from "./mock/store";

function respond(status: number, body: unknown = {}): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

describe("apiClient", () => {
  beforeEach(() => {
    window.sessionStorage.clear();
    resetMockStateForTests();
  });
  afterEach(() => vi.unstubAllGlobals());

  it("shows an error, not sample data, when a real endpoint answers 501", async () => {
    const error = { error: { code: "not_implemented", message: "x", correlation_id: "c" } };
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(respond(501, error)));
    await expect(apiClient.listPatients()).rejects.toMatchObject({ status: 501 });
  });

  it("never mocks auth calls", async () => {
    const error = { error: { code: "invalid_credentials", message: "x", correlation_id: "c" } };
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(respond(401, error)));
    await expect(apiClient.login("a@b.co", "pw")).rejects.toMatchObject({
      status: 401,
      code: "invalid_credentials",
    });
  });

  it("does not use sample data when the server is unreachable", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new TypeError("failed")));
    await expect(apiClient.getScan("1")).rejects.toMatchObject({ status: 0, code: "network" });
  });

  it("points the report download at the real endpoint", () => {
    expect(reportDownloadUrl("abc")).toMatch(/\/reports\/abc\/download$/);
  });
});
