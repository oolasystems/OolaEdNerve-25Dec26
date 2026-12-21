import { describe, expect, it } from "vitest";
import { getApplicantApiError } from "./api-error";

/** Axios exposes `isAxiosError` as a flag check, so a plain object is enough. */
function axiosError(
  data: { message?: string; errors?: Record<string, string[]> },
) {
  return {
    isAxiosError: true,
    response: { status: 422, data },
    message: "Request failed with status code 422",
  };
}

describe("getApplicantApiError", () => {
  it("returns the first validation error from the errors bag", () => {
    const error = axiosError({
      message: "The given data was invalid.",
      errors: {
        email: ["The email has already been taken.", "The email is invalid."],
        mobile: ["The mobile number is required."],
      },
    });

    expect(getApplicantApiError(error, "fallback")).toBe(
      "The email has already been taken.",
    );
  });

  it("falls back to the response message when there are no field errors", () => {
    const error = axiosError({ message: "Invalid credentials." });

    expect(getApplicantApiError(error, "fallback")).toBe(
      "Invalid credentials.",
    );
  });

  it("falls back to the caller message when the response has no details", () => {
    const error = {
      isAxiosError: true,
      response: { status: 500, data: {} },
      message: "Request failed with status code 500",
    };

    expect(getApplicantApiError(error, "Unable to register.")).toBe(
      "Unable to register.",
    );
  });

  it("handles an axios error without a response (network failure)", () => {
    const error = { isAxiosError: true, message: "Network Error" };

    expect(getApplicantApiError(error, "fallback")).toBe("fallback");
  });

  it("uses the message of a regular Error", () => {
    expect(
      getApplicantApiError(new Error("Unable to load Razorpay checkout."), "fallback"),
    ).toBe("Unable to load Razorpay checkout.");
  });

  it("uses the fallback for non-Error values", () => {
    expect(getApplicantApiError("boom", "Something went wrong.")).toBe(
      "Something went wrong.",
    );
    expect(getApplicantApiError(null, "Something went wrong.")).toBe(
      "Something went wrong.",
    );
    expect(getApplicantApiError(undefined, "Something went wrong.")).toBe(
      "Something went wrong.",
    );
  });
});
