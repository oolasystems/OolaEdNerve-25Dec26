import { beforeEach, describe, expect, it, vi } from "vitest";
import { screen, waitFor } from "@testing-library/react";

vi.mock("@/shared/lib/api-client", () => import("@/test/mocks/api-client"));
vi.mock("sonner", () => ({
  toast: { success: vi.fn(), error: vi.fn(), info: vi.fn(), warning: vi.fn() },
}));

import { toast } from "sonner";
import apiClient from "@/shared/lib/api-client";
import AdmissionMeritPage from "./AdmissionMeritPage";
import { renderWithProviders } from "@/test/utils";

const get = vi.mocked(apiClient.get);
const put = vi.mocked(apiClient.put);
const post = vi.mocked(apiClient.post);

const intake = {
  id: 7,
  name: "2027 B.Tech Intake",
  programme: { name: "B.Tech CSE" },
  session: { name: "2027-28" },
  criteria_configured: true,
  criteria: {
    academic_weightage: 70,
    entrance_weightage: 30,
    academic_qualification_level: "higher_secondary",
    entrance_exam_name: "JEE Main",
    policy_notes: "Approved policy",
    scoring_method: "weighted" as const,
    scoring_config: { rounding_precision: 2 },
    tie_breakers: ["higher_academic_percentage", "application_number"],
  },
  lists: [] as Array<{
    id: number;
    name: string;
    status: string;
    list_type: string;
    generated_by_name?: string | null;
    approved_by_name?: string | null;
    approved_at?: string | null;
    published_by_name?: string | null;
    published_at?: string | null;
  }>,
};

const draftList = {
  id: 101,
  name: "Provisional Merit List",
  status: "draft",
  list_type: "provisional",
  generated_by_name: "Officer One",
  approved_by_name: null,
  approved_at: null,
  published_by_name: null,
  published_at: null,
};

const approvedList = {
  id: 102,
  name: "Approved Merit List",
  status: "approved",
  list_type: "provisional",
  generated_by_name: "Officer One",
  approved_by_name: "Officer Two",
  approved_at: "2027-06-01T10:00:00Z",
  published_by_name: null,
  published_at: null,
};

const publishedList = {
  id: 103,
  name: "Published Merit List",
  status: "published",
  list_type: "provisional",
  generated_by_name: "Officer One",
  approved_by_name: "Officer Two",
  approved_at: "2027-06-01T10:00:00Z",
  published_by_name: "Officer Three",
  published_at: "2027-06-02T11:00:00Z",
};

const listDetail = {
  merit_list: { id: 103, status: "published", list_type: "provisional" },
  entries: [
    { id: 1, rank: 1, aggregate_score: 85.5, selection_status: "selected", application_number: "APP-001", first_name: "Ada", last_name: "Lovelace" },
    { id: 2, rank: 2, aggregate_score: 82.0, selection_status: "waitlisted", application_number: "APP-002", first_name: "Grace", last_name: "Hopper" },
  ],
};

function mockIntakes(intakesList: typeof intake[]) {
  get.mockImplementation((url: string) => {
    if (url === "/admissions/merit/intakes") {
      return Promise.resolve({ data: { intakes: intakesList } });
    }
    return Promise.reject(new Error(`Unexpected GET ${url}`));
  });
}

