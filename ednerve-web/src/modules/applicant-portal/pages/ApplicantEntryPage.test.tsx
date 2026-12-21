import { screen } from "@testing-library/react";
import { Route, Routes } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { renderWithProviders } from "@/test/utils";

const { getInstitution } = vi.hoisted(() => ({
  getInstitution: vi.fn(),
}));

vi.mock("../../../shared/services/public-portal-service", () => ({
  publicPortalService: { getInstitution },
}));

import ApplicantEntryPage from "./ApplicantEntryPage";

const institutionResponse = {
  institution: {
    code: "AMU",
    name: "Aligarh Muslim University",
    institution_type: "University",
    city: "Aligarh",
    state: "Uttar Pradesh",
    website: "https://www.amu.ac.in",
  },
  intakes: [
    {
      id: 7,
      name: "2027 Undergraduate Admissions",
      programme_code: "BSC",
      programme_name: "Bachelor of Science",
      programme_level: "UG",
      session_code: "2027-28",
      open_date: "2026-12-01",
      close_date: "2027-01-15",
      seat_capacity: 100,
      enrolled_count: 10,
      seats_remaining: 90,
      application_fee: "500.00",
    },
  ],
};

function renderPage(route = "/apply/amu") {
  return renderWithProviders(
    <Routes>
      <Route path="/apply/:institutionCode" element={<ApplicantEntryPage />} />
    </Routes>,
    { route },
  );
}

describe("ApplicantEntryPage", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    getInstitution.mockResolvedValue(institutionResponse);
  });

  it("shows institution details, open intakes and applicant actions", async () => {
    renderPage();

    expect(await screen.findByRole("heading", { name: "Aligarh Muslim University" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Open admission intakes" })).toBeInTheDocument();
    expect(screen.getByText("Bachelor of Science")).toBeInTheDocument();
    expect(screen.getByText("90 seats remaining")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Create applicant account/ })).toHaveAttribute("href", "/apply/amu/register");
    expect(screen.getByRole("link", { name: "Applicant sign in" })).toHaveAttribute("href", "/apply/amu/login");
    expect(screen.getByRole("link", { name: "Track an application" })).toHaveAttribute("href", "/apply/amu/status");
    expect(screen.getByRole("link", { name: "Institution website" })).toHaveAttribute("href", "https://www.amu.ac.in/");
  });

  it("shows an empty state when no intakes are open", async () => {
    getInstitution.mockResolvedValue({
      ...institutionResponse,
      intakes: [],
    });

    renderPage();
    expect(await screen.findByText(/No admission intakes are currently open/)).toBeInTheDocument();
  });

  it("does not render an unsafe institution website URL", async () => {
    getInstitution.mockResolvedValue({
      ...institutionResponse,
      institution: { ...institutionResponse.institution, website: "javascript:alert(1)" },
    });

    renderPage();
    expect(await screen.findByRole("heading", { name: "Aligarh Muslim University" })).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Institution website" })).not.toBeInTheDocument();
  });

  it("shows a recoverable error when institution data cannot be loaded", async () => {
    getInstitution.mockRejectedValue(new Error("Network error"));
    renderPage();
    expect(await screen.findByRole("alert")).toHaveTextContent(/could not load this institution/i);
  });
});
