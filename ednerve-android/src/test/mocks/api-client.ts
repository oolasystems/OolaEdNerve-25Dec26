import { vi } from "vitest";

/**
 * Shared mock for `@/shared/lib/api-client`.
 *
 * Usage in a test file:
 *   vi.mock("@/shared/lib/api-client", () => import("@/test/mocks/api-client"));
 *   import apiClient from "@/shared/lib/api-client";
 *
 * Each method is a Vitest mock; reset with `vi.clearAllMocks()` in beforeEach.
 */
const apiClient = {
  get: vi.fn(),
  post: vi.fn(),
  put: vi.fn(),
  patch: vi.fn(),
  delete: vi.fn(),
  request: vi.fn(),
  defaults: { baseURL: "", headers: {} },
  interceptors: {
    request: { use: vi.fn(), eject: vi.fn() },
    response: { use: vi.fn(), eject: vi.fn() },
  },
};

export default apiClient;
