// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest";
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { ApiError } from "@/api/client";
import { LoginPage } from "@/pages/login";

const auth = vi.hoisted(() => ({ login: vi.fn() }));

vi.mock("@/contexts/use-auth", () => ({
  useAuth: () => ({ login: auth.login }),
}));

function renderLogin() {
  return render(
    <MemoryRouter initialEntries={["/login"]}>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/projects" element={<h1>Projects workspace</h1>} />
      </Routes>
    </MemoryRouter>,
  );
}

async function fillCredentials(user: ReturnType<typeof userEvent.setup>) {
  await user.type(screen.getByRole("textbox", { name: "Email address" }), "member@example.com");
  await user.type(screen.getByLabelText("Password", { selector: "input" }), "correct-horse-battery");
}

afterEach(() => {
  cleanup();
  auth.login.mockReset();
  vi.unstubAllGlobals();
});

describe("LoginPage", () => {
  it("shows local demo access only when its credential file is valid and uses normal authentication", async () => {
    const user = userEvent.setup();
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({
      ok: true,
      headers: { get: () => "application/json" },
      json: async () => ({ email: "viewer@example.test", password: "disposable-viewer-password", projectName: "Synthetic review project" }),
    }));
    renderLogin();

    expect(await screen.findByRole("heading", { name: "Explore the demo workspace" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Copy demo email" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Copy demo password" })).toBeTruthy();
    await user.click(screen.getByRole("button", { name: "Sign in to demo" }));

    expect(auth.login).toHaveBeenCalledExactlyOnceWith("viewer@example.test", "disposable-viewer-password");
    expect(await screen.findByRole("heading", { name: "Projects workspace" })).toBeTruthy();
  });

  it("places the submit button inside the form and submits on click", async () => {
    const user = userEvent.setup();
    renderLogin();
    expect(screen.getByRole("heading", { name: "Sign in" })).toHaveClass("atlas-login__title");
    await fillCredentials(user);

    const form = screen.getByRole("form");
    const button = screen.getByRole("button", { name: "Sign in" });
    expect(screen.getByRole("textbox", { name: "Email address" })).toHaveClass("h-12");
    expect(button).toHaveClass("h-12");
    expect(form.contains(button)).toBe(true);
    expect(button.getAttribute("type")).toBe("submit");

    await user.click(button);
    expect(auth.login).toHaveBeenCalledExactlyOnceWith("member@example.com", "correct-horse-battery");
    expect(await screen.findByRole("heading", { name: "Projects workspace" })).toBeTruthy();
  });

  it("provides an accessible password visibility toggle", async () => {
    const user = userEvent.setup();
    renderLogin();
    const password = screen.getByLabelText("Password", { selector: "input" });
    const showButton = screen.getByRole("button", { name: "Show password" });
    expect(password).toHaveAttribute("type", "password");
    expect(showButton).toHaveAttribute("aria-pressed", "false");

    await user.type(password, "private-value");
    await user.click(showButton);
    expect(password).toHaveAttribute("type", "text");
    expect(screen.getByRole("button", { name: "Hide password" })).toHaveAttribute("aria-pressed", "true");

    await user.click(screen.getByRole("button", { name: "Hide password" }));
    expect(password).toHaveAttribute("type", "password");
  });

  it("uses the same form handler when Enter is pressed", async () => {
    const user = userEvent.setup();
    renderLogin();
    await fillCredentials(user);
    await user.click(screen.getByLabelText("Password", { selector: "input" }));
    await user.keyboard("{Enter}");

    await waitFor(() => expect(auth.login).toHaveBeenCalledExactlyOnceWith("member@example.com", "correct-horse-battery"));
  });

  it("ignores duplicate submits while authentication is pending", async () => {
    const user = userEvent.setup();
    let finishLogin!: () => void;
    auth.login.mockReturnValueOnce(new Promise<void>((resolve) => { finishLogin = resolve; }));
    renderLogin();
    await fillCredentials(user);

    const form = screen.getByRole("form");
    fireEvent.submit(form);
    fireEvent.submit(form);

    expect(auth.login).toHaveBeenCalledTimes(1);
    expect(screen.getByRole("button", { name: "Sign in" })).toBeDisabled();
    finishLogin();
    expect(await screen.findByRole("heading", { name: "Projects workspace" })).toBeTruthy();
  });

  it("shows a generic credential error and does not expose server details", async () => {
    const user = userEvent.setup();
    auth.login.mockRejectedValueOnce(new ApiError(401, { detail: "account lookup for private-user failed" }, "private-user not found"));
    renderLogin();
    await fillCredentials(user);
    await user.click(screen.getByRole("button", { name: "Sign in" }));

    const alert = await screen.findByRole("alert");
    expect(alert.textContent).toBe("Email or password is incorrect.");
    expect(alert.textContent).not.toContain("private-user");
  });

  it("shows throttling guidance without exposing the API response", async () => {
    const user = userEvent.setup();
    auth.login.mockRejectedValueOnce(new ApiError(429, { detail: "throttle bucket hash" }, "throttle bucket hash"));
    renderLogin();
    await fillCredentials(user);
    await user.click(screen.getByRole("button", { name: "Sign in" }));

    const alert = await screen.findByRole("alert");
    expect(alert.textContent).toBe("Too many sign-in attempts. Please wait and try again.");
    expect(alert.textContent).not.toContain("throttle bucket");
  });

  it("uses safe service and network messages", async () => {
    const user = userEvent.setup();
    auth.login.mockRejectedValueOnce(new ApiError(500, { detail: "mongo-secret-host" }, "mongo-secret-host"));
    renderLogin();
    await fillCredentials(user);
    await user.click(screen.getByRole("button", { name: "Sign in" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Sign-in is temporarily unavailable.");
    expect(screen.getByRole("alert").textContent).not.toContain("mongo-secret-host");

    auth.login.mockRejectedValueOnce(new TypeError("Failed to fetch private endpoint"));
    await user.click(screen.getByLabelText("Email address"));
    await user.click(screen.getByRole("button", { name: "Sign in" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Unable to reach LLMQ.");
    expect(screen.getByRole("alert").textContent).not.toContain("private endpoint");
  });
});
