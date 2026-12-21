import { beforeEach, describe, expect, it, vi } from "vitest";
import { screen, waitFor } from "@testing-library/react";
import { toast } from "sonner";

vi.mock("@/shared/lib/api-client", () => import("@/test/mocks/api-client"));
vi.mock("sonner", () => ({
  toast: { success: vi.fn(), error: vi.fn(), info: vi.fn(), warning: vi.fn() },
}));

import apiClient from "@/shared/lib/api-client";
import AdmissionQualifyingRoutesPage from "./AdmissionQualifyingRoutesPage";
import { renderWithProviders } from "@/test/utils";
import { makeProgramme, makeQualifyingRoute } from "@/test/factories";

const get = vi.mocked(apiClient.get);
const put = vi.mocked(apiClient.put);

const programmes = [
  makeProgramme(),
  makeProgramme({
    id: 2,
    code: "BTECE",
    name: "B.Tech Electronics",
  }),
];

const subjects = [
  { id: 101, code: "PHY", name: "Physics", status: "active" },
  { id: 102, code: "CHEM", name: "Chemistry", status: "active" },
  { id: 103, code: "MATH", name: "Mathematics", status: "active" },
];

const route = makeQualifyingRoute({
  id: 11,
  route_code: "HSC-SCI",
  route_name: "Higher Secondary Science",
  stream_or_discipline: "Science",
  minimum_percentage: 55,
  subjects: [
    {
      subject_id: 101,
      subject_code: "PHY",
      subject_name: "Physics",
      requirement_type: "required",
      minimum_percentage: 50,
    },
  ],
});

function mockReferenceData() {
  get.mockImplementation((url: string) => {
    if (url === "/programmes") {
      return Promise.resolve({ data: { programmes } });
    }
    if (url === "/subjects?status=active") {
      return Promise.resolve({ data: { subjects } });
    }
    if (url.includes("/qualifying-routes")) {
      return Promise.resolve({ data: { routes: [] as ReturnType<typeof makeQualifyingRoute>[] } });
    }
    return Promise.reject(new Error(`Unexpected GET ${url}`));
  });
}

async function selectProgramme(user: ReturnType<typeof renderWithProviders>["user"]) {
  const select = await screen.findByLabelText("Programme");
  await user.selectOptions(select, "1");
}

