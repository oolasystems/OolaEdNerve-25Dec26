import { describe, expect, it } from "vitest";
import { AxiosError } from "axios";

import {
  ApiError,
  getApiErrorMessage,
  getRetryAfterSeconds,
  isApiError,
} from "./api-error";

function axiosError(
  status: number,
  data: unknown,
  headers: Record<string, string> = {},
): AxiosError {
  return new AxiosError(
    "Request failed",
    "ERR_BAD_REQUEST",
    { url: "/api/test" } as never,
    {},
    {
      status,
      statusText: "Error",
      headers,
      config: { url: "/api/test" } as never,
      data,
    } as never,
  );
}

describe("api errors", () => {
  it("preserves normalized ApiError details", () => {
    const error = new ApiError("Too many requests", {
      status: 429,
      retryAfterSeconds: 7,
    });

    expect(isApiError(error)).toBe(true);
    expect(getApiErrorMessage(error)).toBe("Too many requests");
    expect(getRetryAfterSeconds(error)).toBe(7);
  });

  it("extracts Laravel validation messages", () => {
    expect(
      getApiErrorMessage(
        axiosError(422, {
          message: "Validation failed.",
          errors: { email: ["Email is invalid."] },
        }),
      ),
    ).toBe("Email is invalid.");
  });

  it("maps authentication and authorization failures", () => {
    expect(getApiErrorMessage(axiosError(401, { message: "Unauthorized" })))
      .toBe("Unauthorized");
    expect(getApiErrorMessage(axiosError(403, { message: "Forbidden" })))
      .toBe("Forbidden");
    expect(getApiErrorMessage(axiosError(429, { message: "Slow down" })))
      .toBe("Slow down");
  });

  it("handles network failures and plain errors", () => {
    const network = new AxiosError("Network Error", "ERR_NETWORK", {} as never, {}, undefined as never);

    expect(getApiErrorMessage(network)).toContain("Network unavailable");
    expect(getApiErrorMessage(new Error("Broken"))).toBe("Broken");
  });
});