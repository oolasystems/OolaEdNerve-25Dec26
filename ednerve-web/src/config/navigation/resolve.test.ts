import { describe, expect, it } from "vitest";
import {
  findAreaByPath,
  findItemByPath,
  findItemByRoute,
  institutionAreas,
  platformAreas,
  workspaceForPath,
} from "./resolve";
import { institutionNavigation } from "./institution.navigation";
import { ROUTE_PATHS } from "@/app/route-paths";

describe("config/navigation/resolve", () => {
  it("exposes the configured platform and institution areas", () => {
    expect(platformAreas.length).toBeGreaterThan(0);
    expect(institutionAreas).toBe(institutionNavigation);
  });

  it("finds the owning area and item for a route", () => {
    const area = findAreaByPath("/institution/admissions/applications");
    expect(area?.id).toBe("admissions");

    const resolved = findItemByPath("/institution/admissions/applications");
    expect(resolved?.area.id).toBe("admissions");
    expect(resolved?.item.route).toBe("/institution/admissions/applications");
  });

  it("resolves deep links to their parent navigation item", () => {
    const resolved = findItemByRoute("/institution/admissions/applications/42");
    expect(resolved?.item.id).toBe("admissions-applications");
  });

  it("chooses the longest matching route when areas overlap", () => {
    const resolved = findItemByRoute("/institution/academic/programmes/1/subjects");
    expect(resolved?.item.route).toBe("/institution/academic/programmes");
  });

  it("returns undefined for unknown paths", () => {
    expect(findAreaByPath("/unknown/path")).toBeUndefined();
    expect(findItemByPath("/unknown/path")).toBeUndefined();
    expect(findItemByRoute("/login")).toBeUndefined();
  });

  it("maps path prefixes to workspaces", () => {
    expect(workspaceForPath("/platform")).toBe("platform-admin");
    expect(workspaceForPath("/platform/institutions/12")).toBe("platform-admin");
    expect(workspaceForPath("/institution")).toBe("institution-admin");
    expect(workspaceForPath("/institution/academic/programmes")).toBe("institution-admin");
    expect(workspaceForPath("/login")).toBeUndefined();
    expect(workspaceForPath("/public/admissions")).toBeUndefined();
  });

  it("registers Phase 1 Finance accounting and budget sidebar routes with dedicated permissions", () => {
    const accounting = findItemByRoute(ROUTE_PATHS.institution.finance.accounting);
    const budgets = findItemByRoute(ROUTE_PATHS.institution.finance.budgets);

    expect(accounting?.item.id).toBe("finance-accounting");
    expect(accounting?.item.permissions).toContain("finance.accounting.view");
    expect(budgets?.item.id).toBe("finance-budgets");
    expect(budgets?.item.permissions).toContain("finance.budgets.view");
  });

  it("registers External Examiners as its own Examination submodule", () => {
    const examination = institutionNavigation.find((area) => area.id === "examinations");
    const examinerSection = examination?.sections.find(
      (section) => section.id === "external-examiner-management"
    );
    const examinerItem = findItemByRoute(
      "/institution/examinations/external-examiners"
    );

    expect(examinerSection?.title).toBe("EXTERNAL EXAMINER MANAGEMENT");
    expect(examinerSection?.items.map((item) => item.id)).toEqual([
      "external-examiner-management",
      "external-examiner-forms",
      "my-examiner-workspace",
    ]);
    expect(examinerItem?.area.id).toBe("examinations");
    expect(examinerItem?.item.permissions).toContain("external_examiners.view");
    expect(findItemByRoute("/institution/examinations/external-examiner-forms")?.item.id)
      .toBe("external-examiner-forms");
    expect(findItemByRoute("/institution/examinations/my-examiner-workspace")?.item.id)
      .toBe("my-examiner-workspace");
    expect(
      examination?.sections
        .find((section) => section.id === "exam-planning-setup")
        ?.items.some((item) => item.id === "external-examiner-management")
    ).toBe(false);
    expect(
      examination?.sections
        .find((section) => section.id === "examination-operations")
        ?.items.some((item) => item.id === "external-examiner-management")
    ).toBe(false);
  });

  it("groups People and Access under the Institution main navigation option", () => {
    const institution = institutionNavigation.find((area) => area.id === "institution");
    const people = institution?.sections.find((section) => section.id === "people");
    const access = institution?.sections.find((section) => section.id === "access");

    expect(institutionNavigation.some((area) => area.id === "users")).toBe(false);
    expect(institutionNavigation.some((area) => area.id === "access")).toBe(false);
    expect(people?.title).toBe("PEOPLE");
    expect(people?.items.map((item) => item.id)).toEqual([
      "institution-users",
      "students",
      "student-mentoring",
    ]);
    expect(access?.title).toBe("ROLES & ACCESS");
    expect(access?.items.map((item) => item.id)).toEqual([
      "access-roles",
      "access-assignments",
    ]);

    expect(findItemByRoute("/institution/users")?.area.id).toBe("institution");
    expect(findItemByRoute("/institution/access/roles")?.area.id).toBe("institution");
    expect(findItemByRoute("/institution/access/assignments")?.area.id).toBe("institution");
    // The Institution container must not hide People/Access for users who lack
    // the separate institution.settings.view permission.
    expect(institution?.permissions).toBeUndefined();
  });

  it("keeps External Examiner Management as a separate Examination section", () => {
    const examination = institutionNavigation.find((area) => area.id === "examinations");
    const section = examination?.sections.find(
      (candidate) => candidate.id === "external-examiner-management"
    );
    const item = findItemByRoute("/institution/examinations/external-examiners");

    expect(section?.title).toBe("EXTERNAL EXAMINER MANAGEMENT");
    expect(section?.items.map((entry) => entry.id)).toEqual([
      "external-examiner-management",
      "external-examiner-forms",
      "my-examiner-workspace",
    ]);
    expect(item?.area.id).toBe("examinations");
    expect(item?.item.permissions).toContain("external_examiners.view");
    expect(
      examination?.sections
        .find((candidate) => candidate.id === "examination-operations")
        ?.items.some((entry) => entry.id === "external-examiner-management")
    ).toBe(false);
  });

  it("keeps the qualifying routes route registered in configuration", () => {
    const resolved = findItemByRoute(ROUTE_PATHS.institution.admissions.qualifyingRoutes);
    expect(resolved?.item.id).toBe("admissions-qualifying-routes");
    expect(resolved?.item.permissions).toContain("admissions.eligibility.manage");
  });
});
