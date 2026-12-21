import { beforeEach, describe, expect, it, vi } from "vitest";
import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

vi.mock("@/shared/lib/api-client", () => import("@/test/mocks/api-client"));
vi.mock("sonner", () => ({
  toast: { success: vi.fn(), error: vi.fn(), info: vi.fn(), warning: vi.fn() },
}));

import { toast } from "sonner";
import apiClient from "@/shared/lib/api-client";
import FinanceReceiptsPage from "./FinanceReceiptsPage";
import { renderWithProviders } from "@/test/utils";

const get = vi.mocked(apiClient.get);
const post = vi.mocked(apiClient.post);

const receipts = [
  {
    id: 101,
    student_profile_id: 201,
    receipt_number: "INST-2027-000001",
    amount: "50000.00",
    payment_method: "bank_transfer",
    reference: "REF-2027-001",
    paid_at: "2027-01-15T10:30:00Z",
    student_profile: {
      user: { id: 301, name: "Ada Lovelace", email: "ada@example.edu" },
    },
  },
  {
    id: 102,
    student_profile_id: 202,
    receipt_number: "INST-2027-000002",
    amount: "75000.00",
    payment_method: "upi",
    reference: "REF-2027-002",
    paid_at: "2027-01-16T14:45:00Z",
    student_profile: {
      user: { id: 302, name: "Grace Hopper", email: "grace@example.edu" },
    },
  },
];

const refunds = [
  {
    id: 501,
    fee_payment_id: 101,
    student_profile_id: 201,
    refund_number: "INST-RF-20270115-00001",
    amount: "10000.00",
    reason: "Duplicate payment",
    status: "pending_approval",
    rejection_reason: null,
    refund_method: null,
    transaction_reference: null,
    payment: { receipt_number: "INST-2027-000001" },
    student_profile: { user: { name: "Ada Lovelace", email: "ada@example.edu" } },
    requester: { name: "Ada Lovelace" },
    approver: null,
  },
];

function mockFinanceApi({
  receipts: r = receipts,
  refunds: rf = refunds,
}: { receipts?: typeof receipts; refunds?: typeof refunds } = {}) {
  get.mockImplementation((url: string) => {
    if (url === "/receipts") return Promise.resolve({ data: { data: r } });
    if (url === "/finance/refunds") return Promise.resolve({ data: { data: rf } });
    return Promise.reject(new Error(`Unexpected GET ${url}`));
  });
  post.mockResolvedValue({ data: { message: "ok" } });
}