describe("AdmissionQualifyingRoutesPage", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockReferenceData();
    put.mockResolvedValue({ data: { routes: [] } });
  });

  describe("loading, empty and error states", () => {
    it("shows a loading state while programmes and subjects load", () => {
      get.mockImplementation(() => new Promise(() => {}));
      renderWithProviders(<AdmissionQualifyingRoutesPage />);

      expect(screen.getByText("Loading qualifying routes master...")).toBeInTheDocument();
      expect(screen.getByRole("status")).toBeInTheDocument();
    });

    it("shows an empty state when no programmes exist", async () => {
      get.mockImplementation((url: string) =>
        Promise.resolve({
          data: url === "/programmes" ? { programmes: [] } : { subjects },
        })
      );
      renderWithProviders(<AdmissionQualifyingRoutesPage />);

      expect(
        await screen.findByText(/No programmes found/i)
      ).toBeInTheDocument();
    });

    it("shows a reference-data error with a retry action", async () => {
      get.mockImplementation((url: string) =>
        url === "/programmes"
          ? Promise.reject(new Error("programmes offline"))
          : Promise.resolve({ data: { subjects } })
      );
      renderWithProviders(<AdmissionQualifyingRoutesPage />);

      expect(
        await screen.findByText(/Unable to load programmes or subjects/i)
      ).toBeInTheDocument();
      expect(screen.getByRole("button", { name: /Retry/i })).toBeInTheDocument();
    });

    it("prompts the user to select a programme before configuring routes", async () => {
      renderWithProviders(<AdmissionQualifyingRoutesPage />);

      expect(
        await screen.findByText(
          /Select a programme to begin configuring qualifying routes/i
        )
      ).toBeInTheDocument();
      expect(screen.getByLabelText("Programme")).toBeInTheDocument();
    });

    it("shows loading routes state after selecting a programme", async () => {
      get.mockImplementation((url: string) => {
        if (url === "/programmes") return Promise.resolve({ data: { programmes } });
        if (url === "/subjects?status=active") return Promise.resolve({ data: { subjects } });
        return new Promise(() => {});
      });
      const { user } = renderWithProviders(<AdmissionQualifyingRoutesPage />);
      await screen.findByText(
        /Select a programme to begin configuring qualifying routes/i
      );

      await selectProgramme(user);
      expect(
        screen.getByText(/Loading qualifying routes for B.Tech Computer Science/i)
      ).toBeInTheDocument();
    });

    it("shows an error state when routes cannot be loaded", async () => {
      get.mockImplementation((url: string) => {
        if (url === "/programmes") return Promise.resolve({ data: { programmes } });
        if (url === "/subjects?status=active") return Promise.resolve({ data: { subjects } });
        return Promise.reject(new Error("routes down"));
      });
      const { user } = renderWithProviders(<AdmissionQualifyingRoutesPage />);
      await screen.findByText(
        /Select a programme to begin configuring qualifying routes/i
      );

      await selectProgramme(user);
      expect(
        await screen.findByText(/Unable to load qualifying routes for B.Tech Computer Science/i)
      ).toBeInTheDocument();
    });

    it("shows the qualifying master with an empty-routes message", async () => {
      const { user } = renderWithProviders(<AdmissionQualifyingRoutesPage />);
      await screen.findByText(
        /Select a programme to begin configuring qualifying routes/i
      );

      await selectProgramme(user);
      expect(
        await screen.findByText(/No qualifying routes configured yet/i)
      ).toBeInTheDocument();
      expect(screen.getByText("0 routes")).toBeInTheDocument();
      expect(screen.getByRole("button", { name: /Save qualifying routes/i })).toBeDisabled();
    });
  });

  describe("rendering and editing routes", () => {
    it("shows programme options once reference data loads", async () => {
      renderWithProviders(<AdmissionQualifyingRoutesPage />);
      await screen.findByLabelText("Programme");

      expect(screen.getByRole("option", { name: /BTCSE · B.Tech Computer Science/i })).toBeInTheDocument();
      expect(screen.getByRole("option", { name: /BTECE · B.Tech Electronics/i })).toBeInTheDocument();
    });

    it("loads and displays saved routes and subjects", async () => {
      get.mockImplementation((url: string) => {
        if (url === "/programmes") return Promise.resolve({ data: { programmes } });
        if (url === "/subjects?status=active") return Promise.resolve({ data: { subjects } });
        return Promise.resolve({ data: { routes: [route] } });
      });
      const { user } = renderWithProviders(<AdmissionQualifyingRoutesPage />);
      await screen.findByText(
        /Select a programme to begin configuring qualifying routes/i
      );
      await selectProgramme(user);

      expect(await screen.findByText("Route 1")).toBeInTheDocument();
      expect(screen.getByDisplayValue("HSC-SCI")).toBeInTheDocument();
      expect(screen.getByDisplayValue("Higher Secondary Science")).toBeInTheDocument();
      expect(screen.getByDisplayValue("Science")).toBeInTheDocument();
      expect(screen.getByRole("option", { name: /PHY · Physics/i })).toBeInTheDocument();
      expect(screen.getByText("1 route")).toBeInTheDocument();
      expect(screen.getByText("1 active")).toBeInTheDocument();
      expect(screen.getByRole("button", { name: /Save qualifying routes/i })).toBeDisabled();
    });

    it("warns when no active subjects are available", async () => {
      get.mockImplementation((url: string) => {
        if (url === "/programmes") return Promise.resolve({ data: { programmes } });
        if (url === "/subjects?status=active") return Promise.resolve({ data: { subjects: [] } });
        return Promise.resolve({ data: { routes: [] } });
      });
      const { user } = renderWithProviders(<AdmissionQualifyingRoutesPage />);
      await screen.findByText(
        /Select a programme to begin configuring qualifying routes/i
      );
      await selectProgramme(user);

      expect(
        await screen.findByText(/No active subjects found/i)
      ).toBeInTheDocument();
    });

    it("adds and removes a route", async () => {
      const { user } = renderWithProviders(<AdmissionQualifyingRoutesPage />);
      await screen.findByText(
        /Select a programme to begin configuring qualifying routes/i
      );
      await selectProgramme(user);
      await screen.findByText(/No qualifying routes configured yet/i);

      await user.click(screen.getByRole("button", { name: /Add qualifying route/i }));
      expect(screen.getByText("Route 1")).toBeInTheDocument();
      expect(screen.getByDisplayValue("ROUTE_1")).toBeInTheDocument();

      await user.click(screen.getByRole("button", { name: /Remove route/i }));
      expect(screen.queryByText("Route 1")).not.toBeInTheDocument();
      expect(screen.getByText(/No qualifying routes configured yet/i)).toBeInTheDocument();
    });

    it("adds a subject and lets the user select it from Subject Master", async () => {
      const { user } = renderWithProviders(<AdmissionQualifyingRoutesPage />);
      await screen.findByText(
        /Select a programme to begin configuring qualifying routes/i
      );
      await selectProgramme(user);
      await screen.findByText(/No qualifying routes configured yet/i);

      await user.click(screen.getByRole("button", { name: /Add qualifying route/i }));
      await user.click(screen.getByRole("button", { name: /Add subject/i }));

      expect(screen.getByLabelText("Requirement")).toBeInTheDocument();
      expect(screen.getByLabelText("Minimum subject percentage (optional)")).toBeInTheDocument();

      await user.selectOptions(screen.getByLabelText("Subject Master"), "101");
      expect((screen.getByLabelText("Subject Master") as HTMLSelectElement).value).toBe("101");
      expect(put).not.toHaveBeenCalled();
    });

    it("supports editing route fields, percentage and active flag", async () => {
      get.mockImplementation((url: string) => {
        if (url === "/programmes") return Promise.resolve({ data: { programmes } });
        if (url === "/subjects?status=active") return Promise.resolve({ data: { subjects } });
        return Promise.resolve({ data: { routes: [route] } });
      });
      const { user } = renderWithProviders(<AdmissionQualifyingRoutesPage />);
      await screen.findByText(
        /Select a programme to begin configuring qualifying routes/i
      );
      await selectProgramme(user);
      await screen.findByDisplayValue("HSC-SCI");

      const code = screen.getByLabelText("Route code");
      await user.clear(code);
      await user.type(code, "DIPLOMA");
      await user.type(screen.getByLabelText("Route name"), " Route");
      await user.selectOptions(screen.getByLabelText("Qualification level"), "diploma");
      await user.selectOptions(screen.getByLabelText("Admission route type"), "lateral_entry");
      await user.type(screen.getByLabelText("Stream / discipline (optional)"), " Engineering");
      await user.clear(screen.getByLabelText("Minimum aggregate percentage (optional)"));
      await user.type(screen.getByLabelText("Minimum aggregate percentage (optional)"), "60");
      await user.click(screen.getByLabelText("Active route"));

      expect(screen.getByLabelText("Route code")).toHaveValue("DIPLOMA");
      expect(screen.getByLabelText("Route name")).toHaveValue(
        "Higher Secondary Science Route"
      );
      expect(screen.getByLabelText("Qualification level")).toHaveValue("diploma");
      expect(screen.getByLabelText("Admission route type")).toHaveValue("lateral_entry");
      expect(screen.getByLabelText("Stream / discipline (optional)")).toHaveValue(
        "Science Engineering"
      );
      expect(screen.getByLabelText("Minimum aggregate percentage (optional)")).toHaveValue(60);
      expect(screen.getByLabelText("Active route")).not.toBeChecked();
    });

    it("switches programme selection and loads that programme's routes", async () => {
      get.mockImplementation((url: string) => {
        if (url === "/programmes") return Promise.resolve({ data: { programmes } });
        if (url === "/subjects?status=active") return Promise.resolve({ data: { subjects } });
        if (url.includes("/programmes/1/")) return Promise.resolve({ data: { routes: [route] } });
        return Promise.resolve({ data: { routes: [] } });
      });
      const { user } = renderWithProviders(<AdmissionQualifyingRoutesPage />);
      await screen.findByText(
        /Select a programme to begin configuring qualifying routes/i
      );
      await selectProgramme(user);
      await screen.findByDisplayValue("HSC-SCI");

      await user.selectOptions(screen.getByLabelText("Programme"), "2");
      expect(await screen.findByText(/No qualifying routes configured yet/i)).toBeInTheDocument();
      expect(get).toHaveBeenCalledWith("/admissions/programmes/2/qualifying-routes");
    });
    it("discards unsaved edits when switching to another programme", async () => {
      get.mockImplementation((url: string) => {
        if (url === "/programmes") return Promise.resolve({ data: { programmes } });
        if (url === "/subjects?status=active") return Promise.resolve({ data: { subjects } });
        if (url === "/admissions/programmes/1/qualifying-routes") {
          return Promise.resolve({ data: { routes: [route] } });
        }
        if (url === "/admissions/programmes/2/qualifying-routes") {
          return Promise.resolve({ data: { routes: [] } });
        }
        return Promise.reject(new Error(`Unexpected GET ${url}`));
      });
      const { user } = renderWithProviders(<AdmissionQualifyingRoutesPage />);
      await screen.findByText(
        /Select a programme to begin configuring qualifying routes/i
      );
      await selectProgramme(user);
      await screen.findByDisplayValue("Higher Secondary Science");

      const routeName = screen.getByLabelText("Route name");
      await user.clear(routeName);
      await user.type(routeName, "Unsaved programme one edit");
      expect(screen.getByDisplayValue("Unsaved programme one edit")).toBeInTheDocument();

      await user.selectOptions(screen.getByLabelText("Programme"), "2");

      expect(
        await screen.findByText(/No qualifying routes configured yet/i)
      ).toBeInTheDocument();
      expect(
        screen.queryByDisplayValue("Unsaved programme one edit")
      ).not.toBeInTheDocument();
      expect(
        screen.getByRole("button", { name: /Save qualifying routes/i })
      ).toBeDisabled();
    });

  });

  describe("validation and saving", () => {
    it("keeps save disabled for incomplete routes or subjects", async () => {
      const { user } = renderWithProviders(<AdmissionQualifyingRoutesPage />);
      await screen.findByText(
        /Select a programme to begin configuring qualifying routes/i
      );
      await selectProgramme(user);
      await screen.findByText(/No qualifying routes configured yet/i);

      await user.click(screen.getByRole("button", { name: /Add qualifying route/i }));
      const save = screen.getByRole("button", { name: /Save qualifying routes/i });
      expect(save).toBeDisabled();

      await user.type(screen.getByLabelText("Route name"), "Diploma Route");
      await user.click(screen.getByRole("button", { name: /Add subject/i }));
      expect(save).toBeDisabled();

      await user.selectOptions(screen.getByLabelText("Subject Master"), "101");
      expect(save).toBeEnabled();
    });

    it("saves routes with the configured payload and shows success feedback", async () => {
      const { user } = renderWithProviders(<AdmissionQualifyingRoutesPage />);
      await screen.findByText(
        /Select a programme to begin configuring qualifying routes/i
      );
      await selectProgramme(user);
      await screen.findByText(/No qualifying routes configured yet/i);

      await user.click(screen.getByRole("button", { name: /Add qualifying route/i }));
      await user.type(screen.getByLabelText("Route name"), "Higher Secondary Science");
      await user.click(screen.getByRole("button", { name: /Add subject/i }));
      await user.selectOptions(screen.getByLabelText("Subject Master"), "101");
      await user.selectOptions(screen.getByLabelText("Requirement"), "required");

      await user.click(screen.getByRole("button", { name: /Save qualifying routes/i }));

      await waitFor(() => {
        expect(put).toHaveBeenCalledWith(
          "/admissions/programmes/1/qualifying-routes",
          {
            routes: [
              expect.objectContaining({
                route_code: "ROUTE_1",
                route_name: "Higher Secondary Science",
                qualification_level: "higher_secondary",
                entry_type: "regular",
                subjects: [
                  expect.objectContaining({
                    subject_id: 101,
                    subject_code: "PHY",
                    subject_name: "Physics",
                    requirement_type: "required",
                  }),
                ],
              }),
            ],
          }
        );
      });
      await waitFor(() =>
        expect(toast.success).toHaveBeenCalledWith("Qualifying routes saved.")
      );
    });

    it("shows an error toast when saving fails", async () => {
      put.mockRejectedValueOnce(new Error("save failed"));
      const { user } = renderWithProviders(<AdmissionQualifyingRoutesPage />);
      await screen.findByText(
        /Select a programme to begin configuring qualifying routes/i
      );
      await selectProgramme(user);
      await screen.findByText(/No qualifying routes configured yet/i);

      await user.click(screen.getByRole("button", { name: /Add qualifying route/i }));
      await user.type(screen.getByLabelText("Route name"), "Diploma Route");
      await user.click(screen.getByRole("button", { name: /Add subject/i }));
      await user.selectOptions(screen.getByLabelText("Subject Master"), "101");
      await user.click(screen.getByRole("button", { name: /Save qualifying routes/i }));

      await waitFor(() =>
        expect(toast.error).toHaveBeenCalledWith(
          "Unable to save qualifying routes."
        )
      );
      expect(screen.getByRole("button", { name: /Save qualifying routes/i })).toBeEnabled();
    });
  });
});
