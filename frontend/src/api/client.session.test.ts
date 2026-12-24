import { afterEach, describe, expect, it } from "vitest";
import { clearSessionData, getAccessToken, queryClient, setAccessToken } from "@/api/client";

describe("session cache isolation", () => {
  afterEach(() => queryClient.clear());

  it("cancels and clears cached project data when a session ends", async () => {
    setAccessToken("user-a-token");
    queryClient.setQueryData(["project", "private"], { name: "Private project" });

    await clearSessionData();

    expect(getAccessToken()).toBeNull();
    expect(queryClient.getQueryData(["project", "private"])).toBeUndefined();
    expect(queryClient.getQueryCache().getAll()).toHaveLength(0);
  });
});
