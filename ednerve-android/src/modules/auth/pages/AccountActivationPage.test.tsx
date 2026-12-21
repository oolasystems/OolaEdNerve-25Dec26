import { screen, waitFor } from "@testing-library/react";
import { Route, Routes } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/shared/lib/api-client", () => import("@/test/mocks/api-client"));
vi.mock("@/contexts/ThemeProvider", () => ({ useTheme: vi.fn() }));

import apiClient from "@/shared/lib/api-client";
import { useTheme } from "@/contexts/ThemeProvider";
import AccountActivationPage from "./AccountActivationPage";
import { renderWithRouter } from "@/test/utils";

const post = vi.mocked(apiClient.post);
const mockedTheme = vi.mocked(useTheme);

function renderActivation(url = "/activate-account?token=setup-token") {
  return renderWithRouter(
    <Routes>
      <Route path="/activate-account" element={<AccountActivationPage />} />
      <Route path="/login" element={<div>Login screen</div>} />
    </Routes>,
    { route: url }
  );
}

async function fillPasswords(
  user: ReturnType<typeof renderWithRouter>["user"],
  password = "StrongPassw0rd!",
  confirmation = password
) {
  await user.type(screen.getByLabelText(/New password/i), password);
  await user.type(screen.getByLabelText(/Confirm password/i), confirmation);
}

describe("AccountActivationPage", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    post.mockResolvedValue({ data: { message: "ok" } });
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

  it("shows an incomplete-link alert and disables submission without a token", () => {
    renderActivation("/activate-account");
    expect(
      screen.getByText(/This activation link is incomplete/i)
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Activate account" })).toBeDisabled();
  });

  it("renders password-reset copy when mode=reset", () => {
    renderActivation("/activate-account?token=tok&mode=reset");
    expect(
      screen.getByRole("heading", { name: "Set a new ERP password" })
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Update password" })).toBeInTheDocument();
  });

  it("toggles visibility independently for password and confirmation", async () => {
    const { user } = renderActivation();
    const password = screen.getByLabelText(/New password/i);
    const confirmation = screen.getByLabelText(/Confirm password/i);
    expect(password).toHaveAttribute("type", "password");
    expect(confirmation).toHaveAttribute("type", "password");

    await user.click(screen.getByRole("button", { name: "Show password" }));
    expect(password).toHaveAttribute("type", "text");
    expect(confirmation).toHaveAttribute("type", "password");
    await user.click(screen.getByRole("button", { name: "Show confirmation password" }));
    expect(confirmation).toHaveAttribute("type", "text");
  });

  it("blocks submission when passwords do not match", async () => {
    const { user } = renderActivation();
    await fillPasswords(user, "StrongPassw0rd!", "DifferentPassw0rd!");
    await user.click(screen.getByRole("button", { name: "Activate account" }));

    expect(screen.getByRole("alert")).toHaveTextContent("Passwords do not match.");
    expect(post).not.toHaveBeenCalled();
  });

  it("submits the setup payload and shows completion state", async () => {
    const { user } = renderActivation();
    await fillPasswords(user);
    await user.click(screen.getByRole("button", { name: "Activate account" }));

    await waitFor(() =>
      expect(post).toHaveBeenCalledWith("/auth/password/setup", {
        token: "setup-token",
        password: "StrongPassw0rd!",
        password_confirmation: "StrongPassw0rd!",
      })
    );
    expect(
      await screen.findByRole("heading", { name: "Your student account is ready" })
    ).toBeInTheDocument();
    expect(
      screen.getByText(/Account activated successfully/i)
    ).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Continue to sign in" }));
    expect(await screen.findByText("Login screen")).toBeInTheDocument();
  });

  it("shows a password-reset success message variant", async () => {
    const { user } = renderActivation("/activate-account?token=tok&mode=reset");
    await fillPasswords(user);
    await user.click(screen.getByRole("button", { name: "Update password" }));

    expect(
      await screen.findByRole("heading", { name: "Your password has been updated" })
    ).toBeInTheDocument();
    expect(screen.getByText(/Password updated successfully/i)).toBeInTheDocument();
  });

  it("displays backend error messages and re-enables the form", async () => {
    post.mockRejectedValueOnce({
      response: {
        data: {
          message: "The given data was invalid.",
          errors: { password: ["Password is too weak."] },
        },
      },
    });
    const { user } = renderActivation();
    await fillPasswords(user);
    await user.click(screen.getByRole("button", { name: "Activate account" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Password is too weak."
    );
    expect(screen.getByRole("button", { name: "Activate account" })).toBeEnabled();
  });

  it("uses the reset-specific fallback for reset failures", async () => {
    post.mockRejectedValueOnce({});
    const { user } = renderActivation("/activate-account?token=tok&mode=reset");
    await fillPasswords(user);
    await user.click(screen.getByRole("button", { name: "Update password" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Unable to set your ERP password."
    );
  });
});
