const parseHex = (hex: string): [number, number, number] => {
  const value = hex.replace("#", "");
  const full = value.length === 3 ? value.split("").map((char) => char + char).join("") : value;
  return [
    parseInt(full.slice(0, 2), 16),
    parseInt(full.slice(2, 4), 16),
    parseInt(full.slice(4, 6), 16),
  ] as [number, number, number];
};

export const mixHex = (source: string, target: string, weight: number): string => {
  const from = parseHex(source);
  const to = parseHex(target);
  const channel = (index: number) =>
    Math.round(from[index] * (1 - weight) + to[index] * weight);
  return `#${[0, 1, 2]
    .map((index) => channel(index).toString(16).padStart(2, "0"))
    .join("")}`;
};

export const relativeLuminance = (hex: string): number => {
  const [r, g, b] = parseHex(hex).map((channel) => {
    const value = channel / 255;
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};

export const contrastRatio = (a: string, b: string): number => {
  const first = relativeLuminance(a);
  const second = relativeLuminance(b);
  return (Math.max(first, second) + 0.05) / (Math.min(first, second) + 0.05);
};

/**
 * Pick a foreground colour that stays readable when painted over `background`
 * (normally the accent/brand colour used for a filled button). The anchor is
 * chosen by measured contrast, not by theme mode: a light accent such as teal
 * needs a dark label, while a dark accent needs a light one.
 */
export const getReadableForeground = (
  accentColor: string,
  background: string = accentColor,
): string => {
  const darkAnchor = "#081A2E";
  const lightAnchor = "#FFFFFF";
  const bestAnchor =
    contrastRatio(darkAnchor, background) >= contrastRatio(lightAnchor, background)
      ? darkAnchor
      : lightAnchor;

  if (contrastRatio(bestAnchor, background) >= 4.5) return bestAnchor;

  let foreground = bestAnchor;
  for (let weight = 0.05; weight <= 1.0001; weight += 0.05) {
    const candidate = mixHex(accentColor, bestAnchor, weight);
    if (contrastRatio(candidate, background) >= 4.5) {
      foreground = candidate;
      break;
    }
  }
  return foreground;
};