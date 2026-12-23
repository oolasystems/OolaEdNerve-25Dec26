import { screen } from "@testing-library/react";
import { Route, Routes, useLocation } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { renderWithRouter } from "@/test/utils";

const { requestPasswordReset, resetPassword } = vi.hoisted(() => ({
  requestPasswordReset: vi.fn(),
  resetPassword: vi.fn(),
}));
vi.mock("../../../shared/services/applicant-portal-service", () => ({
  applicantApi: { requestPasswordReset, resetPassword },
}));

import ApplicantForgotPasswordPage from "./ApplicantForgotPasswordPage";
import ApplicantResetPasswordPage from "./ApplicantResetPasswordPage";

function Destination() {
  const location = useLocation();
  return <div>Destination: {location.pathname}</div>;
}

function renderForgot(route = "/apply/amu/forgot-password") {
  return renderWithRouter(
    <Routes>
      <Route path="/apply/:institutionCode/forgot-password" element={<ApplicantForgotPasswordPage />} />
      <Route path="*" element={<Destination />} />
    </Routes>,
    { route },
  );
}

function renderReset(route = "/apply/amu/reset-password?email=applicant%40example.edu&token=abc") {
  return renderWithRouter(
    <Routes>
      <Route path="/apply/:institutionCode/reset-password" element={<ApplicantResetPasswordPage />} />
      <Route path="*" element={<Destination />} />
    </Routes>,
    { route },
  );
}

describe("Applicant password recovery", () => {
  beforeEach(() => vi.clearAllMocks());

  it("requests a reset link with normalized email and displays generic confirmation", async () => {
    requestPasswordReset.mockResolvedValue({ message: "If an active applicant account matches those details, a password reset email will be sent." });
    const { user } = renderForgot();
    await user.type(screen.getByLabelText(/Email address/), " APPLICANT@EXAMPLE.EDU ");
    await user.click(screen.getByRole("button", { name: "Send reset link" }));

    expect(requestPasswordReset).toHaveBeenCalledWith({
      institution_code: "amu",
      email: "applicant@example.edu",
    });
    expect(await screen.findByRole("alert")).toHaveTextContent("If an active applicant account matches those details");
  });

  it("shows request failures without losing the entered address", async () => {
    requestPasswordReset.mockRejectedValue(new Error("Service unavailable."));
    const { user } = renderForgot();
    const email = screen.getByLabelText(/Email address/);
    await user.type(email, "applicant@example.edu");
    await user.click(screen.getByRole("button", { name: "Send reset link" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("Service unavailable.");
    expect(email).toHaveValue("applicant@example.edu");
  });

  it("resets password and navigates back to sign in after success", async () => {
    resetPassword.mockResolvedValue({ message: "Your password has been reset." });
    const { user } = renderReset();
    await user.type(screen.getByLabelText(/^New password/), "New_Strong_Password_456");
    await user.type(screen.getByLabelText(/^Confirm new password/), "New_Strong_Password_456");
    await user.click(screen.getByRole("button", { name: "Reset password" }));

    expect(resetPassword).toHaveBeenCalledWith({
      institution_code: "amu",
      email: "applicant@example.edu",
      token: "abc",
      password: "New_Strong_Password_456",
      password_confirmation: "New_Strong_Password_456",
    });
    await user.click(await screen.findByRole("button", { name: "Continue to sign in" }));
    expect(await screen.findByText("Destination: /apply/amu/login")).toBeInTheDocument();
  });

  it("toggles new and confirmation password visibility independently", async () => {
    const { user } = renderReset();
    const password = screen.getByLabelText(/^New password/);
    const confirmation = screen.getByLabelText(/^Confirm new password/);
    expect(password).toHaveAttribute("type", "password");
    expect(confirmation).toHaveAttribute("type", "password");

    await user.click(screen.getByRole("button", { name: "Show password" }));
    expect(password).toHaveAttribute("type", "text");
    expect(confirmation).toHaveAttribute("type", "password");
    await user.click(screen.getByRole("button", { name: "Show confirmation password" }));
    expect(confirmation).toHaveAttribute("type", "text");
  });

  it("rejects mismatched passwords before calling the API", async () => {
    const { user } = renderReset();
    await user.type(screen.getByLabelText(/^New password/), "New_Strong_Password_456");
    await user.type(screen.getByLabelText(/^Confirm new password/), "Different_Strong_Password_789");
    await user.click(screen.getByRole("button", { name: "Reset password" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("Passwords do not match.");
    expect(resetPassword).not.toHaveBeenCalled();
  });

  it("does not enable submission when the reset URL is incomplete", () => {
    renderReset("/apply/amu/reset-password");
    expect(screen.getByRole("button", { name: "Reset password" })).toBeDisabled();
    expect(screen.getByRole("alert")).toHaveTextContent("This password reset link is incomplete");
  });
});
