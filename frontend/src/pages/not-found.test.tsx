// @vitest-environment jsdom
import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it } from "vitest";
import { AuthContext, type AuthContextType } from "@/contexts/auth-context";
import { NotFoundPage } from "./not-found";

function renderPage(user: AuthContextType["user"]) {
  const auth: AuthContextType = {
    user,
    loading: false,
    login: async () => {},
    logout: async () => {},
    refreshUser: async () => {},
  };
  render(
    <AuthContext.Provider value={auth}>
      <MemoryRouter><NotFoundPage /></MemoryRouter>
    </AuthContext.Provider>,
  );
}

describe("NotFoundPage", () => {
  it("offers home to a signed-out visitor", () => {
    renderPage(null);
    expect(screen.getByRole("heading", { level: 1, name: "Page not found" })).toBeTruthy();
    expect(screen.getByRole("link", { name: "Back to home" }).getAttribute("href")).toBe("/");
  });

  it("offers projects to a signed-in visitor", () => {
    renderPage({ id: "user-1", email: "viewer@example.test" });
    expect(screen.getByRole("link", { name: "Back to projects" }).getAttribute("href")).toBe("/projects");
  });
});
