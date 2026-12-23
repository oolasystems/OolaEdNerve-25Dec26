import { beforeEach, describe, expect, it, vi } from "vitest";
import { act, renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";

vi.mock("../../shared/services/applicant-portal-service", () => ({
  applicantApi: {
    me: vi.fn(),
    login: vi.fn(),
    logout: vi.fn(),
  },
  applicantToken: { get: vi.fn(), set: vi.fn(), clear: vi.fn() },
  applicantInstitutionCode: { get: vi.fn(), set: vi.fn(), clear: vi.fn() },
}));

import {
  applicantApi,
  applicantInstitutionCode,
  applicantToken,
  type ApplicantProfile,
} from "../../shared/services/applicant-portal-service";
import { ApplicantAuthProvider, useApplicantAuth } from "./auth-context";

const me = vi.mocked(applicantApi.me);
const login = vi.mocked(applicantApi.login);
const logout = vi.mocked(applicantApi.logout);
const tokenGet = vi.mocked(applicantToken.get);
const tokenSet = vi.mocked(applicantToken.set);
const tokenClear = vi.mocked(applicantToken.clear);
const codeSet = vi.mocked(applicantInstitutionCode.set);
const codeClear = vi.mocked(applicantInstitutionCode.clear);

const profile: ApplicantProfile = {
  id: 7,
  institution_id: 3,
  full_name: "Asha Verma",
  email: "asha@example.com",
  status: "active",
  institution: { id: 3, code: "ABC", name: "Example University" },
};

const wrapper = ({ children }: { children: ReactNode }) => (
  <ApplicantAuthProvider>{children}</ApplicantAuthProvider>
);

describe("ApplicantAuthProvider", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    tokenGet.mockReturnValue(null);
  });

  it("resolves immediately to signed out when no token is stored", async () => {
    const { result } = renderHook(() => useApplicantAuth(), { wrapper });

    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(result.current.isAuthenticated).toBe(false);
    expect(result.current.applicant).toBeNull();
    expect(me).not.toHaveBeenCalled();
  });

  it("restores the applicant session from a stored token", async () => {
    tokenGet.mockReturnValue("stored-token");
    me.mockResolvedValue(profile);

    const { result } = renderHook(() => useApplicantAuth(), { wrapper });

    expect(result.current.isLoading).toBe(true);
    await waitFor(() =>
      expect(result.current.applicant?.full_name).toBe("Asha Verma"),
    );
    expect(result.current.isAuthenticated).toBe(true);
    expect(result.current.isLoading).toBe(false);
    expect(me).toHaveBeenCalledTimes(1);
  });

  it("clears an invalid stored token when /me fails", async () => {
    tokenGet.mockReturnValue("expired-token");
    me.mockRejectedValue(new Error("Unauthenticated."));

    const { result } = renderHook(() => useApplicantAuth(), { wrapper });

    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(result.current.isAuthenticated).toBe(false);
    expect(tokenClear).toHaveBeenCalled();
  });

  it("stores the token and institution code after a successful login", async () => {
    login.mockResolvedValue({ access_token: "access-token", applicant: profile });

    const { result } = renderHook(() => useApplicantAuth(), { wrapper });
    await waitFor(() => expect(result.current.isLoading).toBe(false));

    await act(async () => {
      await result.current.login({
        institution_code: "ABC",
        email: "asha@example.com",
        password: "secret",
      });
    });

    expect(login).toHaveBeenCalledWith({
      institution_code: "ABC",
      email: "asha@example.com",
      password: "secret",
    });
    expect(tokenSet).toHaveBeenCalledWith("access-token");
    expect(codeSet).toHaveBeenCalledWith("ABC");
    expect(result.current.applicant).toEqual(profile);
    expect(result.current.isAuthenticated).toBe(true);
  });

  it("falls back to the submitted institution code when the profile omits it", async () => {
    login.mockResolvedValue({
      access_token: "access-token",
      applicant: { ...profile, institution: null },
    });

    const { result } = renderHook(() => useApplicantAuth(), { wrapper });
    await waitFor(() => expect(result.current.isLoading).toBe(false));

    await act(async () => {
      await result.current.login({
        institution_code: "XYZ",
        email: "asha@example.com",
        password: "secret",
      });
    });

    expect(codeSet).toHaveBeenCalledWith("XYZ");
  });

  it("rejects an unexpected login response without storing anything", async () => {
    login.mockResolvedValue({
      access_token: "",
      applicant: profile,
    });

    const { result } = renderHook(() => useApplicantAuth(), { wrapper });
    await waitFor(() => expect(result.current.isLoading).toBe(false));

    await act(async () => {
      await expect(
        result.current.login({
          institution_code: "ABC",
          email: "asha@example.com",
          password: "secret",
        }),
      ).rejects.toThrow("Unexpected applicant sign-in response.");
    });

    expect(tokenSet).not.toHaveBeenCalled();
    expect(result.current.isAuthenticated).toBe(false);
  });

  it("clears session state on logout", async () => {
    tokenGet.mockReturnValue("stored-token");
    me.mockResolvedValue(profile);
    logout.mockResolvedValue();

    const { result } = renderHook(() => useApplicantAuth(), { wrapper });
    await waitFor(() => expect(result.current.isAuthenticated).toBe(true));

    await act(async () => {
      await result.current.logout();
    });

    expect(logout).toHaveBeenCalled();
    expect(tokenClear).toHaveBeenCalled();
    expect(codeClear).toHaveBeenCalled();
    expect(result.current.applicant).toBeNull();
    expect(result.current.isAuthenticated).toBe(false);
  });

  it("still clears the session when the logout request fails", async () => {
    tokenGet.mockReturnValue("stored-token");
    me.mockResolvedValue(profile);
    logout.mockRejectedValue(new Error("network down"));

    const { result } = renderHook(() => useApplicantAuth(), { wrapper });
    await waitFor(() => expect(result.current.isAuthenticated).toBe(true));

    await act(async () => {
      await expect(result.current.logout()).rejects.toThrow("network down");
    });

    expect(tokenClear).toHaveBeenCalled();
    expect(codeClear).toHaveBeenCalled();
    expect(result.current.applicant).toBeNull();
  });

  it("refreshes the applicant profile on demand", async () => {
    tokenGet.mockReturnValue("stored-token");
    me.mockResolvedValueOnce(profile);

    const { result } = renderHook(() => useApplicantAuth(), { wrapper });
    await waitFor(() => expect(result.current.isAuthenticated).toBe(true));

    me.mockResolvedValueOnce({ ...profile, full_name: "Asha V. Verma" });
    await act(async () => {
      await result.current.refresh();
    });

    expect(result.current.applicant?.full_name).toBe("Asha V. Verma");
  });

  it("clears the session on a failed refresh", async () => {
    tokenGet.mockReturnValue("stored-token");
    me.mockResolvedValueOnce(profile);

    const { result } = renderHook(() => useApplicantAuth(), { wrapper });
    await waitFor(() => expect(result.current.isAuthenticated).toBe(true));

    me.mockRejectedValueOnce(new Error("Unauthenticated."));
    await act(async () => {
      await result.current.refresh();
    });

    expect(tokenClear).toHaveBeenCalled();
    expect(result.current.applicant).toBeNull();
  });

  it("throws when the hook is used outside the provider", () => {
    const consoleError = vi
      .spyOn(console, "error")
      .mockImplementation(() => {});
    try {
      expect(() => renderHook(() => useApplicantAuth())).toThrow(
        "useApplicantAuth must be used within ApplicantAuthProvider.",
      );
    } finally {
      consoleError.mockRestore();
    }
  });
});