describe("AdmissionMeritPage", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    get.mockResolvedValue({ data: { intakes: [intake] } });
    put.mockResolvedValue({ data: { message: "saved" } });
    post.mockResolvedValue({ data: { message: "done" } });
  });

  it("loads the saved scoring method, precision and tie-break priority", async () => {
    renderWithProviders(<AdmissionMeritPage />);

    expect(await screen.findByRole("heading", { name: /Merit calculation criteria/i })).toBeInTheDocument();
    expect(screen.getByLabelText("Scoring method")).toHaveValue("weighted");
    expect(screen.getByLabelText("Score rounding (decimal places)")).toHaveValue(2);
    expect(screen.getByLabelText("Tie-break priority (comma-separated codes)")).toHaveValue("higher_academic_percentage, application_number");
  });

  it("saves the configured merit scoring policy", async () => {
    const { user } = renderWithProviders(<AdmissionMeritPage />);

    await screen.findByLabelText("Scoring method");
    await user.click(screen.getByRole("button", { name: /Save criteria/i }));

    await waitFor(() => expect(put).toHaveBeenCalledWith("/admissions/merit/intakes/7/criteria", expect.objectContaining({
      academic_weightage: 70,
      entrance_weightage: 30,
      scoring_method: "weighted",
      rounding_precision: 2,
      tie_breakers: ["higher_academic_percentage", "application_number"],
    })));
  });

  describe("merit-list generation", () => {
    it("generates a provisional merit list for a configured intake", async () => {
      const { user } = renderWithProviders(<AdmissionMeritPage />);
      await screen.findByLabelText("Scoring method");

      await user.click(screen.getByRole("button", { name: /Generate provisional list/i }));

      await waitFor(() => expect(post).toHaveBeenCalledWith("/admissions/merit/intakes/7/generate"));
      await waitFor(() => expect(toast.success).toHaveBeenCalledWith("done"));
    });

    it("shows an error toast when merit generation fails", async () => {
      post.mockRejectedValueOnce({ response: { data: { message: "No eligible applications found." } } });
      const { user } = renderWithProviders(<AdmissionMeritPage />);
      await screen.findByLabelText("Scoring method");

      await user.click(screen.getByRole("button", { name: /Generate provisional list/i }));

      await waitFor(() => expect(toast.error).toHaveBeenCalledWith("No eligible applications found."));
    });

    it("disables generate when criteria are not configured", async () => {
      get.mockResolvedValueOnce({ data: { intakes: [{ ...intake, criteria_configured: false, lists: [] }] } });
      renderWithProviders(<AdmissionMeritPage />);

      await screen.findByLabelText("Scoring method");
      expect(screen.getByRole("button", { name: /Generate provisional list/i })).toBeDisabled();
    });
  });

  describe("merit-list lifecycle: approve, publish, finalize", () => {
    it("approves a draft merit list", async () => {
      mockIntakes([{ ...intake, lists: [draftList] }]);
      post.mockResolvedValueOnce({ data: { message: "Merit list approved." } });

      const { user } = renderWithProviders(<AdmissionMeritPage />);
      await screen.findByText(/Provisional Merit List/);

      await user.click(screen.getByRole("button", { name: /Approve/i }));
      await waitFor(() => expect(post).toHaveBeenCalledWith("/admissions/merit/lists/101/approve"));
      await waitFor(() => expect(toast.success).toHaveBeenCalledWith("Merit list approved."));
    });

    it("publishes an approved merit list", async () => {
      mockIntakes([{ ...intake, lists: [approvedList] }]);
      post.mockResolvedValueOnce({ data: { message: "Merit list published." } });

      const { user } = renderWithProviders(<AdmissionMeritPage />);
      await screen.findByText(/Approved Merit List/);

      await user.click(screen.getByRole("button", { name: /Publish/i }));
      await waitFor(() => expect(post).toHaveBeenCalledWith("/admissions/merit/lists/102/publish"));
      await waitFor(() => expect(toast.success).toHaveBeenCalledWith("Merit list published."));
    });

    it("calls the finalize API when Finalize selection is clicked", async () => {
      mockIntakes([{ ...intake, lists: [publishedList] }]);
      post.mockResolvedValueOnce({ data: { message: "Selection finalized." } });

      const { user } = renderWithProviders(<AdmissionMeritPage />);
      await screen.findByText(/Published Merit List/);

      await user.click(screen.getByRole("button", { name: /Finalize selection/i }));
      await waitFor(() => expect(post).toHaveBeenCalledWith("/admissions/merit/lists/103/finalize"));
      await waitFor(() => expect(toast.success).toHaveBeenCalledWith("Selection finalized."));
    });

    it("renders selection list entries when View selection is clicked on a published list", async () => {
      const intakeWithLists = { ...intake, lists: [publishedList] };
      get.mockResolvedValueOnce({ data: { intakes: [intakeWithLists] } });
      get.mockResolvedValueOnce({ data: listDetail });

      const { user } = renderWithProviders(<AdmissionMeritPage />);
      await screen.findByText(/Published Merit List/);

      await user.click(screen.getByRole("button", { name: /View selection/i }));
      expect(await screen.findByText(/Ada Lovelace/)).toBeInTheDocument();
      expect(await screen.findByText(/APP-001/)).toBeInTheDocument();
      expect(await screen.findByText(/Grace Hopper/)).toBeInTheDocument();
      expect(await screen.findByText(/APP-001/)).toBeInTheDocument();
      expect(await screen.findByText(/Grace Hopper/)).toBeInTheDocument();
    });

    it("shows an error toast when approval fails", async () => {
      mockIntakes([{ ...intake, lists: [draftList] }]);
      post.mockRejectedValueOnce({ response: { data: { message: "Only draft lists can be approved." } } });

      const { user } = renderWithProviders(<AdmissionMeritPage />);
      await screen.findByText(/Provisional Merit List/);

      await user.click(screen.getByRole("button", { name: /Approve/i }));
      await waitFor(() => expect(toast.error).toHaveBeenCalledWith("Only draft lists can be approved."));
    });
  });

  describe("merit CSV import and reconciliation", () => {
    it("reconciles a merit CSV file and shows matched/missing counts", async () => {
      const { user } = renderWithProviders(<AdmissionMeritPage />);
      await screen.findByLabelText("Merit CSV file");

      post.mockResolvedValueOnce({ data: {
        total_rows: 10,
        matched_count: 8,
        missing_count: 2,
        error_count: 0,
        can_import: true,
        missing: [{ line: 3, application_number: "APP-999" }],
        errors: [],
      } });

      const file = new File(["app,score"], "merit.csv", { type: "text/csv" });
      const input = screen.getByLabelText("Merit CSV file") as HTMLInputElement;
      await user.upload(input, [file]);

      await user.click(screen.getByRole("button", { name: /Reconcile CSV/i }));
      await waitFor(() => expect(post).toHaveBeenCalledWith("/admissions/merit/intakes/7/reconcile-csv", expect.any(FormData)));
      await waitFor(() => expect(screen.getByText(/8 matched of 10/)).toBeInTheDocument());
      await waitFor(() => expect(screen.getByText(/2 missing/)).toBeInTheDocument());
    });

    it("imports a reconciled merit CSV as a draft list", async () => {
      const { user } = renderWithProviders(<AdmissionMeritPage />);
      await screen.findByLabelText("Merit CSV file");

      const file = new File(["app,score"], "merit.csv", { type: "text/csv" });
      const input = screen.getByLabelText("Merit CSV file") as HTMLInputElement;
      await user.upload(input, [file]);

      post.mockResolvedValueOnce({ data: {
        total_rows: 10, matched_count: 10, missing_count: 0, error_count: 0, can_import: true,
        missing: [], errors: [],
      } });
      await user.click(screen.getByRole("button", { name: /Reconcile CSV/i }));
      await waitFor(() => expect(screen.getByText(/10 matched of 10/)).toBeInTheDocument());

      post.mockResolvedValueOnce({ data: { message: "Imported as draft merit list." } });
      await user.click(screen.getByRole("button", { name: /Import as draft/i }));
      await waitFor(() => expect(post).toHaveBeenCalledWith("/admissions/merit/intakes/7/import-csv", expect.any(FormData)));
      await waitFor(() => expect(toast.success).toHaveBeenCalledWith("Imported as draft merit list."));
    });

    it("disables import when reconciliation is not successful", async () => {
      const { user } = renderWithProviders(<AdmissionMeritPage />);
      await screen.findByLabelText("Merit CSV file");

      const file = new File(["app,score"], "merit.csv", { type: "text/csv" });
      const input = screen.getByLabelText("Merit CSV file") as HTMLInputElement;
      await user.upload(input, [file]);

      post.mockResolvedValueOnce({ data: {
        total_rows: 10, matched_count: 5, missing_count: 5, error_count: 0, can_import: false,
        missing: [], errors: [],
      } });
      await user.click(screen.getByRole("button", { name: /Reconcile CSV/i }));
      await waitFor(() => expect(screen.getByText(/5 matched of 10/)).toBeInTheDocument());

      expect(screen.getByRole("button", { name: /Import as draft/i })).toBeDisabled();
    });
  });

  describe("merit CSV export", () => {
    it("exports a published merit list as CSV blob", async () => {
      const blob = new Blob(["rank,application_number\n1,APP-001"], { type: "text/csv" });
      mockIntakes([{ ...intake, lists: [publishedList] }]);
      get.mockImplementation((url: string) => {
        if (url === "/admissions/merit/intakes") {
          return Promise.resolve({ data: { intakes: [{ ...intake, lists: [publishedList] }] } });
        }
        if (url === "/admissions/merit/lists/103/export-csv") {
          return Promise.resolve({ data: blob });
        }
        return Promise.reject(new Error(`Unexpected GET ${url}`));
      });

      const { user } = renderWithProviders(<AdmissionMeritPage />);
      await screen.findByText(/Published Merit List/);

      await user.click(screen.getByRole("button", { name: /Export CSV/i }));
      await waitFor(() => expect(get).toHaveBeenCalledWith("/admissions/merit/lists/103/export-csv", { responseType: "blob" }));
    });
  });

  describe("loading and error states", () => {
    it("shows a loading state while intakes load", () => {
      get.mockImplementation(() => new Promise(() => {}));
      renderWithProviders(<AdmissionMeritPage />);
      expect(screen.getByText("Loading merit workspace...")).toBeInTheDocument();
    });

    it("shows an error state when intakes fail to load", async () => {
      get.mockRejectedValueOnce(new Error("merit service down"));
      renderWithProviders(<AdmissionMeritPage />);
      expect(await screen.findByRole("alert")).toHaveTextContent("Unable to load merit management.");
    });

    it("shows a retry button on error", async () => {
      get.mockRejectedValueOnce(new Error("merit service down"));
      renderWithProviders(<AdmissionMeritPage />);
      await waitFor(() => expect(screen.getByRole("button", { name: /Retry/i })).toBeInTheDocument());
    });

    it("shows an info state when no intakes exist", async () => {
      get.mockResolvedValue({ data: { intakes: [] } });
      renderWithProviders(<AdmissionMeritPage />);
      expect(await screen.findByText(/Create an admission intake before configuring merit criteria/i)).toBeInTheDocument();
    });

    it("shows an info state when no merit lists exist", async () => {
      renderWithProviders(<AdmissionMeritPage />);
      await screen.findByLabelText("Scoring method");
      expect(await screen.findByText(/No merit lists have been generated for this intake/i)).toBeInTheDocument();
    });
  });
});
