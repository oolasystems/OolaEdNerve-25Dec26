import { describe, expect, it, vi } from "vitest";
import { screen } from "@testing-library/react";
import { renderWithProviders } from "@/test/utils";
import ExternalExaminerManagementPage from "./ExternalExaminerManagementPage";

vi.mock("@/shared/services/external-examiner-service", () => ({
  externalExaminerService: {
    list: vi.fn().mockResolvedValue({
      examiners: [{ id: 1, examiner_type: "external", name: "Dr Asha Rao", email: "asha@example.edu", organisation: "Example University", is_active: true, assignments_count: 1 }],
      assignments: [{ id: 4, examiner_id: 1, examiner: { id: 1, name: "Dr Asha Rao" }, assessment_type: "viva", title: "PhD Viva", scheduled_date: "2027-01-12", candidate_count: 2, status: "draft", honorarium: "5000.00", ta_amount: "500.00", da_amount: "250.00", other_expenses: "0.00", claim_status: "not_submitted" }],
    }),
    createExaminer: vi.fn(),
    createAssignment: vi.fn(),
    transition: vi.fn(),
    updateClaim: vi.fn(),
    deactivateExaminer: vi.fn(),
  },
}));

describe("ExternalExaminerManagementPage", () => {
  it("renders the examiner directory and assignment workflow", async () => {
    renderWithProviders(<ExternalExaminerManagementPage />);
    expect(await screen.findByText("Dr Asha Rao")).toBeInTheDocument();
    expect(screen.getByText("Example University")).toBeInTheDocument();
    await screen.getByRole("button", { name: "Assignments & Claims" }).click();
    expect(await screen.findByText("PhD Viva")).toBeInTheDocument();
    expect(screen.getByText(/₹5,750/)).toBeInTheDocument();
  });
});
