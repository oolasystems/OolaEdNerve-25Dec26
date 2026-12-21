import { describe, expect, it } from "vitest";

import { ApiError } from "./api-error";
import { getRetryDelay, shouldRetryQuery } from "./query";

describe("query retry policy", () => {
  it("retries network and server errors", () => {
    expect(shouldRetryQuery(0, new Error("Network Error"))).toBe(true);
    expect(shouldRetryQuery(0, new ApiError("Server error", { status: 500 }))).toBe(true);
    expect(shouldRetryQuery(2, new ApiError("Server error", { status: 500 }))).toBe(false);
  });

  it("does not retry authentication, authorization, validation or rate limits", () => {
    expect(shouldRetryQuery(0, new ApiError("No", { status: 401 }))).toBe(false);
    expect(shouldRetryQuery(0, new ApiError("No", { status: 403 }))).toBe(false);
    expect(shouldRetryQuery(0, new ApiError("No", { status: 422 }))).toBe(false);
    expect(shouldRetryQuery(0, new ApiError("No", { status: 429 }))).toBe(false);
  });

  it("honours Retry-After and caps exponential delays", () => {
    expect(getRetryDelay(0, new ApiError("Slow", { status: 429, retryAfterSeconds: 7 })))
      .toBe(7000);
    expect(getRetryDelay(10, new Error("Network Error"))).toBe(30_000);
  });
});