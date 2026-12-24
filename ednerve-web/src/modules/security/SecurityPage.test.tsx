import { beforeEach, describe, expect, it, vi } from "vitest";
import { screen, waitFor } from "@testing-library/react";

vi.mock("@/shared/lib/api-client", () => import("@/test/mocks/api-client"));
vi.mock("sonner", () => ({
  toast: { success: vi.fn(), error: vi.fn(), info: vi.fn(), warning: vi.fn() },
}));
vi.mock("@/contexts/AuthContext", () => ({ useAuth: vi.fn() }));

import { toast } from "sonner";
import apiClient from "@/shared/lib/api-client";
import { useAuth } from "@/contexts/AuthContext";
import SecurityPage from "./SecurityPage";
import { renderWithProviders } from "@/test/utils";

const get = vi.mocked(apiClient.get);
const post = vi.mocked(apiClient.post);
const patch = vi.mocked(apiClient.patch);
const del = vi.mocked(apiClient.delete);
const mockedUseAuth = vi.mocked(useAuth);

const mfaStatus = {
  enrolled: false,
  confirmed: false,
  recovery_codes_remaining: 0,
  required: false,
};

const tokens = [
  { id: 1, name: "Browser session", abilities: ["*"], last_used_at: "2027-01-15T10:00:00Z", created_at: "2027-01-10T09:00:00Z", expires_at: null, current: true },
  { id: 2, name: "Mobile session", abilities: ["*"], last_used_at: "2027-01-14T08:00:00Z", created_at: "2027-01-10T08:30:00Z", expires_at: null, current: false },
];

const alerts = [
  { id: 1, kind: "auth.repeated_failures", severity: "high", message: "Repeated login failures", context: null, ip_address: "127.0.0.1", created_at: "2027-01-15T09:00:00Z", acknowledged_at: null },
];

function mockStatus(status: typeof mfaStatus) {
  post.mockImplementation((url: string) => {
    if (url === "/auth/mfa/status") return Promise.resolve({ data: status });
    return Promise.reject(new Error(`Unexpected POST ${url}`));
  });
  get.mockImplementation((url: string) => {
    if (url === "/auth/tokens") return Promise.resolve({ data: { tokens } });
    if (url === "/security/alerts") return Promise.resolve({ data: { alerts, unacknowledged_count: alerts.length } });
    return Promise.reject(new Error(`Unexpected GET ${url}`));
  });
}

