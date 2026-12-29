import { afterEach, describe, expect, it, vi } from "vitest";
import { api, clearSessionData, getAccessToken, queryClient, setAccessToken } from "@/api/client";

describe("session cache isolation", () => {
  afterEach(() => { queryClient.clear(); setAccessToken(null); vi.unstubAllGlobals(); });

  it("cancels and clears cached project data when a session ends", async () => {
    setAccessToken("user-a-token");
    queryClient.setQueryData(["project", "private"], { name: "Private project" });

    await clearSessionData();

    expect(getAccessToken()).toBeNull();
    expect(queryClient.getQueryData(["project", "private"])).toBeUndefined();
    expect(queryClient.getQueryCache().getAll()).toHaveLength(0);
  });

  it("accepts an empty successful action response without a JSON parse error", async () => {
    setAccessToken("local-test-token");
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(null, { status: 200 })));

    await expect(api.post<void>("/projects/local/alerts/one/acknowledge", {})).resolves.toBeUndefined();
  });

  it("still parses successful JSON responses", async () => {
    setAccessToken("local-test-token");
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response('{"id":"one"}', { status: 200, headers: { "Content-Type": "application/json" } })));

    await expect(api.get<{ id: string }>("/projects/local")).resolves.toEqual({ id: "one" });
  });
});
