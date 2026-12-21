import { beforeEach, describe, expect, it, vi } from "vitest";

/**
 * `api.ts` calls `axios.create` twice at module load (public + applicant
 * clients) and registers a request interceptor on the applicant client, so the
 * axios mock must be created before the module is imported.
 */
const clients = vi.hoisted(() => ({
  publicClient: { get: vi.fn(), post: vi.fn(), put: vi.fn() },
  applicantClient: {
    get: vi.fn(),
    post: vi.fn(),
    put: vi.fn(),
    interceptors: { request: { use: vi.fn() } },
  },
}));

vi.mock("axios", () => ({
  default: {
    create: vi
      .fn()
      .mockReturnValueOnce(clients.publicClient)
      .mockReturnValueOnce(clients.applicantClient),
    isAxiosError: vi.fn(),
  },
}));

import {
  applicantApi,
  applicantInstitutionCode,
  applicantToken,
} from "../../modules/applicant-portal/api";

const publicPost = clients.publicClient.post;
const applicantPost = clients.applicantClient.post;
const applicantGet = clients.applicantClient.get;
const applicantPut = clients.applicantClient.put;

const requestInterceptor = clients.applicantClient.interceptors.request.use.mock
  .calls[0]?.[0] as (config: {
  headers: Record<string, string>;
}) => { headers: Record<string, string> };

describe("applicant storage helpers", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it("stores, reads and clears the applicant token", () => {
    expect(applicantToken.get()).toBeNull();

    applicantToken.set("token-123");
    expect(applicantToken.get()).toBe("token-123");
    expect(localStorage.getItem("ednerve_applicant_auth_token")).toBe(
      "token-123",
    );

    applicantToken.clear();
    expect(applicantToken.get()).toBeNull();
  });

  it("upper-cases the institution code when storing it", () => {
    applicantInstitutionCode.set("abc123");
    expect(applicantInstitutionCode.get()).toBe("ABC123");
    expect(localStorage.getItem("ednerve_applicant_institution_code")).toBe(
      "ABC123",
    );

    applicantInstitutionCode.clear();
    expect(applicantInstitutionCode.get()).toBeNull();
  });
});

describe("applicant auth header interceptor", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it("adds a Bearer header when a token is stored", () => {
    applicantToken.set("abc");

    const config = requestInterceptor({ headers: {} });

    expect(config.headers.Authorization).toBe("Bearer abc");
  });

  it("leaves the header untouched without a token", () => {
    const config = requestInterceptor({ headers: {} });

    expect(config.headers.Authorization).toBeUndefined();
  });
});

