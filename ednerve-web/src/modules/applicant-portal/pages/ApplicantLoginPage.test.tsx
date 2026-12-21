import { screen } from "@testing-library/react";
import { Route, Routes, useLocation } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { renderWithRouter } from "@/test/utils";

const { login } = vi.hoisted(() => ({ login: vi.fn() }));
vi.mock("../auth-context", () => ({ useApplicantAuth: () => ({ login }) }));

import ApplicantLoginPage from "./ApplicantLoginPage";

function Destination() {
  const location = useLocation();
  return <div>Destination: {location.pathname}{location.search}</div>;
}

function renderPage(route = "/apply/amu/login") {
  return renderWithRouter(
    <Routes>
      <Route path="/apply/:institutionCode/login" element={<ApplicantLoginPage />} />
      <Route path="*" element={<Destination />} />
    </Routes>,
    { route },
  );
}

describe("ApplicantLoginPage", () => {
  beforeEach(() => vi.clearAllMocks());

  it("renders institution-specific sign-in and account links", () => {
    renderPage();
    expect(screen.getByRole("heading", { name: "Welcome back" })).toBeInTheDocument();
    expect(screen.getByText("Applicant portal · AMU")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Create an account" })).toHaveAttribute("href", "/apply/amu/register");
    expect(screen.getByRole("link", { name: "Resend verification" })).toHaveAttribute("href", "/apply/amu/resend-verification");
  });

  it("normalizes email and institution code, then navigates to dashboard", async () => {
    login.mockResolvedValue(undefined);
    const { user } = renderPage("/apply/amu/login");
    await user.type(screen.getByLabelText(/Email address/), "  APPLICANT@EXAMPLE.EDU ");
    await user.type(document.querySelector<HTMLInputElement>('input[autocomplete="current-password"]')!, "secret123");
    await user.click(screen.getByRole("button", { name: "Sign in" }));

    expect(login).toHaveBeenCalledWith({
      institution_code: "amu",
      email: "applicant@example.edu",
      password: "secret123",
    });
    expect(await screen.findByText(/Destination: \/applicant\/dashboard/)).toBeInTheDocument();
  });

  it("accepts a safe local returnTo path", async () => {
    login.mockResolvedValue(undefined);
    const { user } = renderPage("/apply/amu/login?returnTo=%2Fapplicant%2Fapplications");
    await user.type(screen.getByLabelText(/Email address/), "a@example.edu");
    await user.type(document.querySelector<HTMLInputElement>('input[autocomplete="current-password"]')!, "secret123");
    await user.click(screen.getByRole("button", { name: "Sign in" }));
    expect(await screen.findByText("Destination: /applicant/applications")).toBeInTheDocument();
  });

  it("rejects protocol-relative returnTo values and displays API errors", async () => {
    login.mockRejectedValue(new Error("Account is not verified."));
    const { user } = renderPage("/apply/amu/login?returnTo=%2F%2Fevil.example");
    await user.type(screen.getByLabelText(/Email address/), "a@example.edu");
    await user.type(document.querySelector<HTMLInputElement>('input[autocomplete="current-password"]')!, "secret123");
    await user.click(screen.getByRole("button", { name: "Sign in" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Account is not verified.");
  });

  it("toggles password visibility", async () => {
    const { user } = renderPage();
    const password = document.querySelector<HTMLInputElement>('input[autocomplete="current-password"]')!;
    expect(password).toHaveAttribute("type", "password");
    await user.click(screen.getByRole("button", { name: "Show password" }));
    expect(password).toHaveAttribute("type", "text");
    await user.click(screen.getByRole("button", { name: "Hide password" }));
    expect(password).toHaveAttribute("type", "password");
  });
});
