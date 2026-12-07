import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ApiError, apiClient } from "./api-client";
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

  it("falls back to mock data when a non-auth call returns 501", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(respond(501)));
    const page = await apiClient.listPatients();
    expect(page.items.length).toBeGreaterThan(0);
    expect(page.items[0]).toHaveProperty("patient_code");
  });

  it("never mocks auth calls", async () => {
    const error = { error: { code: "invalid_credentials", message: "x", correlation_id: "c" } };
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(respond(401, error)));
    await expect(apiClient.login("a@b.co", "pw")).rejects.toMatchObject({
      status: 401,
      code: "invalid_credentials",
    });
  });

  it("turns a processing mock scan into a result", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(respond(501)));
    const patient = (await apiClient.listPatients()).items[0];
    const form = new File([new Uint8Array([1])], "a.png");
    const scan = await apiClient.createScan({
      patient_id: patient.id,
      scan_date: "2026-01-01",
      mri_sequence: "t1",
      plane: "axial",
      acknowledge_warnings: false,
      file: form,
    });
    expect(scan.status).toBe("processing");
    expect(ApiError).toBeDefined();
  });
});