describe("applicantApi public endpoints", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("registers an applicant on the public client", async () => {
    publicPost.mockResolvedValue({ data: { message: "Registered." } });

    const payload = {
      institution_code: "ABC",
      full_name: "Asha Verma",
      email: "asha@example.com",
      mobile_country_code: "+91",
      mobile: "9876543210",
    };
    await expect(applicantApi.register(payload)).resolves.toEqual({
      message: "Registered.",
    });
    expect(publicPost).toHaveBeenCalledWith(
      "/public/applicants/register",
      payload,
    );
  });

  it("verifies an email and returns the setup token", async () => {
    publicPost.mockResolvedValue({
      data: {
        message: "Verified.",
        next_step: "set_password",
        setup_token: "setup-token",
      },
    });

    const result = await applicantApi.verifyEmail({
      institution_code: "ABC",
      email: "asha@example.com",
      token: "verify-token",
    });

    expect(publicPost).toHaveBeenCalledWith(
      "/public/applicants/verify-email",
      {
        institution_code: "ABC",
        email: "asha@example.com",
        token: "verify-token",
      },
    );
    expect(result.setup_token).toBe("setup-token");
  });

  it("requests a new verification email", async () => {
    publicPost.mockResolvedValue({ data: { message: "Sent." } });

    await applicantApi.resendVerification({
      institution_code: "ABC",
      email: "asha@example.com",
    });

    expect(publicPost).toHaveBeenCalledWith(
      "/public/applicants/resend-verification",
      { institution_code: "ABC", email: "asha@example.com" },
    );
  });

  it("sets the password with the confirmation", async () => {
    publicPost.mockResolvedValue({ data: { message: "Password set." } });

    const payload = {
      institution_code: "ABC",
      email: "asha@example.com",
      setup_token: "setup-token",
      password: "correct-horse-battery",
      password_confirmation: "correct-horse-battery",
    };
    await applicantApi.setPassword(payload);

    expect(publicPost).toHaveBeenCalledWith(
      "/public/applicants/set-password",
      payload,
    );
  });

  it("signs in with a device name and returns the access token", async () => {
    const applicant = {
      id: 7,
      institution_id: 3,
      full_name: "Asha Verma",
      email: "asha@example.com",
      status: "active",
    };
    publicPost.mockResolvedValue({
      data: { access_token: "access-token", applicant },
    });

    const result = await applicantApi.login({
      institution_code: "ABC",
      email: "asha@example.com",
      password: "secret",
    });

    expect(publicPost).toHaveBeenCalledWith("/public/applicants/login", {
      institution_code: "ABC",
      email: "asha@example.com",
      password: "secret",
      device_name: "ednerve-applicant-web",
    });
    expect(result.access_token).toBe("access-token");
    expect(result.applicant).toEqual(applicant);
  });
});

describe("applicantApi profile endpoints", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("extracts the applicant from the me endpoint", async () => {
    const applicant = { id: 7, full_name: "Asha Verma" };
    applicantGet.mockResolvedValue({ data: { applicant } });

    await expect(applicantApi.me()).resolves.toEqual(applicant);
    expect(applicantGet).toHaveBeenCalledWith("/applicants/auth/me");
  });

  it("falls back to data.data then the raw body for me", async () => {
    applicantGet.mockResolvedValueOnce({ data: { data: { id: 8 } } });
    await expect(applicantApi.me()).resolves.toEqual({ id: 8 });

    applicantGet.mockResolvedValueOnce({ data: { id: 9 } });
    await expect(applicantApi.me()).resolves.toEqual({ id: 9 });
  });

  it("loads the profile from the applicant endpoint", async () => {
    applicantGet.mockResolvedValue({
      data: { applicant: { id: 7, full_name: "Asha Verma" } },
    });

    await expect(applicantApi.profile()).resolves.toMatchObject({ id: 7 });
    expect(applicantGet).toHaveBeenCalledWith("/applicant/profile");
  });

  it("updates the profile with a PUT payload", async () => {
    const updated = { id: 7, full_name: "Asha V. Verma" };
    applicantPut.mockResolvedValue({ data: { applicant: updated } });

    const payload = {
      full_name: "Asha V. Verma",
      mobile_country_code: "+91",
      mobile: "9876543210",
    };
    await expect(applicantApi.updateProfile(payload)).resolves.toEqual(updated);
    expect(applicantPut).toHaveBeenCalledWith("/applicant/profile", payload);
  });
});

