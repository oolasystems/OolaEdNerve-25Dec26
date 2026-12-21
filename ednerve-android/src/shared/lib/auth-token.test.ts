import { beforeEach, describe, expect, it } from "vitest";
import { authToken } from "./auth-token";

describe("authToken", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it("stores, reads, checks and clears the bearer token", () => {
    expect(authToken.get()).toBeNull();
    expect(authToken.exists()).toBe(false);

    authToken.set("token-abc");
    expect(authToken.get()).toBe("token-abc");
    expect(authToken.exists()).toBe(true);

    authToken.clear();
    expect(authToken.get()).toBeNull();
    expect(authToken.exists()).toBe(false);
  });

  it("treats an empty token as absent", () => {
    authToken.set("");
    expect(authToken.exists()).toBe(false);
  });
});
