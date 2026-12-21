import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/shared/lib/api-client", () => import("@/test/mocks/api-client"));

import apiClient from "@/shared/lib/api-client";
import {
  admissionService,
  eligibilityService,
  prnConfigurationService,
  qualifyingRouteService,
} from "./admission-service";
import { makeIntake, makeQualifyingRoute } from "@/test/factories";

const get = vi.mocked(apiClient.get);
const post = vi.mocked(apiClient.post);
const put = vi.mocked(apiClient.put);
const patch = vi.mocked(apiClient.patch);
const del = vi.mocked(apiClient.delete);

describe("admissions API services", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe("admissionService", () => {
    it("loads dashboard, intakes and a single intake", async () => {
      get.mockResolvedValueOnce({ data: { metrics: {} } });
      await expect(admissionService.getDashboard()).resolves.toEqual({ metrics: {} });
      expect(get).toHaveBeenCalledWith("/admissions/dashboard");

      const intake = makeIntake();
      get.mockResolvedValueOnce({ data: { intakes: [intake] } });
      await expect(admissionService.getIntakes()).resolves.toEqual({ intakes: [intake] });
      expect(get).toHaveBeenCalledWith("/admissions/intakes");
    });

    it("creates, updates and deletes intakes", async () => {
      const payload = {
        name: "CSE 2026",
        programme_id: 1,
        academic_session_id: 5,
        open_date: "2026-01-01",
        close_date: "2026-06-30",
        seat_capacity: 60,
      };
      post.mockResolvedValueOnce({ data: { message: "Created", intake: makeIntake() } });
      await admissionService.createIntake(payload);
      expect(post).toHaveBeenCalledWith("/admissions/intakes", payload);

      patch.mockResolvedValueOnce({ data: { message: "Updated", intake: makeIntake() } });
      await admissionService.updateIntake(3, { seat_capacity: 90 });
      expect(patch).toHaveBeenCalledWith("/admissions/intakes/3", { seat_capacity: 90 });

      del.mockResolvedValueOnce({ data: { message: "Deleted" } });
      await expect(admissionService.deleteIntake(3)).resolves.toEqual({ message: "Deleted" });
      expect(del).toHaveBeenCalledWith("/admissions/intakes/3");
    });

    it("lists applications with filters and loads a single application", async () => {
      get.mockResolvedValueOnce({ data: { data: [], total: 0 } });
      const params = { page: 2, status: "new", q: "Asha", per_page: 20 };
      await admissionService.getApplications(params);
      expect(get).toHaveBeenCalledWith("/admissions/applications", { params });

      get.mockResolvedValueOnce({ data: { application: { id: 21 } } });
      await admissionService.getApplication(21);
      expect(get).toHaveBeenCalledWith("/admissions/applications/21");
    });

    it("downloads an application document as a blob", async () => {
      const blob = new Blob(["pdf"]);
      get.mockResolvedValueOnce({ data: blob });
      const result = await admissionService.downloadApplicationDocument(21, {
        id: 9,
      } as never);

      expect(result).toBe(blob);
      expect(get).toHaveBeenCalledWith(
        "/admissions/applications/21/documents/9",
        { responseType: "blob" }
      );
    });

    it("handles clarifications, document verification and decisions", async () => {
      post.mockResolvedValueOnce({ data: { message: "Sent", clarification: { id: 1 } } });
      await admissionService.createClarification(21, {
        request_text: "Upload marksheet",
        requested_fields: ["documents"],
      });
      expect(post).toHaveBeenCalledWith("/admissions/applications/21/clarifications", {
        request_text: "Upload marksheet",
        requested_fields: ["documents"],
      });

      patch.mockResolvedValueOnce({ data: { message: "Resolved", clarification: { id: 1 } } });
      await admissionService.resolveClarification(21, 4, "Verified");
      expect(patch).toHaveBeenCalledWith(
        "/admissions/applications/21/clarifications/4/resolve",
        { resolution_notes: "Verified" }
      );

      patch.mockResolvedValueOnce({ data: { message: "Updated", document: { id: 9 } } });
      await admissionService.verifyDocument(21, 9, {
        verification_status: "verified",
        review_notes: "Clear",
      });
      expect(patch).toHaveBeenCalledWith(
        "/admissions/applications/21/documents/9/verification",
        { verification_status: "verified", review_notes: "Clear" }
      );

      patch.mockResolvedValueOnce({ data: { message: "Recorded" } });
      await admissionService.decideApplication(21, { status: "shortlisted", notes: "Good" });
      expect(patch).toHaveBeenCalledWith("/admissions/applications/21/decision", {
        status: "shortlisted",
        notes: "Good",
      });
    });

    it("prepares fee payment, enrolls applicants and resends activation", async () => {
      post.mockResolvedValueOnce({ data: { message: "Prepared" } });
      await admissionService.prepareStudentFeePayment(21);
      expect(post).toHaveBeenCalledWith(
        "/admissions/applications/21/prepare-student-fee-payment"
      );

      post.mockResolvedValueOnce({ data: { message: "Enrolled" } });
      await admissionService.enrollApplicant(21);
      expect(post).toHaveBeenCalledWith("/admissions/applications/21/enroll");

      post.mockResolvedValueOnce({ data: { message: "Activation sent" } });
      await admissionService.resendStudentActivation(21);
      expect(post).toHaveBeenCalledWith(
        "/admissions/applications/21/resend-student-activation"
      );
    });

    it("manages configurable admission forms", async () => {
      get.mockResolvedValueOnce({ data: { templates: [] } });
      await admissionService.getFormTemplates();
      expect(get).toHaveBeenCalledWith("/admissions/forms");

      get.mockResolvedValueOnce({ data: { template: {}, version: {}, sections: [] } });
      await admissionService.getFormTemplate(4, 2);
      expect(get).toHaveBeenCalledWith("/admissions/forms/4", {
        params: { version_id: 2 },
      });

      get.mockResolvedValueOnce({ data: { template: {}, version: {}, sections: [] } });
      await admissionService.getFormTemplate(4);
      expect(get).toHaveBeenCalledWith("/admissions/forms/4", { params: {} });

      post.mockResolvedValueOnce({ data: { template_id: 5, message: "Created" } });
      await admissionService.createFormTemplate({
        code: "UG-2026",
        name: "UG 2026",
        admission_level: "UG",
      });
      expect(post).toHaveBeenCalledWith("/admissions/forms", {
        code: "UG-2026",
        name: "UG 2026",
        admission_level: "UG",
      });

      put.mockResolvedValueOnce({ data: { message: "Saved" } });
      await admissionService.saveFormTemplate(4, 2, { name: "Updated", sections: [] });
      expect(put).toHaveBeenCalledWith("/admissions/forms/4", {
        name: "Updated",
        sections: [],
        version_id: 2,
      });

      post.mockResolvedValueOnce({ data: { version_id: 3, message: "Created" } });
      await admissionService.createFormVersion(4);
      expect(post).toHaveBeenCalledWith("/admissions/forms/4/versions");

      post.mockResolvedValueOnce({ data: { message: "Published" } });
      await admissionService.publishFormVersion(4, 3);
      expect(post).toHaveBeenCalledWith("/admissions/forms/4/versions/3/publish");
    });

    it("propagates API failures", async () => {
      get.mockRejectedValueOnce(new Error("service unavailable"));
      await expect(admissionService.getDashboard()).rejects.toThrow(
        "service unavailable"
      );
    });
  });

  describe("qualifyingRouteService", () => {
    it("loads, saves and lists subjects for qualifying routes", async () => {
      const route = makeQualifyingRoute();
      get.mockResolvedValueOnce({ data: { routes: [route] } });
      await expect(qualifyingRouteService.getRoutes(1)).resolves.toEqual({
        routes: [route],
      });
      expect(get).toHaveBeenCalledWith("/admissions/programmes/1/qualifying-routes");

      put.mockResolvedValueOnce({ data: { routes: [route] } });
      await qualifyingRouteService.saveRoutes(1, [route]);
      expect(put).toHaveBeenCalledWith(
        "/admissions/programmes/1/qualifying-routes",
        { routes: [route] }
      );

      get.mockResolvedValueOnce({ data: { subjects: [] } });
      await qualifyingRouteService.getSubjects();
      expect(get).toHaveBeenCalledWith("/subjects?status=active");
    });
  });

  describe("eligibilityService", () => {
    it("loads intakes and intake details", async () => {
      get.mockResolvedValueOnce({ data: { intakes: [] } });
      await eligibilityService.getIntakes();
      expect(get).toHaveBeenCalledWith("/admissions/eligibility/intakes");

      get.mockResolvedValueOnce({ data: { intake: {}, applications: [] } });
      await eligibilityService.getIntake(7);
      expect(get).toHaveBeenCalledWith("/admissions/eligibility/intakes/7");
    });

    it("saves criteria and assesses an application", async () => {
      const payload = {
        criteria: { minimum_percentage: 50, required_subjects: ["Mathematics"] },
        administrator_notes: "Verified",
      };
      put.mockResolvedValueOnce({ data: { message: "Saved", criteria: payload.criteria } });
      await eligibilityService.saveCriteria(7, payload);
      expect(put).toHaveBeenCalledWith(
        "/admissions/eligibility/intakes/7/criteria",
        payload
      );

      post.mockResolvedValueOnce({
        data: { message: "Assessed", assessment: { status: "eligible", checks: [] } },
      });
      await eligibilityService.assess(21, "Looks good");
      expect(post).toHaveBeenCalledWith(
        "/admissions/eligibility/applications/21/assess",
        { remarks: "Looks good" }
      );
    });
  });

  describe("prnConfigurationService", () => {
    it("loads and saves identifier configuration and mappings", async () => {
      const configuration = {
        enabled: true,
        label: "PRN",
        separator: "/",
        sequence: { length: 4, start: 1, scope: ["programme"] },
        components: [{ type: "year" as const, format: "YYYY" as const }],
      };

      get.mockResolvedValueOnce({ data: { configuration, mappings: [] } });
      await prnConfigurationService.get();
      expect(get).toHaveBeenCalledWith("/admissions/prn-mappings");

      put.mockResolvedValueOnce({ data: { message: "Saved", configuration } });
      await prnConfigurationService.saveConfiguration(configuration);
      expect(put).toHaveBeenCalledWith(
        "/admissions/student-identifier-configuration",
        { configuration }
      );

      const mappings = [
        {
          mapping_type: "programme" as const,
          source_code: "BTCSE",
          prn_code: "CSE",
          label: "CSE",
          is_active: true,
        },
      ];
      put.mockResolvedValueOnce({ data: { message: "Saved", mappings } });
      await prnConfigurationService.saveMappings(mappings);
      expect(put).toHaveBeenCalledWith("/admissions/prn-mappings", { mappings });
    });

    it("previews an identifier", async () => {
      const payload = { programme_id: 1, academic_session_id: 5 };
      post.mockResolvedValueOnce({
        data: { identifier: "2026/CSE/0001", components: {}, complete: true },
      });
      const result = await prnConfigurationService.preview(payload);
      expect(result.identifier).toBe("2026/CSE/0001");
      expect(post).toHaveBeenCalledWith(
        "/admissions/prn-mappings/preview",
        payload
      );
    });
  });
});
