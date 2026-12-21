import { describe, expect, it } from "vitest";

import { contrastRatio, getReadableForeground, relativeLuminance } from "@/lib/color";

const ACCENTS = [
  "#0BE0E7",
  "#2563EB",
  "#7C3AED",
  "#059669",
  "#E11D48",
  "#D97706",
  "#111827",
  "#F59E0B",
];

describe("readable accent foreground", () => {
  it.each(ACCENTS)(
    "keeps %s label text readable on the accent button (light and dark surfaces)",
    (accent) => {
      const foreground = getReadableForeground(accent, accent);

      expect(contrastRatio(foreground, accent)).toBeGreaterThanOrEqual(4.5);
    },
  );

  it("uses a dark label for light accents and a light label for dark accents", () => {
    expect(relativeLuminance(getReadableForeground("#0BE0E7", "#0BE0E7"))).toBeLessThan(0.15);
    expect(relativeLuminance(getReadableForeground("#111827", "#111827"))).toBeGreaterThan(0.5);
  });
});