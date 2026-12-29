// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { AuthProvider } from "./auth";
import { useAuth } from "./use-auth";

const client = vi.hoisted(() => ({
  refreshAccessToken: vi.fn(),
  get: vi.fn(),
}));

vi.mock("@/config/showcase", () => ({ frontendShowcase: true }));
vi.mock("@/api/client", () => ({
  getAccessToken: vi.fn(),
  refreshAccessToken: client.refreshAccessToken,
  setAccessToken: vi.fn(),
  clearSessionData: vi.fn(),
  api: { get: client.get },
}));

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

it("does not contact an unavailable API in showcase mode", () => {
  render(<AuthProvider><Probe /></AuthProvider>);
  expect(screen.getByText("Signed out")).toBeTruthy();
  expect(client.refreshAccessToken).not.toHaveBeenCalled();
  expect(client.get).not.toHaveBeenCalled();
});

function Probe() {
  const { user, loading } = useAuth();
  return <div>{loading ? "Loading" : user?.email ?? "Signed out"}</div>;
}
