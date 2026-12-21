import { describe, expect, it, vi, beforeEach, afterEach } from "vitest";

import { authService } from "./auth-service";
import apiClient from "../config/api";

vi.mock("../config/api", () => ({
  default: {
    post: vi.fn(),
    get: vi.fn(),
  },
}));

const mockPost = vi.mocked(apiClient.post);
const mockGet = vi.mocked(apiClient.get);

beforeEach(() => {
  vi.clearAllMocks();
});

afterEach(() => {
  vi.resetAllMocks();
});

describe("authService", () => {
  describe("login", () => {
    it("returns authenticated user on successful login", async () => {
      const mockUser = {
        id: 1,
        account_type: "institution",
        institution_id: 10,
        name: "Test User",
        email: "test@example.com",
        status: "active",
        permissions: ["finance.accounting.view"],
      };

      mockPost.mockResolvedValueOnce({
        data: { token: "abc123", user: mockUser },
      });

      const result = await authService.login(
        "test@example.com",
        "password123",
      );

      expect(result.token).toBe("abc123");
      expect(result.user).toEqual(mockUser);
      expect(mockPost).toHaveBeenCalledWith("/auth/login", {
        email: "test@example.com",
        password: "password123",
        device_name: "OolaEdNerve Mobile",
      });
    });

    it("throws on login failure", async () => {
      mockPost.mockRejectedValueOnce(new Error("Network error"));

      await expect(
        authService.login("test@example.com", "wrong"),
      ).rejects.toThrow("Network error");
    });
  });

  describe("completeMfa", () => {
    it("completes MFA and returns user", async () => {
      const mockUser = {
        id: 1,
        account_type: "institution",
        institution_id: 10,
        name: "Test User",
        email: "test@example.com",
        status: "active",
      };

      mockPost.mockResolvedValueOnce({
        data: { token: "mfa-token", user: mockUser },
      });

      const result = await authService.completeMfa(
        "mfa-challenge-token",
        "123456",
      );

      expect(result.token).toBe("mfa-token");
      expect(result.user).toEqual(mockUser);
      expect(mockPost).toHaveBeenCalledWith("/auth/mfa/challenge", {
        mfa_token: "mfa-challenge-token",
        code: "123456",
      });
    });
  });

  describe("me", () => {
    it("returns current user", async () => {
      const mockUser = {
        id: 1,
        account_type: "institution",
        institution_id: 10,
        name: "Test User",
        email: "test@example.com",
        status: "active",
      };

      mockGet.mockResolvedValueOnce({ data: { user: mockUser } });

      const user = await authService.me();

      expect(user).toEqual(mockUser);
      expect(mockGet).toHaveBeenCalledWith("/auth/me", undefined);
    });

    it("passes token config when provided", async () => {
      const mockUser = {
        id: 1,
        account_type: "institution",
        institution_id: 10,
        name: "Test User",
        email: "test@example.com",
        status: "active",
      };

      mockGet.mockResolvedValueOnce({ data: { user: mockUser } });

      await authService.me("stored-token");

      expect(mockGet).toHaveBeenCalledWith("/auth/me", {
        headers: { Authorization: "Bearer stored-token" },
      });
    });
  });

  describe("logout", () => {
    it("calls API logout", async () => {
      mockPost.mockResolvedValueOnce({ data: { message: "Logged out" } });

      await authService.logout("stored-token");

      expect(mockPost).toHaveBeenCalledWith("/auth/logout", {}, {
        headers: { Authorization: "Bearer stored-token" },
      });
    });
  });
});
