import { screen, waitFor } from "@testing-library/react";
import { Route, Routes, useLocation } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/contexts/AuthContext", () => ({ useAuth: vi.fn() }));
vi.mock("@/contexts/ThemeProvider", () => ({ useTheme: vi.fn() }));

import { useAuth } from "@/contexts/AuthContext";
import { useTheme } from "@/contexts/ThemeProvider";
import LoginPage from "./LoginPage";
import { renderWithRouter } from "@/test/utils";

const mockedAuth = vi.mocked(useAuth);
const mockedTheme = vi.mocked(useTheme);

function MfaLocation() {
  const location = useLocation();
  return <div>MFA route: {(location.state as { mfaToken?: string })?.mfaToken}</div>;
}

function renderLoginPage() {
  return renderWithRouter(
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/mfa-challenge" element={<MfaLocation />} />
      <Route path="/" element={<div>Home</div>} />
    </Routes>,
    { route: "/login" }
  );
}

describe("LoginPage", () => {
  const login = vi.fn();
  const toggle = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
    mockedAuth.mockReturnValue({
      user: null,
      isAuthenticated: false,
      isLoading: false,
      login,
      completeMfa: vi.fn(),
      logout: vi.fn(),
      updateUser: vi.fn(),
    });
    mockedTheme.mockReturnValue({
      preference: "light",
      resolvedTheme: "light",
      accentPalette: "teal",
      accentColor: "#0BC8B5",
      setTheme: vi.fn(),
      setAccentPalette: vi.fn(),
      setCustomAccent: vi.fn(),
      toggle,
    });
  });

  it("renders the login form and theme toggle", () => {
    renderLoginPage();
    expect(screen.getByRole("heading", { name: "Welcome back" })).toBeInTheDocument();
    expect(screen.getByLabelText("Email Address")).toBeInTheDocument();
    expect(screen.getByLabelText("Password")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Switch to Dark theme" })).toBeInTheDocument();
  });

  it("toggles password visibility and theme preference", async () => {
    const { user } = renderLoginPage();
    const password = screen.getByLabelText("Password");
    expect(password).toHaveAttribute("type", "password");

    await user.click(screen.getByRole("button", { name: "Show password" }));
    expect(password).toHaveAttribute("type", "text");
    expect(screen.getByRole("button", { name: "Hide password" })).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Switch to Dark theme" }));
    expect(toggle).toHaveBeenCalledTimes(1);
  });

  it("submits trimmed credentials and navigates to the MFA challenge when required", async () => {
    login.mockResolvedValue({ kind: "mfa_required", mfaToken: "mfa-abc" });
    const { user } = renderLoginPage();

    await user.type(screen.getByLabelText("Email Address"), "  admin@example.edu  ");
    await user.type(screen.getByLabelText("Password"), "secret");
    await user.click(screen.getByRole("button", { name: "Sign In" }));

    expect(login).toHaveBeenCalledWith({
      email: "admin@example.edu",
      password: "secret",
    });
    expect(await screen.findByText("MFA route: mfa-abc")).toBeInTheDocument();
  });

  it("handles a successful non-MFA login and disables inputs while submitting", async () => {
    let resolveLogin: (value: { kind: "authenticated"; user: never }) => void = () => {};
    login.mockImplementation(
      () => new Promise((resolve) => { resolveLogin = resolve; })
    );
    const { user } = renderLoginPage();

    await user.type(screen.getByLabelText("Email Address"), "admin@example.edu");
    await user.type(screen.getByLabelText("Password"), "secret");
    await user.click(screen.getByRole("button", { name: "Sign In" }));

    expect(screen.getByRole("button", { name: "Signing in..." })).toBeDisabled();
    expect(screen.getByLabelText("Email Address")).toBeDisabled();

    resolveLogin({ kind: "authenticated", user: undefined as never });
    await waitFor(() =>
      expect(screen.getByRole("button", { name: "Sign In" })).toBeEnabled()
    );
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("shows field validation messages returned by the API", async () => {
    login.mockRejectedValue({
      isAxiosError: true,
      response: {
        data: {
          message: "The given data was invalid.",
          errors: { email: ["These credentials do not match our records."] },
        },
      },
    });
    const { user } = renderLoginPage();
    await user.type(screen.getByLabelText("Email Address"), "bad@example.edu");
    await user.type(screen.getByLabelText("Password"), "wrong");
    await user.click(screen.getByRole("button", { name: "Sign In" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "These credentials do not match our records."
    );
  });

  it("shows backend message, Error message and non-Error fallback appropriately", async () => {
    login.mockRejectedValueOnce({
      isAxiosError: true,
      response: { data: { message: "Account locked." } },
    });
    const { user } = renderLoginPage();
    await user.type(screen.getByLabelText("Email Address"), "a@b.c");
    await user.type(screen.getByLabelText("Password"), "pw");
    await user.click(screen.getByRole("button", { name: "Sign In" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Account locked.");

    login.mockRejectedValueOnce(new Error("Network unreachable"));
    await user.click(screen.getByRole("button", { name: "Sign In" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Network unreachable");

    login.mockRejectedValueOnce("unexpected");
    await user.click(screen.getByRole("button", { name: "Sign In" }));
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "An unexpected error occurred."
    );
  });

  it("shows generic fallback for an axios error without a message", async () => {
    login.mockRejectedValue({ isAxiosError: true, response: { data: {} } });
    const { user } = renderLoginPage();
    await user.type(screen.getByLabelText("Email Address"), "a@b.c");
    await user.type(screen.getByLabelText("Password"), "pw");
    await user.click(screen.getByRole("button", { name: "Sign In" }));
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Unable to sign in. Please check your credentials."
    );
  });
});
