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

  it("keeps the qualifying routes route registered in configuration", () => {
    const resolved = findItemByRoute(ROUTE_PATHS.institution.admissions.qualifyingRoutes);
    expect(resolved?.item.id).toBe("admissions-qualifying-routes");
    expect(resolved?.item.permissions).toContain("admissions.eligibility.manage");
  });
});
