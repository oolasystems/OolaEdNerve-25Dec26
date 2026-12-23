import { beforeEach, describe, expect, it, vi } from "vitest";
import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

vi.mock("../../../shared/services/applicant-portal-service", () => ({
  applicantApi: {
    application: vi.fn(),
    applicationForm: vi.fn(),
    applicationPayments: vi.fn(),
    createApplicationPaymentOrder: vi.fn(),
    verifyApplicationPayment: vi.fn(),
    updateApplication: vi.fn(),
    saveQualifications: vi.fn(),
    saveEntranceExams: vi.fn(),
    saveApplicationAnswers: vi.fn(),
    submitApplication: vi.fn(),
    clarifications: vi.fn(),
    intakes: vi.fn(),
    applications: vi.fn(),
    createApplication: vi.fn(),
    register: vi.fn(),
    verifyEmail: vi.fn(),
    resendVerification: vi.fn(),
    setPassword: vi.fn(),
    requestPasswordReset: vi.fn(),
    resetPassword: vi.fn(),
    login: vi.fn(),
    me: vi.fn(),
    profile: vi.fn(),
    updateProfile: vi.fn(),
    logout: vi.fn(),
    uploadApplicationDocument: vi.fn(),
    extractApplicationDocument: vi.fn(),
    respondToClarification: vi.fn(),
  },
  applicantToken: { get: vi.fn(), set: vi.fn(), clear: vi.fn() },
  applicantInstitutionCode: { get: vi.fn(), set: vi.fn(), clear: vi.fn() },
  getApiErrorMessage: vi.fn((_e: unknown, fallback: string) => String(fallback)),
}));
vi.mock("../auth-context", () => ({
  useApplicantAuth: vi.fn(),
}));

const mockedToastError = vi.fn();
const mockedToastSuccess = vi.fn();

vi.mock("sonner", () => ({
  toast: { success: mockedToastSuccess, error: mockedToastError, info: vi.fn(), warning: vi.fn() },
}));

import { useApplicantAuth } from "../auth-context";
import ApplicantApplicationEditorPage from "./ApplicantApplicationEditorPage";
import { renderWithRouter } from "@/test/utils";
import { applicantApi } from "../../../shared/services/applicant-portal-service";

const mockedUseAuth = vi.mocked(useApplicantAuth);
const mockedApplication = vi.mocked(applicantApi.application);
const mockedApplicationForm = vi.mocked(applicantApi.applicationForm);
const mockedApplicationPayments = vi.mocked(applicantApi.applicationPayments);
const mockedCreateOrder = vi.mocked(applicantApi.createApplicationPaymentOrder);
const mockedVerifyPayment = vi.mocked(applicantApi.verifyApplicationPayment);

const applicant = {
  id: 1,
  institution_id: 10,
  full_name: "Ada Lovelace",
  email: "ada@example.edu",
  status: "active",
  email_verified_at: "2027-01-10T09:00:00Z",
  institution: { id: 10, code: "INST01", name: "Test Institution", slug: "inst01" },
};

const application = {
  id: 42,
  application_number: "APP-2027-000042",
  status: "draft",
  intake_id: 7,
  programme: "B.Tech Computer Science",
  programme_code: "BTCSE",
  intake: "2027 B.Tech Intake",
  academic_session: "2027-28",
  full_name: "Ada Lovelace",
  updated_at: "2027-01-15T10:00:00Z",
  application_fee: 1000,
  application_fee_paid: false,
};

const paymentOrder = {
  id: 1001,
  order_id: "order_razorpay_123",
  amount: 1000,
  currency: "INR",
  key_id: "rzp_test_key",
  name: "OolaEdNerve",
  description: "Admission application fee",
  receipt: "APP-2027-000042",
};

