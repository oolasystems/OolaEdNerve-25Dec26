import { describe, expect, it } from "vitest";
import { formatDate, formatInstitutionType, joinLocation } from "./format";

describe("shared/lib/format", () => {
  describe("formatInstitutionType", () => {
    it("returns Unknown for an empty value", () => {
      expect(formatInstitutionType("")).toBe("Unknown");
    });

    it("turns snake_case values into title-cased words", () => {
      expect(formatInstitutionType("deemed_university")).toBe("Deemed University");
      expect(formatInstitutionType("autonomous")).toBe("Autonomous");
    });
  });

  describe("formatDate", () => {
    it("returns the fallback for empty values", () => {
      expect(formatDate(null)).toBe("—");
      expect(formatDate(undefined)).toBe("—");
      expect(formatDate("")).toBe("—");
    });

    it("formats valid ISO dates in en-IN short format", () => {
      expect(formatDate("2026-12-17T00:00:00.000Z")).toMatch(/2026/);
      expect(formatDate("2026-12-17T00:00:00.000Z")).toMatch(/Dec/);
    });
  });

  describe("joinLocation", () => {
    it("joins truthy parts with a comma", () => {
      expect(joinLocation(["Pune", null, "Maharashtra", undefined, "India"])).toBe(
        "Pune, Maharashtra, India"
      );
    });

    it("returns an empty string when no parts are present", () => {
      expect(joinLocation([null, undefined, ""])).toBe("");
    });
  });
});