describe("applicantApi application endpoints", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("loads intakes from data.data", async () => {
    applicantGet.mockResolvedValue({ data: { data: [{ id: 3 }] } });

    await expect(applicantApi.intakes()).resolves.toEqual([{ id: 3 }]);
    expect(applicantGet).toHaveBeenCalledWith(
      "/applicant/admissions/intakes",
    );
  });

  it("loads applications and admission offers", async () => {
    applicantGet.mockResolvedValueOnce({ data: { data: [{ id: 21 }] } });
    await expect(applicantApi.applications()).resolves.toEqual([{ id: 21 }]);
    expect(applicantGet).toHaveBeenCalledWith("/applicant/applications");

    applicantGet.mockResolvedValueOnce({ data: { offers: [{ id: 4 }] } });
    await expect(applicantApi.admissionOffers()).resolves.toEqual([{ id: 4 }]);
    expect(applicantGet).toHaveBeenCalledWith("/applicant/offers");
  });

  it("responds to an admission offer with remarks", async () => {
    applicantPost.mockResolvedValue({ data: { message: "Recorded." } });

    await applicantApi.respondToAdmissionOffer(4, "rejected", "Declined.");

    expect(applicantPost).toHaveBeenCalledWith(
      "/applicant/offers/4/respond",
      { response: "rejected", remarks: "Declined." },
    );
  });

  it("creates an application for the selected intake", async () => {
    applicantPost.mockResolvedValue({
      data: { application: { id: 21, status: "draft" } },
    });

    await expect(applicantApi.createApplication(3)).resolves.toEqual({
      id: 21,
      status: "draft",
    });
    expect(applicantPost).toHaveBeenCalledWith("/applicant/applications", {
      intake_id: 3,
    });
  });

  it("loads an application, its form and its payments", async () => {
    applicantGet.mockResolvedValueOnce({
      data: { application: { id: 21, status: "draft" } },
    });
    await expect(applicantApi.application(21)).resolves.toEqual({
      id: 21,
      status: "draft",
    });
    expect(applicantGet).toHaveBeenCalledWith("/applicant/applications/21");

    applicantGet.mockResolvedValueOnce({
      data: { sections: [], documents: [], answers: {} },
    });
    await applicantApi.applicationForm(21);
    expect(applicantGet).toHaveBeenCalledWith(
      "/applicant/applications/21/form",
    );

    applicantGet.mockResolvedValueOnce({ data: { payments: [{ id: 1 }] } });
    await expect(applicantApi.applicationPayments(21)).resolves.toEqual([
      { id: 1 },
    ]);
    expect(applicantGet).toHaveBeenCalledWith(
      "/applicant/applications/21/payments",
    );
  });

  it("updates an application with an arbitrary payload", async () => {
    applicantPut.mockResolvedValue({ data: { application: { id: 21 } } });

    await applicantApi.updateApplication(21, { first_name: "Asha" });

    expect(applicantPut).toHaveBeenCalledWith("/applicant/applications/21", {
      first_name: "Asha",
    });
  });

  it("wraps answers, qualifications and entrance exams in their envelopes", async () => {
    applicantPut.mockResolvedValue({ data: { message: "Saved." } });

    await applicantApi.saveApplicationAnswers(21, { gender: "female" });
    expect(applicantPut).toHaveBeenCalledWith(
      "/applicant/applications/21/answers",
      { answers: { gender: "female" } },
    );

    const qualifications = [
      { qualification_level: "secondary", qualification_name: "10th" },
    ];
    await applicantApi.saveQualifications(21, qualifications);
    expect(applicantPut).toHaveBeenCalledWith(
      "/applicant/applications/21/qualifications",
      { qualifications },
    );

    const entranceExams = [{ exam_name: "JEE" }];
    await applicantApi.saveEntranceExams(21, entranceExams);
    expect(applicantPut).toHaveBeenCalledWith(
      "/applicant/applications/21/entrance-exams",
      { entrance_exams: entranceExams },
    );
  });

  it("submits an application with the declaration accepted", async () => {
    applicantPost.mockResolvedValue({
      data: {
        message: "Submitted.",
        application: {
          id: 21,
          application_number: "APP-1",
          status: "submitted",
          submitted_at: "2026-01-02T00:00:00Z",
        },
      },
    });

    const result = await applicantApi.submitApplication(21);

    expect(applicantPost).toHaveBeenCalledWith(
      "/applicant/applications/21/submit",
      { declaration_accepted: true },
    );
    expect(result.application.application_number).toBe("APP-1");
  });

  it("loads and responds to clarification requests", async () => {
    applicantGet.mockResolvedValue({ data: { data: [{ id: 5 }] } });
    await expect(applicantApi.clarifications(21)).resolves.toEqual([{ id: 5 }]);
    expect(applicantGet).toHaveBeenCalledWith(
      "/applicant/applications/21/clarifications",
    );

    applicantPost.mockResolvedValue({
      data: { message: "Submitted.", clarification: { id: 5 } },
    });
    await applicantApi.respondToClarification(21, 5, "Updated marksheet");
    expect(applicantPost).toHaveBeenCalledWith(
      "/applicant/applications/21/clarifications/5/respond",
      { applicant_response: "Updated marksheet" },
    );
  });
});

