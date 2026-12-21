import { act, renderHook, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/shared/services/auth-service", () => ({
  authService: {
    isAuthenticated: vi.fn(),
    getCurrentUser: vi.fn(),
    login: vi.fn(),
    completeMfa: vi.fn(),
    logout: vi.fn(),
  },
}));

import { authService } from "@/shared/services/auth-service";
import { authToken } from "@/shared/lib/auth-token";
import { AuthProvider, useAuth } from "./AuthContext";
import { makeInstitutionAdmin } from "@/test/factories";

const mockedAuth = vi.mocked(authService);

describe("AuthContext", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
  });

  it("throws a helpful error when useAuth is used outside the provider", () => {
    const consoleError = vi.spyOn(console, "error").mockImplementation(() => {});
    expect(() => renderHook(() => useAuth())).toThrow(
      "useAuth must be used within an AuthProvider."
    );
    consoleError.mockRestore();
  });

  it("finishes loading as unauthenticated when no token exists", async () => {
    mockedAuth.isAuthenticated.mockReturnValue(false);
    const { result } = renderHook(() => useAuth(), { wrapper: AuthProvider });

    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(result.current.user).toBeNull();
    expect(result.current.isAuthenticated).toBe(false);
    expect(mockedAuth.getCurrentUser).not.toHaveBeenCalled();
  });

  it("restores an existing authenticated session", async () => {
    const user = makeInstitutionAdmin();
    mockedAuth.isAuthenticated.mockReturnValue(true);
    mockedAuth.getCurrentUser.mockResolvedValue(user);

    const { result } = renderHook(() => useAuth(), { wrapper: AuthProvider });
    expect(result.current.isLoading).toBe(true);

    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(result.current.user).toEqual(user);
    expect(result.current.isAuthenticated).toBe(true);
  });

  it("clears the token when the restore request is rejected with 401", async () => {
    const consoleError = vi.spyOn(console, "error").mockImplementation(() => {});
    authToken.set("stale-token");
    mockedAuth.isAuthenticated.mockReturnValue(true);
    mockedAuth.getCurrentUser.mockRejectedValue({
      isAxiosError: true,
      response: { status: 401 },
    });

    const { result } = renderHook(() => useAuth(), { wrapper: AuthProvider });
    await waitFor(() => expect(result.current.isLoading).toBe(false));

    expect(result.current.user).toBeNull();
    expect(authToken.get()).toBeNull();
    expect(consoleError).toHaveBeenCalled();
    consoleError.mockRestore();
  });

  it("keeps the token on a non-auth restore failure such as a network error", async () => {
    const consoleError = vi.spyOn(console, "error").mockImplementation(() => {});
    authToken.set("valid-token");
    mockedAuth.isAuthenticated.mockReturnValue(true);
    mockedAuth.getCurrentUser.mockRejectedValue({
      isAxiosError: true,
      response: { status: 500 },
    });

    const { result } = renderHook(() => useAuth(), { wrapper: AuthProvider });
    await waitFor(() => expect(result.current.isLoading).toBe(false));

    expect(result.current.user).toBeNull();
    expect(authToken.get()).toBe("valid-token");
    consoleError.mockRestore();
  });

  it("sets the user after authenticated login but not after MFA challenge", async () => {
    mockedAuth.isAuthenticated.mockReturnValue(false);
    const user = makeInstitutionAdmin();
    mockedAuth.login
      .mockResolvedValueOnce({ kind: "mfa_required", mfaToken: "mfa" })
      .mockResolvedValueOnce({ kind: "authenticated", user });

    const { result } = renderHook(() => useAuth(), { wrapper: AuthProvider });
    await waitFor(() => expect(result.current.isLoading).toBe(false));

    await act(async () => {
      const res = await result.current.login({ email: "a@b.c", password: "pw" });
      expect(res.kind).toBe("mfa_required");
    });
    expect(result.current.user).toBeNull();

    await act(async () => {
      await result.current.login({ email: "a@b.c", password: "pw" });
    });
    expect(result.current.user).toEqual(user);
    expect(result.current.isAuthenticated).toBe(true);
  });

  it("sets the user after completing MFA", async () => {
    mockedAuth.isAuthenticated.mockReturnValue(false);
    const user = makeInstitutionAdmin();
    mockedAuth.completeMfa.mockResolvedValue(user);
    const { result } = renderHook(() => useAuth(), { wrapper: AuthProvider });
    await waitFor(() => expect(result.current.isLoading).toBe(false));

    await act(async () => {
      await expect(result.current.completeMfa("mfa", "123456")).resolves.toEqual(user);
    });
    expect(result.current.user).toEqual(user);
  });

  it("clears local auth state on logout even if the API call fails", async () => {
    const user = makeInstitutionAdmin();
    mockedAuth.isAuthenticated.mockReturnValue(true);
    mockedAuth.getCurrentUser.mockResolvedValue(user);
    mockedAuth.logout.mockRejectedValue(new Error("network"));
    authToken.set("tok");

    const { result } = renderHook(() => useAuth(), { wrapper: AuthProvider });
    await waitFor(() => expect(result.current.user).toEqual(user));

    await act(async () => {
      await expect(result.current.logout()).rejects.toThrow("network");
    });
    expect(result.current.user).toBeNull();
    expect(authToken.get()).toBeNull();
  });
});
