// @vitest-environment jsdom
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { AuthProvider } from "./auth";
import { useAuth } from "./use-auth";

const client = vi.hoisted(() => ({
  getAccessToken: vi.fn(() => null),
  refreshAccessToken: vi.fn(async () => "token"),
  get: vi.fn(async () => ({ id: "u1", email: "member@example.test" })),
  setAccessToken: vi.fn(),
  clearSessionData: vi.fn(async () => {}),
}));

vi.mock("@/config/showcase", () => ({ frontendShowcase: false }));
vi.mock("@/api/client", () => ({
  getAccessToken: client.getAccessToken,
  refreshAccessToken: client.refreshAccessToken,
  setAccessToken: client.setAccessToken,
  clearSessionData: client.clearSessionData,
  api: { get: client.get },
}));

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe("normal auth bootstrap", () => {
  it("restores an existing session through the refresh cookie on reload", async () => {
    render(<AuthProvider><Probe /></AuthProvider>);
    await waitFor(() => expect(screen.getByText("member@example.test")).toBeTruthy());
    expect(client.refreshAccessToken).toHaveBeenCalledOnce();
    expect(client.get).toHaveBeenCalledWith("/me");
  });
});

function Probe() {
  const { user, loading } = useAuth();
  return <div>{loading ? "Loading" : user?.email ?? "Signed out"}</div>;
}