describe("applicantApi payments", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("creates a payment order for the application", async () => {
    applicantPost.mockResolvedValue({
      data: { order: { id: 1, order_id: "order_1", amount: 50000 } },
    });

    await expect(
      applicantApi.createApplicationPaymentOrder(21),
    ).resolves.toMatchObject({ order_id: "order_1" });
    expect(applicantPost).toHaveBeenCalledWith(
      "/applicant/applications/21/payment/order",
    );
  });

  it("verifies a payment with the gateway identifiers", async () => {
    applicantPost.mockResolvedValue({
      data: { message: "Paid.", paid: true },
    });
    const payload = {
      order_id: "order_1",
      payment_id: "pay_1",
      signature: "sig",
    };

    await expect(
      applicantApi.verifyApplicationPayment(21, payload),
    ).resolves.toEqual({ message: "Paid.", paid: true });
    expect(applicantPost).toHaveBeenCalledWith(
      "/applicant/applications/21/payment/verify",
      payload,
    );
  });
});

describe("applicantApi document uploads", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("uploads a document as multipart FormData with a long timeout", async () => {
    const file = new File(["marks"], "marksheet.pdf", {
      type: "application/pdf",
    });
    applicantPost.mockResolvedValue({
      data: { document: { id: 9, document_type: "marksheet_10th" } },
    });

    const result = await applicantApi.uploadApplicationDocument(
      21,
      "marksheet_10th",
      file,
    );

    expect(result).toEqual({ id: 9, document_type: "marksheet_10th" });
    expect(applicantPost).toHaveBeenCalledTimes(1);
    const [url, body, config] = applicantPost.mock.calls[0];
    expect(url).toBe("/applicant/applications/21/documents");
    expect(body).toBeInstanceOf(FormData);
    expect((body as FormData).get("document_type")).toBe("marksheet_10th");
    expect((body as FormData).get("file")).toBe(file);
    expect(config).toEqual({ timeout: 120000 });
    // No explicit Content-Type: the browser must set the multipart boundary.
    expect((config as Record<string, unknown>).headers).toBeUndefined();
  });

  it("requests AI extraction with the long extraction timeout", async () => {
    applicantPost.mockResolvedValue({
      data: {
        extraction: {
          document_type: "marksheet_10th",
          full_name: "Asha Verma",
          subjects: [],
          confidence_note: "High confidence.",
        },
      },
    });

    const result = await applicantApi.extractApplicationDocument(21, 9);

    expect(result.full_name).toBe("Asha Verma");
    expect(applicantPost).toHaveBeenCalledWith(
      "/applicant/applications/21/documents/9/extract",
      undefined,
      { timeout: 180000 },
    );
  });
});

describe("applicantApi logout", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
  });

  it("calls the logout endpoint and clears the token", async () => {
    applicantToken.set("token");
    applicantPost.mockResolvedValue({ data: { message: "Signed out." } });

    await applicantApi.logout();

    expect(applicantPost).toHaveBeenCalledWith("/applicants/auth/logout");
    expect(applicantToken.get()).toBeNull();
  });

  it("clears the token even when the logout request fails", async () => {
    applicantToken.set("token");
    applicantPost.mockRejectedValue(new Error("network down"));

    await expect(applicantApi.logout()).rejects.toThrow("network down");
    expect(applicantToken.get()).toBeNull();
  });
});
