import { screen } from "@testing-library/react";
import { Route, Routes } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { renderWithRouter } from "@/test/utils";

const { applications, admissionOffers, respondToAdmissionOffer } = vi.hoisted(() => ({
  applications: vi.fn(),
  admissionOffers: vi.fn(),
  respondToAdmissionOffer: vi.fn(),
}));
vi.mock("../../../shared/services/applicant-portal-service", () => ({
  applicantApi: { applications, admissionOffers, respondToAdmissionOffer },
}));

import ApplicantApplicationsPage from "./ApplicantApplicationsPage";

function renderPage() {
  return renderWithRouter(
    <Routes>
      <Route path="/applicant/applications" element={<ApplicantApplicationsPage />} />
      <Route path="/applicant/applications/new" element={<div>New application route</div>} />
    </Routes>,
    { route: "/applicant/applications" },
  );
}

const draft = {
  id: 42,
  application_number: "APP-2026-0042",
  programme: "MSc Computer Science",
  intake: "Autumn",
  academic_session: "2026-27",
  status: "draft",
  updated_at: "2026-12-15T10:00:00Z",
};

describe("ApplicantApplicationsPage", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    applications.mockResolvedValue([]);
    admissionOffers.mockResolvedValue([]);
  });

  it("shows an empty state when the applicant has no applications", async () => {
    renderPage();
    expect(await screen.findByRole("heading", { name: "No applications yet" })).toBeInTheDocument();
    expect(screen.getByText("0 applications found")).toBeInTheDocument();
  });

  it("renders application details and draft continuation action", async () => {
    applications.mockResolvedValue([draft]);
    renderPage();
    expect(await screen.findByText(/APP-2026-0042/)).toBeInTheDocument();
    expect(screen.getByText("MSc Computer Science")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Continue draft" })).toHaveAttribute("href", "/applicant/applications/42");
  });

  it("shows API errors without hiding the page", async () => {
    applications.mockRejectedValue(new Error("Service temporarily unavailable."));
    renderPage();
    expect(await screen.findByRole("alert")).toHaveTextContent("Service temporarily unavailable.");
    expect(screen.getByRole("heading", { name: "My applications" })).toBeInTheDocument();
  });

  it("navigates to the new application route", async () => {
    const { user } = renderPage();
    await user.click(screen.getByRole("link", { name: /New application/ }));
    expect(await screen.findByText("New application route")).toBeInTheDocument();
  });

  it("shows an admission offer and sends the applicant's acceptance", async () => {
    applications.mockResolvedValue([]);
    admissionOffers.mockResolvedValue([{
      id: 7,
      offer_number: "OFF-007",
      application_number: "APP-007",
      offer_type: "provisional",
      status: "issued",
      conditions: "Submit final transcript.",
      expires_at: null,
    }]);
    respondToAdmissionOffer.mockResolvedValue({ message: "Response recorded" });
    const { user } = renderPage();

    expect(await screen.findByText("OFF-007 · APP-007")).toBeInTheDocument();
    await screen.findByRole("button", { name: "Accept" });
    // Offer response is tested through the visible action; the component reloads both resources afterward.
    const accept = screen.getByRole("button", { name: "Accept" });
    await user.click(accept);
    await vi.waitFor(() => expect(respondToAdmissionOffer).toHaveBeenCalledWith(7, "accepted", undefined));
  });
});
