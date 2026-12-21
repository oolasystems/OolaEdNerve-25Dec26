import { describe, expect, it } from "vitest";
import { getApiErrorMessage } from "./api-error";

describe("getApiErrorMessage", () => {
  it("uses the default fallback when no error response is present", () => {
    expect(getApiErrorMessage(undefined)).toBe(
      "Something went wrong. Please try again."
    );
    expect(getApiErrorMessage(new Error("network"))).toBe(
      "Something went wrong. Please try again."
    );
  });

  it("respects a caller-provided fallback", () => {
    expect(getApiErrorMessage({}, "Custom message")).toBe("Custom message");
  });

  it("flattens validation errors into one message", () => {
    const error = {
      response: {
        data: {
          message: "The given data was invalid.",
          errors: {
            email: ["The email field is required."],
            password: ["The password must be at least 12 characters."],
          },
        },
      },
    };
    expect(getApiErrorMessage(error)).toBe(
      "The email field is required. The password must be at least 12 characters."
    );
  });

  it("returns the backend message when no field errors exist", () => {
    expect(
      getApiErrorMessage({
        response: { data: { message: "These credentials do not match." } },
      })
    ).toBe("These credentials do not match.");
  });
});
