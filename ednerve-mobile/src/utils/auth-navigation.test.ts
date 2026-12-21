import { describe, expect, it } from "vitest";

import type { AuthUser } from "@/types/auth";

import { getPostAuthRoute } from "./auth-navigation";

function user(role: string): AuthUser {
  return {
    id: 1,
    account_type: "institution",
    institution_id: 4,
    name: "Test User",
    email: "test@example.com",
    status: "active",
    active_role_assignments: [
      {
        id: 1,
        role_id: 1,
        academic_unit_id: null,
        role: { id: 1, code: role, name: role },
      },
    ],
  };
}

describe("post-route", () => {
  it("sends students to profile completion when required", () => {
    expect(getPostAuthRoute(user("student"), "complete_profile")).toBe("/profile");
  });

  it("sends administrators to the role home", () => {
    expect(getPostAuthRoute(user("institution_admin"), "complete_profile")).toBe("/dashboard");
  });

  it("uses the dashboard for normal sign-in", () => {
    expect(getPostAuthRoute(user("student"))).toBe("/dashboard");
    expect(getPostAuthRoute(user("institution_admin"))).toBe("/dashboard");
  });
});