describe("SecurityPage", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    mockedUseAuth.mockReturnValue({
      user: {
        id: 1,
        email: "admin@example.test",
        name: "Admin User",
        status: "active",
        account_type: "institution",
        institution_id: 1,
        active_role_assignments: [
          {
            id: 1,
            role_id: 1,
            academic_unit_id: null,
            role: { id: 1, name: "Institution Admin", code: "institution_admin" },
            status: "active",
          },
        ],
      },
      isAuthenticated: true,
      isLoading: false,
      login: vi.fn(),
      completeMfa: vi.fn(),
      logout: vi.fn(),
      updateUser: vi.fn(),
    });
    mockStatus(mfaStatus);
    patch.mockResolvedValue({ data: { message: "Alert acknowledged.", alert: alerts[0] } });
    del.mockResolvedValue({ data: { message: "Session revoked." } });
  });

  describe("MFA status loading", () => {
    it("shows not-enabled badge when MFA is not confirmed", async () => {
      renderWithProviders(<SecurityPage />);
      expect(await screen.findByRole("heading", { name: /Two-step verification \(TOTP\)/i })).toBeInTheDocument();
      expect(screen.getByText("Not enabled")).toBeInTheDocument();
      expect(screen.getByRole("button", { name: /Set up authenticator/i })).toBeInTheDocument();
    });

    it("shows enabled badge when MFA is confirmed", async () => {
      mockStatus({ ...mfaStatus, enrolled: true, confirmed: true, recovery_codes_remaining: 8 });
      renderWithProviders(<SecurityPage />);
      expect(await screen.findByRole("heading", { name: /Two-step verification \(TOTP\)/i })).toBeInTheDocument();
      expect(screen.getByText("Enabled")).toBeInTheDocument();
    });

    it("shows required warning when MFA is required for the role", async () => {
      mockStatus({ ...mfaStatus, enrolled: false, confirmed: false, required: true });
      renderWithProviders(<SecurityPage />);
      expect(await screen.findByText(/Required for your role/i)).toBeInTheDocument();
    });
  });

  describe("MFA enrolment", () => {
    it("starts enrolment and shows QR code and secret", async () => {
      post.mockImplementation((url: string) => {
        if (url === "/auth/mfa/status") return Promise.resolve({ data: mfaStatus });
        if (url === "/auth/mfa/enrol") return Promise.resolve({ data: { secret: "ABCDEFGHIJKLMNOP", otpauth_uri: "otpauth://totp/OolaEdNerve:user@example.com?secret=ABCDEFGHIJKLMNOP" } });
        return Promise.reject(new Error(`Unexpected POST ${url}`));
      });
      get.mockImplementation((url: string) => {
        if (url === "/auth/tokens") return Promise.resolve({ data: { tokens } });
        if (url === "/security/alerts") return Promise.resolve({ data: { alerts, unacknowledged_count: 0 } });
        return Promise.reject(new Error(`Unexpected GET ${url}`));
      });

      const { user } = renderWithProviders(<SecurityPage />);
      await screen.findByRole("button", { name: /Set up authenticator/i });

      await user.click(screen.getByRole("button", { name: /Set up authenticator/i }));
      expect(await screen.findByText(/Scan this QR code/i)).toBeInTheDocument();
      expect(screen.getByLabelText(/Enter the 6-digit code from the app/i)).toBeInTheDocument();
    });

    it("confirms MFA with a valid code", async () => {
      post.mockImplementation((url: string) => {
        if (url === "/auth/mfa/status") return Promise.resolve({ data: mfaStatus });
        if (url === "/auth/mfa/enrol") return Promise.resolve({ data: { secret: "ABCDEFGHIJKLMNOP", otpauth_uri: "otpauth://totp/OolaEdNerve:user@example.com?secret=ABCDEFGHIJKLMNOP" } });
        if (url === "/auth/mfa/confirm") return Promise.resolve({ data: { message: "MFA enabled.", recovery_codes: ["AAAA-BBBB-CCCC", "DDDD-EEEE-FFFF"] } });
        return Promise.reject(new Error(`Unexpected POST ${url}`));
      });
      get.mockImplementation((url: string) => {
        if (url === "/auth/tokens") return Promise.resolve({ data: { tokens } });
        if (url === "/security/alerts") return Promise.resolve({ data: { alerts, unacknowledged_count: 0 } });
        return Promise.reject(new Error(`Unexpected GET ${url}`));
      });

      const { user } = renderWithProviders(<SecurityPage />);
      await screen.findByRole("button", { name: /Set up authenticator/i });
      await user.click(screen.getByRole("button", { name: /Set up authenticator/i }));
      await screen.findByLabelText(/Enter the 6-digit code from the app/i);

      await user.type(screen.getByLabelText(/Enter the 6-digit code from the app/i), "123456");
      await user.click(screen.getByRole("button", { name: /Confirm & enable/i }));

      await waitFor(() => expect(post).toHaveBeenCalledWith("/auth/mfa/confirm", { code: "123456" }));
      await waitFor(() => expect(toast.success).toHaveBeenCalledWith("MFA enabled. Save your recovery codes."));
    });

    it("shows recovery codes after successful enrolment", async () => {
      post.mockImplementation((url: string) => {
        if (url === "/auth/mfa/status") return Promise.resolve({ data: mfaStatus });
        if (url === "/auth/mfa/enrol") return Promise.resolve({ data: { secret: "ABCDEFGHIJKLMNOP", otpauth_uri: "otpauth://totp/OolaEdNerve:user@example.com?secret=ABCDEFGHIJKLMNOP" } });
        if (url === "/auth/mfa/confirm") return Promise.resolve({ data: { message: "MFA enabled.", recovery_codes: ["AAAA-BBBB-CCCC", "DDDD-EEEE-FFFF"] } });
        return Promise.reject(new Error(`Unexpected POST ${url}`));
      });
      get.mockImplementation((url: string) => {
        if (url === "/auth/tokens") return Promise.resolve({ data: { tokens } });
        if (url === "/security/alerts") return Promise.resolve({ data: { alerts, unacknowledged_count: 0 } });
        return Promise.reject(new Error(`Unexpected GET ${url}`));
      });

      const { user } = renderWithProviders(<SecurityPage />);
      await screen.findByRole("button", { name: /Set up authenticator/i });
      await user.click(screen.getByRole("button", { name: /Set up authenticator/i }));
      await user.type(screen.getByLabelText(/Enter the 6-digit code from the app/i), "123456");
      await user.click(screen.getByRole("button", { name: /Confirm & enable/i }));

      await waitFor(() => expect(screen.getByText("AAAA-BBBB-CCCC")).toBeInTheDocument());
      expect(screen.getByText("DDDD-EEEE-FFFF")).toBeInTheDocument();
    });
  });

  describe("MFA disable", () => {
    it("disables MFA with a valid code", async () => {
      post.mockImplementation((url: string) => {
        if (url === "/auth/mfa/status") return Promise.resolve({ data: { ...mfaStatus, enrolled: true, confirmed: true } });
        if (url === "/auth/mfa/disable") return Promise.resolve({ data: { message: "MFA disabled." } });
        return Promise.reject(new Error(`Unexpected POST ${url}`));
      });
      get.mockImplementation((url: string) => {
        if (url === "/auth/tokens") return Promise.resolve({ data: { tokens } });
        if (url === "/security/alerts") return Promise.resolve({ data: { alerts, unacknowledged_count: 0 } });
        return Promise.reject(new Error(`Unexpected GET ${url}`));
      });

      const { user } = renderWithProviders(<SecurityPage />);
      expect(await screen.findByText(/Enabled/));

      await user.type(screen.getByLabelText(/Enter a code from your app to disable MFA/i), "123456");
      await user.click(screen.getByRole("button", { name: /Disable MFA/i }));

      await waitFor(() => expect(post).toHaveBeenCalledWith("/auth/mfa/disable", { code: "123456" }));
      await waitFor(() => expect(toast.success).toHaveBeenCalledWith("MFA disabled."));
    });
  });

  describe("Active sessions", () => {
    it("lists active sessions with metadata", async () => {
      renderWithProviders(<SecurityPage />);
      await screen.findByRole("heading", { name: /Active sessions/i });
      await screen.findByText("Browser session");
      expect(await screen.findByText("Mobile session")).toBeInTheDocument();
    });

    it("revokes a single session", async () => {
      const { user } = renderWithProviders(<SecurityPage />);
      await screen.findByRole("heading", { name: /Active sessions/i });
      await screen.findByText("Mobile session");

      await user.click(screen.getByRole("button", { name: /Revoke session/i }));
      await waitFor(() => expect(del).toHaveBeenCalledWith("/auth/tokens/2"));
      await waitFor(() => expect(toast.success).toHaveBeenCalledWith("Session revoked."));
    });

    it("revokes all other sessions", async () => {
      const { user } = renderWithProviders(<SecurityPage />);
      await screen.findByRole("heading", { name: /Active sessions/i });
      await screen.findByText("Browser session");

      await user.click(screen.getByRole("button", { name: /Sign out everywhere else/i }));
      await waitFor(() => expect(del).toHaveBeenCalledWith("/auth/tokens"));
      await waitFor(() => expect(toast.success).toHaveBeenCalledWith("Other sessions signed out."));
    });

    it("shows no active sessions message when empty", async () => {
      get.mockImplementation((url: string) => {
        if (url === "/auth/tokens") return Promise.resolve({ data: { tokens: [] } });
        if (url === "/security/alerts") return Promise.resolve({ data: { alerts, unacknowledged_count: 0 } });
        return Promise.reject(new Error(`Unexpected GET ${url}`));
      });
      post.mockResolvedValue({ data: mfaStatus });
      renderWithProviders(<SecurityPage />);
      await screen.findByRole("heading", { name: /Active sessions/i });
      expect(await screen.findByText(/No active sessions/i)).toBeInTheDocument();
    });
  });

  describe("Security alerts", () => {
    it("lists unacknowledged alerts with acknowledgement", async () => {
      renderWithProviders(<SecurityPage />);
      await screen.findByRole("heading", { name: /Security alerts/i });
      await screen.findByText("Repeated login failures");
      expect(screen.getByRole("button", { name: /Ack/i })).toBeInTheDocument();
    });

    it("acknowledges an alert", async () => {
      const { user } = renderWithProviders(<SecurityPage />);
      await screen.findByRole("heading", { name: /Security alerts/i });
      await screen.findByText("Repeated login failures");
      await user.click(screen.getByRole("button", { name: /Ack/i }));
      await waitFor(() => expect(patch).toHaveBeenCalledWith("/security/alerts/1/ack"));
      await waitFor(() => expect(toast.success).toHaveBeenCalledWith("Alert acknowledged."));
    });

    it("shows no alerts message when none exist", async () => {
      get.mockImplementation((url: string) => {
        if (url === "/auth/tokens") return Promise.resolve({ data: { tokens } });
        if (url === "/security/alerts") return Promise.resolve({ data: { alerts: [], unacknowledged_count: 0 } });
        return Promise.reject(new Error(`Unexpected GET ${url}`));
      });
      post.mockResolvedValue({ data: mfaStatus });
      renderWithProviders(<SecurityPage />);
      await screen.findByRole("heading", { name: /Security alerts/i });
      expect(await screen.findByText(/No unacknowledged alerts/i)).toBeInTheDocument();
    });
  });

    it("shows regenerate button after enrolment and confirmation", async () => {
      let confirmed = false;
      post.mockImplementation((url: string) => {
        if (url === "/auth/mfa/status") return Promise.resolve({ data: { ...mfaStatus, confirmed } });
        if (url === "/auth/mfa/enrol") return Promise.resolve({ data: { secret: "ABCDEFGHIJKLMNOP", otpauth_uri: "otpauth://totp/OolaEdNerve:user@example.com?secret=ABCDEFGHIJKLMNOP" } });
        if (url === "/auth/mfa/confirm") { confirmed = true; return Promise.resolve({ data: { message: "MFA enabled.", recovery_codes: ["AAAA-BBBB-CCCC", "DDDD-EEEE-FFFF"] } }); }
        return Promise.reject(new Error(`Unexpected POST ${url}`));
      });
      get.mockImplementation((url: string) => {
        if (url === "/auth/tokens") return Promise.resolve({ data: { tokens } });
        if (url === "/security/alerts") return Promise.resolve({ data: { alerts, unacknowledged_count: 0 } });
        return Promise.reject(new Error(`Unexpected GET ${url}`));
      });

      const { user } = renderWithProviders(<SecurityPage />);
      await screen.findByRole("button", { name: /Set up authenticator/i });
      await user.click(screen.getByRole("button", { name: /Set up authenticator/i }));
      await user.type(screen.getByLabelText(/Enter the 6-digit code from the app/i), "123456");
      await user.click(screen.getByRole("button", { name: /Confirm & enable/i }));

      await waitFor(() => expect(screen.getByText(/Enabled/)).toBeInTheDocument());
      expect(screen.getByRole("button", { name: /Regenerate codes/i })).toBeInTheDocument();
    });

    it("regenerates recovery codes with valid verification", async () => {
      let confirmed = false;
      post.mockImplementation((url: string) => {
        if (url === "/auth/mfa/status") return Promise.resolve({ data: { ...mfaStatus, confirmed } });
        if (url === "/auth/mfa/enrol") return Promise.resolve({ data: { secret: "ABCDEFGHIJKLMNOP", otpauth_uri: "otpauth://totp/OolaEdNerve:user@example.com?secret=ABCDEFGHIJKLMNOP" } });
        if (url === "/auth/mfa/confirm") { confirmed = true; return Promise.resolve({ data: { message: "MFA enabled.", recovery_codes: ["AAAA-BBBB-CCCC", "DDDD-EEEE-FFFF"] } }); }
        if (url === "/auth/mfa/regenerate-recovery-codes") return Promise.resolve({ data: { message: "Recovery codes regenerated.", recovery_codes: ["1111-2222-3333"] } });
        return Promise.reject(new Error(`Unexpected POST ${url}`));
      });
      get.mockImplementation((url: string) => {
        if (url === "/auth/tokens") return Promise.resolve({ data: { tokens } });
        if (url === "/security/alerts") return Promise.resolve({ data: { alerts, unacknowledged_count: 0 } });
        return Promise.reject(new Error(`Unexpected GET ${url}`));
      });

      const { user } = renderWithProviders(<SecurityPage />);
      await screen.findByRole("button", { name: /Set up authenticator/i });
      await user.click(screen.getByRole("button", { name: /Set up authenticator/i }));
      await user.type(screen.getByLabelText(/Enter the 6-digit code from the app/i), "123456");
      await user.click(screen.getByRole("button", { name: /Confirm & enable/i }));
      await waitFor(() => expect(screen.getByText(/Enabled/)).toBeInTheDocument());

      await user.click(screen.getByRole("button", { name: /Regenerate codes/i }));

      await screen.findByLabelText(/Enter a 6-digit code from your authenticator app/i);
      await user.type(screen.getByLabelText(/Enter a 6-digit code from your authenticator app/i), "654321");
      const regenButtons = await screen.findAllByRole("button", { name: /Regenerate codes/i });
      await user.click(regenButtons[regenButtons.length - 1]);

      await waitFor(() => expect(post).toHaveBeenCalledWith("/auth/mfa/regenerate-recovery-codes", { code: "654321" }));
      await waitFor(() => expect(toast.success).toHaveBeenCalledWith("Recovery codes regenerated. Save them now."));
    });

  describe("Audit integrity", () => {
    it("shows audit integrity section", async () => {
      renderWithProviders(<SecurityPage />);
      await screen.findByRole("heading", { name: /Audit integrity/i });
      expect(screen.getByRole("button", { name: /Verify audit chain/i })).toBeInTheDocument();
    });
  });
});