function mockApplicantApi({
  verifyResult = { message: "Payment verified and receipt generated.", paid: true },
}: { verifyResult?: { message: string; paid: boolean } } = {}) {
  mockedApplication.mockResolvedValue(application);
  mockedApplicationForm.mockResolvedValue({
    sections: [],
    answers: {},
    qualifications: [],
    entrance_exams: [],
    documents: [],
    qualifying_routes: [],
    merit_criteria: undefined,
    form_version: { id: 1, version_number: 1 },
    application: { id: 42, application_number: "APP-2027-000042", status: "draft" },
  });
  mockedApplicationPayments.mockResolvedValue([]);
  mockedCreateOrder.mockResolvedValue(paymentOrder);
  mockedVerifyPayment.mockResolvedValue(verifyResult);
}

let capturedCheckoutOptions: {
  handler: (result: unknown) => Promise<void>;
  on: (event: string, cb: (result: unknown) => void) => void;
} | null = null;

function installMockRazorpay() {
  capturedCheckoutOptions = null;
  const onMock = vi.fn((event: string, cb: (result: unknown) => void) => {
    if (event === "payment.failed") {
      if (capturedCheckoutOptions) {
        (capturedCheckoutOptions as { _failureCallback?: (result: unknown) => void })._failureCallback = cb;
      }
    }
  });
  Object.defineProperty(window, "Razorpay", {
    writable: true,
    configurable: true,
    value: class {
      constructor(options: { handler: (result: unknown) => Promise<void> }) {
        capturedCheckoutOptions = { handler: options.handler, on: onMock };
      }
      open = vi.fn();
      on = onMock;
    } as unknown,
  });
}

async function navigateToPaymentStep() {
  const paymentStep = screen.getAllByRole("button").find(
    (b) => b.textContent?.includes("Payment"),
  );
  expect(paymentStep).toBeDefined();
  const user = userEvent.setup();
  await user.click(paymentStep!);
}

