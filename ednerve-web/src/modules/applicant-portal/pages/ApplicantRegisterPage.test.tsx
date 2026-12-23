import { screen } from "@testing-library/react";
import { Route, Routes } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { renderWithRouter } from "@/test/utils";

const { register } = vi.hoisted(() => ({ register: vi.fn() }));
vi.mock("../../../shared/services/applicant-portal-service", () => ({ applicantApi: { register } }));

import ApplicantRegisterPage from "./ApplicantRegisterPage";

function renderPage() {
  return renderWithRouter(
    <Routes>
      <Route path="/apply/:institutionCode/register" element={<ApplicantRegisterPage />} />
    </Routes>,
    { route: "/apply/jmi/register" },
  );
}

describe("ApplicantRegisterPage", () => {
  beforeEach(() => vi.clearAllMocks());

  it("renders required applicant registration fields and default country code", () => {
    renderPage();
    expect(screen.getByRole("heading", { name: "Create your account" })).toBeInTheDocument();
    expect(screen.getByLabelText(/Full name/)).toBeRequired();
    expect(screen.getByLabelText(/Email address/)).toBeRequired();
    expect(screen.getByLabelText(/Mobile number/)).toBeRequired();
    expect(screen.getByLabelText("Mobile country calling code")).toHaveValue("+91");
  });

  it("submits normalized applicant details and shows verification instructions", async () => {
    register.mockResolvedValue({ message: "Registration received" });
    const { user } = renderPage();
    await user.type(screen.getByLabelText(/Full name/), "  Ayesha Khan  ");
    await user.type(screen.getByLabelText(/Email address/), "  AYESHA@EXAMPLE.EDU ");
    await user.type(screen.getByLabelText(/Mobile number/), "9876543210");
    await user.click(screen.getByRole("button", { name: "Create account" }));

    expect(register).toHaveBeenCalledWith({
      institution_code: "jmi",
      full_name: "Ayesha Khan",
      email: "ayesha@example.edu",
      mobile_country_code: "+91",
      mobile: "9876543210",
    });
    expect(await screen.findByRole("heading", { name: "Check your email" })).toBeInTheDocument();
    expect(screen.getByText(/verification link will be sent to/i)).toHaveTextContent(/AYESHA@EXAMPLE\.EDU/i);
    expect(screen.getByRole("link", { name: /Sign in/ })).toHaveAttribute("href", "/apply/jmi/login");
  });

  it("shows the API error and keeps the registration form available", async () => {
    register.mockRejectedValue(new Error("Email address is already registered."));
    const { user } = renderPage();
    await user.type(screen.getByLabelText(/Full name/), "Ayesha Khan");
    await user.type(screen.getByLabelText(/Email address/), "ayesha@example.edu");
    await user.type(screen.getByLabelText(/Mobile number/), "9876543210");
    await user.click(screen.getByRole("button", { name: "Create account" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("Email address is already registered.");
    expect(screen.getByRole("heading", { name: "Create your account" })).toBeInTheDocument();
  });
});