describe("FinanceReceiptsPage — Refund workflow", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockFinanceApi();
  });

  it("loads receipts and refunds tables", async () => {
    renderWithProviders(<FinanceReceiptsPage />);
    expect(
      await screen.findByRole("cell", { name: "INST-2027-000001" }),
    ).toBeInTheDocument();
    expect(
      await screen.findByRole("cell", { name: "INST-2027-000002" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("cell", { name: "INST-RF-20270115-00001" }),
    ).toBeInTheDocument();
  });

  it("shows loading state while data loads", () => {
    get.mockImplementation(() => new Promise(() => {}));
    renderWithProviders(<FinanceReceiptsPage />);
    expect(screen.getByText("Loading receipts...")).toBeInTheDocument();
  });

  it("shows retry button on receipts load error", async () => {
    get.mockRejectedValueOnce(new Error("receipts offline"));
    renderWithProviders(<FinanceReceiptsPage />);
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Unable to load receipts.",
    );
    expect(screen.getByRole("button", { name: /Retry/i })).toBeInTheDocument();
  });

  it("shows refund status on receipts without allowing institution-side initiation", async () => {
    renderWithProviders(<FinanceReceiptsPage />);
    await screen.findByRole("cell", { name: "INST-2027-000001" });
    // The same pending refund is intentionally visible in both the receipt
    // status column and the refund-management table.
    expect(await screen.findAllByText("pending approval")).toHaveLength(2);
    expect(screen.queryByRole("button", { name: /Request refund/i })).not.toBeInTheDocument();
    expect(post).not.toHaveBeenCalled();
  });

  it("approves a pending refund request", async () => {
    const user = userEvent.setup();
    renderWithProviders(<FinanceReceiptsPage />);
    await screen.findByRole("cell", { name: "INST-RF-20270115-00001" });

    await user.click(screen.getByRole("button", { name: /Approve/i }));
    await waitFor(() => expect(post).toHaveBeenCalledTimes(1));
    expect(post.mock.calls[0][0]).toBe("/finance/refunds/501/approve");
    await waitFor(() =>
      expect(toast.success).toHaveBeenCalledWith(
        "Refund approved. Record processing after funds are returned.",
      ),
    );
  });

  it("rejects a pending refund request with reason", async () => {
    const user = userEvent.setup();
    const promptSpy = vi
      .spyOn(window, "prompt")
      .mockImplementation(() => "Invalid documentation");

    renderWithProviders(<FinanceReceiptsPage />);
    await screen.findByRole("cell", { name: "INST-RF-20270115-00001" });

    await user.click(screen.getByRole("button", { name: /Reject/i }));
    await waitFor(() =>
      expect(post).toHaveBeenCalledWith("/finance/refunds/501/reject", {
        rejection_reason: "Invalid documentation",
      }),
    );
    await waitFor(() =>
      expect(toast.success).toHaveBeenCalledWith("Refund request rejected."),
    );
    promptSpy.mockRestore();
  });

  it("processes an approved refund with method and reference", async () => {
    const user = userEvent.setup();
    const approvedRefund = {
      ...refunds[0],
      status: "approved",
      id: 502,
    };
    get.mockImplementation((url: string) => {
      if (url === "/receipts") return Promise.resolve({ data: { data: receipts } });
      if (url === "/finance/refunds")
        return Promise.resolve({ data: { data: [approvedRefund] } });
      return Promise.reject(new Error(`Unexpected GET ${url}`));
    });
    const promptSpy = vi
      .spyOn(window, "prompt")
      .mockImplementation((message?: string) => {
        if (message?.includes("Refund method")) return "bank_transfer";
        if (message?.includes("transaction/reference")) return "TXN-2027-001";
        return "";
      });

    renderWithProviders(<FinanceReceiptsPage />);
    await screen.findByRole("cell", { name: "INST-RF-20270115-00001" });

    await user.click(screen.getByRole("button", { name: /Record processing/i }));
    await waitFor(() =>
      expect(post).toHaveBeenCalledWith("/finance/refunds/502/process", {
        refund_method: "bank_transfer",
        transaction_reference: "TXN-2027-001",
      }),
    );
    await waitFor(() =>
      expect(toast.success).toHaveBeenCalledWith("Refund marked as processed."),
    );
    promptSpy.mockRestore();
  });

  it("rejects invalid refund method on process", async () => {
    const user = userEvent.setup();
    const approvedRefund = {
      ...refunds[0],
      status: "approved",
      id: 503,
    };
    get.mockImplementation((url: string) => {
      if (url === "/receipts") return Promise.resolve({ data: { data: receipts } });
      if (url === "/finance/refunds")
        return Promise.resolve({ data: { data: [approvedRefund] } });
      return Promise.reject(new Error(`Unexpected GET ${url}`));
    });
    const promptSpy = vi
      .spyOn(window, "prompt")
      .mockImplementation(() => "invalid_method");

    renderWithProviders(<FinanceReceiptsPage />);
    await screen.findByRole("cell", { name: "INST-RF-20270115-00001" });

    await user.click(screen.getByRole("button", { name: /Record processing/i }));
    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith("Invalid refund method."),
    );
    promptSpy.mockRestore();
  });

  it("shows no receipts message when empty", async () => {
    get.mockImplementation((url: string) => {
      if (url === "/receipts") return Promise.resolve({ data: { data: [] } });
      if (url === "/finance/refunds") return Promise.resolve({ data: { data: [] } });
      return Promise.reject(new Error(`Unexpected GET ${url}`));
    });

    renderWithProviders(<FinanceReceiptsPage />);
    expect(await screen.findByText(/No payments recorded yet/i)).toBeInTheDocument();
    expect(await screen.findByText(/No refund requests have been submitted/i)).toBeInTheDocument();
  });
});
