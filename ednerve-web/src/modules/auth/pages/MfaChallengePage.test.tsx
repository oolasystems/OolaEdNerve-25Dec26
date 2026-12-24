import { screen, waitFor } from "@testing-library/react";
import { Route, Routes } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/contexts/AuthContext", () => ({ useAuth: vi.fn() }));
vi.mock("@/contexts/ThemeProvider", () => ({ useTheme: vi.fn() }));

import { useAuth } from "@/contexts/AuthContext";
import { useTheme } from "@/contexts/ThemeProvider";
import MfaChallengePage from "./MfaChallengePage";
import { renderWithRouter } from "@/test/utils";

const mockedAuth = vi.mocked(useAuth);
const mockedTheme = vi.mocked(useTheme);

function renderChallenge(state?: { mfaToken?: string }) {
  return renderWithRouter(
    <Routes>
      <Route path="/mfa-challenge" element={<MfaChallengePage />} />
      <Route path="/login" element={<div>Login screen</div>} />
      <Route path="/" element={<div>Home screen</div>} />
    </Routes>,
    {
      route: {
        pathname: "/mfa-challenge",
        state,
      },
    }
  );
}

describe("MfaChallengePage", () => {
  const completeMfa = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
    mockedAuth.mockReturnValue({
      user: null,
      isAuthenticated: false,
      isLoading: false,
      login: vi.fn(),
      completeMfa,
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
      toggle: vi.fn(),
    });
  });

  it("redirects to login when no MFA token was supplied", () => {
    renderChallenge();
    expect(screen.getByText("Login screen")).toBeInTheDocument();
  });

  it("renders the challenge form and toggles code visibility", async () => {
    const { user } = renderChallenge({ mfaToken: "mfa-token" });
    expect(screen.getByRole("heading", { name: "Two-step verification" })).toBeInTheDocument();
    const input = screen.getByLabelText("Verification code");
    expect(input).toHaveAttribute("type", "password");

    await user.click(screen.getByRole("button", { name: "Show code" }));
    expect(input).toHaveAttribute("type", "text");
    expect(screen.getByRole("button", { name: "Hide code" })).toBeInTheDocument();
  });


  it("pastes a six-digit authenticator code from the clipboard", async () => {
    const readText = vi.fn().mockResolvedValue(" 654321 ");
    const { user } = renderChallenge({ mfaToken: "mfa-token" });
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: { readText },
    });
    await user.click(screen.getByRole("button", { name: "Paste Code" }));

    await waitFor(() =>
      expect(screen.getByLabelText("Verification code")).toHaveValue("654321")
    );
    expect(readText).toHaveBeenCalledOnce();
  });

  it("shows a fallback instruction when clipboard access is unavailable", async () => {
    const { user } = renderChallenge({ mfaToken: "mfa-token" });
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: undefined,
    });
    await user.click(screen.getByRole("button", { name: "Paste Code" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Clipboard access is unavailable"
    );
  });

  it("submits the trimmed code, completes MFA and redirects home", async () => {
    completeMfa.mockResolvedValue({ id: 1 });
    const { user } = renderChallenge({ mfaToken: "mfa-token" });

    await user.type(screen.getByLabelText("Verification code"), " 123456 ");
    await user.click(screen.getByRole("button", { name: "Verify & sign in" }));

    expect(completeMfa).toHaveBeenCalledWith("mfa-token", "123456");
    expect(await screen.findByText("Home screen")).toBeInTheDocument();
  });

  it("shows validation errors from the API and allows retry", async () => {
    completeMfa.mockRejectedValueOnce({
      isAxiosError: true,
      response: { data: { errors: { code: ["The code is invalid."] } } },
    });
    const { user } = renderChallenge({ mfaToken: "mfa-token" });

    await user.type(screen.getByLabelText("Verification code"), "000000");
    await user.click(screen.getByRole("button", { name: "Verify & sign in" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("The code is invalid.");
    expect(screen.getByRole("button", { name: "Verify & sign in" })).toBeEnabled();

    completeMfa.mockRejectedValueOnce({
      isAxiosError: true,
      response: { data: { message: "Code expired." } },
    });
    await user.click(screen.getByRole("button", { name: "Verify & sign in" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Code expired.");

    completeMfa.mockRejectedValueOnce({ isAxiosError: true, response: { data: {} } });
    await user.click(screen.getByRole("button", { name: "Verify & sign in" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Invalid code. Try again.");
  });

  it("shows Error and non-Error fallback messages", async () => {
    completeMfa.mockRejectedValueOnce(new Error("Network error"));
    const { user } = renderChallenge({ mfaToken: "mfa-token" });
    await user.type(screen.getByLabelText("Verification code"), "123456");
    await user.click(screen.getByRole("button", { name: "Verify & sign in" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Network error");

    completeMfa.mockRejectedValueOnce("oops");
    await user.click(screen.getByRole("button", { name: "Verify & sign in" }));
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "An unexpected error occurred."
    );
  });

  it("can switch to a different account", async () => {
    const { user } = renderChallenge({ mfaToken: "mfa-token" });
    await user.click(screen.getByRole("button", { name: "Use a different account" }));
    expect(await screen.findByText("Login screen")).toBeInTheDocument();
  });

  it("shows a verifying state while the request is pending", async () => {
    completeMfa.mockImplementation(() => new Promise(() => {}));
    const { user } = renderChallenge({ mfaToken: "mfa-token" });
    await user.type(screen.getByLabelText("Verification code"), "123456");
    await user.click(screen.getByRole("button", { name: "Verify & sign in" }));
    await waitFor(() =>
      expect(screen.getByRole("button", { name: "Verifying..." })).toBeDisabled()
    );
    expect(screen.getByRole("button", { name: "Use a different account" })).toBeDisabled();
  });
});
