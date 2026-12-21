import { describe, expect, it } from "vitest";

import type { AuthUser } from "@/types/auth";

import {
  canAccessRoute,
  getActiveRoleCode,
  getPostAuthRoute,
  isStudentRoute,
} from "./routes";

function user(role: string, permissions: string[] = []): AuthUser {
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
    permissions,
  };
}

describe("route access", () => {
  it("resolves active role codes case-insensitively", () => {
    expect(getActiveRoleCode(user("Institution_Admin"))).toBe("institution_admin");
    expect(getActiveRoleCode(user("student"))).toBe("student");
  });

  it("allows students to access student routes", () => {
    expect(isStudentRoute("/academics/subjects")).toBe(true);
    expect(isStudentRoute("/notifications/preferences")).toBe(true);
    expect(isStudentRoute("/users")).toBe(false);
    expect(canAccessRoute(user("student"), "/academics")).toBe(true);
    expect(canAccessRoute(user("student"), "/users")).toBe(false);
  });

  it("restricts non-student roles to the role home", () => {
    const admin = user("institution_admin", ["students.view"]);

    expect(canAccessRoute(admin, "/dashboard")).toBe(true);
    expect(canAccessRoute(admin, "/academics")).toBe(false);
    expect(canAccessRoute(admin, "/users")).toBe(false);
  });

  it("routes profile completion for students and role home for administrators", () => {
    expect(getPostAuthRoute(user("student"), "complete_profile")).toBe("/profile");
    expect(getPostAuthRoute(user("institution_admin"), "complete_profile")).toBe("/dashboard");
    expect(getPostAuthRoute(user("student"))).toBe("/dashboard");
  });
});