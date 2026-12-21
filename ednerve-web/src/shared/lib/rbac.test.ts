import { describe, expect, it } from "vitest";
import {
  canAccess,
  canViewAdmissionDocuments,
  hasAccountType,
  hasInstitutionRole,
  hasPermissions,
  INSTITUTION_ADMIN_ROLE,
  isExamOfficer,
  isFacultyLike,
  isInstitutionAdmin,
  isInstitutionAdminRoleCode,
  isInstitutionMember,
  isPlatformAdmin,
  isStudentOnly,
  toRbacSubject,
} from "./rbac";
import {
  makeAssignment,
  makeAuthUser,
  makePlatformUser,
} from "@/test/factories";

const institutionUser = makeAuthUser({
  permissions: ["institution_users.view", "admissions.documents.view"],
  active_role_assignments: [
    makeAssignment("institution_admin", { id: 1 }),
    makeAssignment("faculty", { id: 2, role: { id: 2, code: "faculty", name: "Faculty" } }),
  ],
});

describe("shared/lib/rbac", () => {
  describe("role helpers", () => {
    it("identifies the institution admin role code", () => {
      expect(isInstitutionAdminRoleCode(INSTITUTION_ADMIN_ROLE)).toBe(true);
      expect(isInstitutionAdminRoleCode("faculty")).toBe(false);
      expect(isInstitutionAdminRoleCode(null)).toBe(false);
    });

    it("checks active role assignments and ignores inactive ones", () => {
      expect(hasInstitutionRole(institutionUser, "institution_admin")).toBe(true);
      expect(hasInstitutionRole(institutionUser, "faculty")).toBe(true);
      expect(
        hasInstitutionRole(
          makeAuthUser({
            active_role_assignments: [
              makeAssignment("faculty", { status: "inactive" }),
            ],
          }),
          "faculty"
        )
      ).toBe(false);
      expect(hasInstitutionRole(null, "faculty")).toBe(false);
    });

    it("treats an assignment without a status as active", () => {
      const user = makeAuthUser({
        active_role_assignments: [
          makeAssignment("faculty", { status: undefined }),
        ],
      });
      expect(hasInstitutionRole(user, "faculty")).toBe(true);
    });

    it("identifies student-only users", () => {
      const student = makeAuthUser({
        active_role_assignments: [
          makeAssignment("student", { role: { id: 5, code: "student", name: "Student" } }),
        ],
      });
      expect(isStudentOnly(student)).toBe(true);
      expect(isStudentOnly(institutionUser)).toBe(false);
      expect(
        isStudentOnly(
          makeAuthUser({
            active_role_assignments: [
              makeAssignment("student", { role: { id: 5, code: "student", name: "Student" } }),
              makeAssignment("faculty", { id: 2, role: { id: 2, code: "faculty", name: "Faculty" } }),
            ],
          })
        )
      ).toBe(false);
      expect(isStudentOnly(null)).toBe(false);
    });

    it("identifies institution admins, faculty, exam officers and members", () => {
      const admin = makeAuthUser({
        active_role_assignments: [makeAssignment("institution_admin")],
      });
      const faculty = makeAuthUser({
        active_role_assignments: [makeAssignment("hod")],
      });
      const officer = makeAuthUser({
        active_role_assignments: [makeAssignment("examination_officer")],
      });

      expect(isInstitutionAdmin(admin)).toBe(true);
      expect(isInstitutionAdmin(faculty)).toBe(false);
      expect(isInstitutionAdmin({ ...admin, institution_id: null })).toBe(false);

      expect(isFacultyLike(faculty)).toBe(true);
      expect(isFacultyLike(admin)).toBe(false);
      expect(isFacultyLike({ ...faculty, account_type: "platform" })).toBe(false);

      expect(isExamOfficer(officer)).toBe(true);
      expect(isExamOfficer(admin)).toBe(false);

      expect(isInstitutionMember(admin)).toBe(true);
      expect(isInstitutionMember(makePlatformUser())).toBe(false);
      expect(isInstitutionMember(null)).toBe(false);
    });

    it("identifies platform admins only when platform-scoped", () => {
      expect(isPlatformAdmin(makePlatformUser())).toBe(true);
      expect(
        isPlatformAdmin(makePlatformUser({ institution_id: 10 }))
      ).toBe(false);
      expect(isPlatformAdmin(institutionUser)).toBe(false);
      expect(isPlatformAdmin(null)).toBe(false);
    });
  });

  describe("RBAC subjects and access", () => {
    it("builds a null subject for anonymous visitors", () => {
      expect(toRbacSubject(null)).toEqual({
        accountType: null,
        permissions: undefined,
      });
    });

    it("passes institution permissions through without inventing grants", () => {
      const subject = toRbacSubject(institutionUser);
      expect(subject.accountType).toBe("institution");
      expect(subject.permissions).toEqual([
        "institution_users.view",
        "admissions.documents.view",
      ]);

      const withoutPermissions = toRbacSubject(
        makeAuthUser({ permissions: undefined })
      );
      expect(withoutPermissions.permissions).toEqual([]);
    });

    it("does not expose a client-side permission catalogue for platform users", () => {
      expect(toRbacSubject(makePlatformUser())).toEqual({
        accountType: "platform",
        permissions: undefined,
      });
    });

    it("checks account types and required permissions", () => {
      expect(hasAccountType({ accountType: "institution" }, ["institution"])).toBe(true);
      expect(hasAccountType({ accountType: null }, ["institution"])).toBe(false);

      expect(hasPermissions({ accountType: "institution" }, undefined)).toBe(true);
      expect(hasPermissions({ accountType: "institution" }, [])).toBe(true);
      expect(hasPermissions({ accountType: "institution" }, ["a"])).toBe(false);

      const subject = { accountType: "institution" as const, permissions: ["a", "b"] };
      expect(hasPermissions(subject, ["a"])).toBe(true);
      expect(hasPermissions(subject, ["a", "c"])).toBe(false);

      expect(canAccess(subject, ["institution"], ["a", "b"])).toBe(true);
      expect(canAccess(subject, ["platform"], ["a"])).toBe(false);
    });

    it("gates admission document visibility by account and permission", () => {
      expect(canViewAdmissionDocuments(institutionUser)).toBe(true);
      expect(
        canViewAdmissionDocuments(makeAuthUser({ permissions: [] }))
      ).toBe(false);
      expect(canViewAdmissionDocuments(makePlatformUser({
        permissions: ["admissions.documents.view"],
      }))).toBe(false);
      expect(canViewAdmissionDocuments(null)).toBe(false);
    });
  });
});
