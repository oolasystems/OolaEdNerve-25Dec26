import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/shared/lib/api-client", () => import("@/test/mocks/api-client"));

import apiClient from "@/shared/lib/api-client";
import { authToken } from "@/shared/lib/auth-token";
import { authService } from "./auth-service";
import { makeInstitutionAdmin, makePlatformUser } from "@/test/factories";

const get = vi.mocked(apiClient.get);
const post = vi.mocked(apiClient.post);

describe("authService", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
  });

  it("authenticates an institution user, stores the token and includes the device name", async () => {
    const user = makeInstitutionAdmin();
    post.mockResolvedValue({ data: { token: "tok-1", user } });

    const result = await authService.login({
      email: "admin@example.edu",
      password: "secret",
    });

    expect(post).toHaveBeenCalledWith("/auth/login", {
      email: "admin@example.edu",
      password: "secret",
      device_name: "ednerve-web",
    });
    expect(result).toEqual({ kind: "authenticated", user });
    expect(authToken.get()).toBe("tok-1");
    expect(authService.isAuthenticated()).toBe(true);
  });

  it("returns an MFA challenge without storing a token", async () => {
    post.mockResolvedValue({
      data: { mfa_required: true, mfa_token: "mfa-token-123" },
    });

    const result = await authService.login({
      email: "admin@example.edu",
      password: "secret",
    });

    expect(result).toEqual({ kind: "mfa_required", mfaToken: "mfa-token-123" });
    expect(authToken.get()).toBeNull();
  });

  it("rejects an unexpected login payload", async () => {
    post.mockResolvedValue({ data: { message: "ok" } });
    await expect(
      authService.login({ email: "a@b.c", password: "x" })
    ).rejects.toThrow("Unexpected sign-in response from the server.");
  });

  it.each([
    makeInstitutionAdmin({ institution_id: null }),
    makePlatformUser({ institution_id: 10 }),
  ])("rejects accounts not scoped to a supported workspace", async (user) => {
    post.mockResolvedValue({ data: { token: "tok", user } });
    await expect(
      authService.login({ email: "a@b.c", password: "x" })
    ).rejects.toThrow(
      "Access denied. This account is not configured for the OolaEdNerve portal."
    );
    expect(authToken.get()).toBeNull();
  });

  it("completes MFA and stores the returned token", async () => {
    const user = makePlatformUser();
    post.mockResolvedValue({ data: { token: "mfa-tok", user } });

    const result = await authService.completeMfa("mfa-token", "123456");

    expect(post).toHaveBeenCalledWith("/auth/mfa/challenge", {
      mfa_token: "mfa-token",
      code: "123456",
    });
    expect(result).toEqual(user);
    expect(authToken.get()).toBe("mfa-tok");
  });

  it("rejects incomplete or unsupported MFA responses", async () => {
    post.mockResolvedValueOnce({ data: {} });
    await expect(
      authService.completeMfa("mfa-token", "123456")
    ).rejects.toThrow("Unexpected MFA response from the server.");

    post.mockResolvedValueOnce({
      data: { token: "tok", user: makePlatformUser({ institution_id: 3 }) },
    });
    await expect(
      authService.completeMfa("mfa-token", "123456")
    ).rejects.toThrow("Access denied.");
  });

  it("loads and validates the current user", async () => {
    const user = makeInstitutionAdmin();
    get.mockResolvedValue({ data: { user } });
    await expect(authService.getCurrentUser()).resolves.toEqual(user);
    expect(get).toHaveBeenCalledWith("/auth/me");

    get.mockResolvedValue({ data: { user: makeInstitutionAdmin({ institution_id: null }) } });
    await expect(authService.getCurrentUser()).rejects.toThrow("Access denied.");
  });

  it("returns the logout message and clears the token", async () => {
    authToken.set("tok");
    post.mockResolvedValue({ data: { message: "Logged out." } });

    await expect(authService.logout()).resolves.toBe("Logged out.");
    expect(authToken.get()).toBeNull();
  });

  it("still clears the local token when logout request fails", async () => {
    authToken.set("tok");
    post.mockRejectedValue(new Error("network down"));

    await expect(authService.logout()).rejects.toThrow("network down");
    expect(authToken.get()).toBeNull();
  });

  it("reports authentication based on token presence", () => {
    expect(authService.isAuthenticated()).toBe(false);
    authToken.set("tok");
    expect(authService.isAuthenticated()).toBe(true);
  });
});