describe("ApplicantApplicationEditorPage — Razorpay payment flow", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockedUseAuth.mockReturnValue({
      applicant,
      isAuthenticated: true,
      isLoading: false,
      login: vi.fn(),
      logout: vi.fn(),
      refresh: vi.fn(),
    });
    delete (window as unknown as { Razorpay?: unknown }).Razorpay;
    capturedCheckoutOptions = null;
    mockApplicantApi();
  });

  it("renders the payment step with application number and Pay button", async () => {
    renderWithRouter(
      <ApplicantApplicationEditorPage />,
      { route: "/applicant/applications/42" },
    );

    await waitFor(() =>
      expect(screen.queryByText(/Loading admission application/i)).not.toBeInTheDocument(),
    );
    await navigateToPaymentStep();
    await waitFor(() =>
      expect(screen.getByRole("heading", { name: /Application payments/i })).toBeInTheDocument(),
    );
    expect(screen.getByRole("button", { name: /Pay application fee securely/i })).toBeInTheDocument();
  });

  it("creates a Razorpay order when Pay is clicked", async () => {
    installMockRazorpay();

    renderWithRouter(
      <ApplicantApplicationEditorPage />,
      { route: "/applicant/applications/42" },
    );

    await waitFor(() =>
      expect(screen.queryByText(/Loading admission application/i)).not.toBeInTheDocument(),
    );
    await navigateToPaymentStep();
    await waitFor(() =>
      expect(screen.getByRole("button", { name: /Pay application fee securely/i })).toBeInTheDocument(),
    );

    const user = userEvent.setup();
    await user.click(screen.getByRole("button", { name: /Pay application fee securely/i }));

    await waitFor(() => expect(mockedCreateOrder).toHaveBeenCalled());
    await waitFor(() => expect(capturedCheckoutOptions).not.toBeNull());
    expect(capturedCheckoutOptions!.handler).toBeDefined();
  });

  it("verifies payment after successful Razorpay checkout handler", async () => {
    mockApplicantApi({
      verifyResult: { message: "Payment verified and receipt generated.", paid: true },
    });
    installMockRazorpay();

    renderWithRouter(
      <ApplicantApplicationEditorPage />,
      { route: "/applicant/applications/42" },
    );

    await waitFor(() =>
      expect(screen.queryByText(/Loading admission application/i)).not.toBeInTheDocument(),
    );
    await navigateToPaymentStep();
    await waitFor(() =>
      expect(screen.getByRole("button", { name: /Pay application fee securely/i })).toBeInTheDocument(),
    );

    const user = userEvent.setup();
    await user.click(screen.getByRole("button", { name: /Pay application fee securely/i }));

    await waitFor(() => expect(capturedCheckoutOptions).not.toBeNull());

    await capturedCheckoutOptions!.handler({
      razorpay_order_id: "order_razorpay_123",
      razorpay_payment_id: "pay_razorpay_456",
      razorpay_signature: "sig_razorpay_789",
    });

    await waitFor(() => expect(mockedVerifyPayment).toHaveBeenCalled());
    await waitFor(() =>
      expect(screen.getByText(/Application fee payment verified successfully/i)).toBeInTheDocument(),
    );
  });

  it("shows error when Razorpay is not available", async () => {
    delete (window as unknown as { Razorpay?: unknown }).Razorpay;
    const origCreateElement = document.createElement.bind(document);
    const spy = vi.spyOn(document, "createElement").mockImplementation((tag: string) => {
      const el = origCreateElement(tag) as HTMLScriptElement;
      if (tag === "script") {
        (globalThis as { __testScript?: HTMLScriptElement }).__testScript = el;
      }
      return el;
    });

    try {
      renderWithRouter(
        <ApplicantApplicationEditorPage />,
        { route: "/applicant/applications/42" },
      );

      await waitFor(() =>
        expect(screen.queryByText(/Loading admission application/i)).not.toBeInTheDocument(),
      );
      await navigateToPaymentStep();
      await waitFor(() =>
        expect(screen.getByRole("button", { name: /Pay application fee securely/i })).toBeInTheDocument(),
      );

      const user = userEvent.setup();
      await user.click(screen.getByRole("button", { name: /Pay application fee securely/i }));

      // Resolve the script loading promise
      const scriptEl = (globalThis as { __testScript?: HTMLScriptElement }).__testScript as HTMLScriptElement;
      (scriptEl.onload as () => void)();

      await waitFor(() =>
        expect(document.body.textContent).toContain("Razorpay checkout did not initialise"),
      );
    } finally {
      spy.mockRestore();
      delete (globalThis as { __testScript?: HTMLScriptElement }).__testScript;
    }
  });

  it("shows payment pending state when no payment exists", async () => {
    renderWithRouter(
      <ApplicantApplicationEditorPage />,
      { route: "/applicant/applications/42" },
    );

    await waitFor(() =>
      expect(screen.queryByText(/Loading admission application/i)).not.toBeInTheDocument(),
    );
    await navigateToPaymentStep();
    await waitFor(() =>
      expect(screen.getByText(/Payment pending/i)).toBeInTheDocument(),
    );
  });

  it("handles payment failure callback", async () => {
    installMockRazorpay();

    renderWithRouter(
      <ApplicantApplicationEditorPage />,
      { route: "/applicant/applications/42" },
    );

    await waitFor(() =>
      expect(screen.queryByText(/Loading admission application/i)).not.toBeInTheDocument(),
    );
    await navigateToPaymentStep();
    await waitFor(() =>
      expect(screen.getByRole("button", { name: /Pay application fee securely/i })).toBeInTheDocument(),
    );

    const user = userEvent.setup();
    await user.click(screen.getByRole("button", { name: /Pay application fee securely/i }));

    await waitFor(() => expect(capturedCheckoutOptions).not.toBeNull());

    const failureCallback = (capturedCheckoutOptions as { _failureCallback?: (result: unknown) => void })?._failureCallback;
    expect(failureCallback).toBeDefined();
    await failureCallback!({ error: { description: "Card declined" } });

    await waitFor(() =>
      expect(document.body.textContent).toContain("Card declined"),
    );
  });
});
