
import { useMemo } from "react";
import { getColorsWithAccent } from "@/constants/theme";
import { useTheme } from "@/contexts/theme-context";

export const useAppColors = () => {
  const { resolvedMode, accentColor } = useTheme();

  const colors = useMemo(() => {
    return getColorsWithAccent(resolvedMode, accentColor);
  }, [resolvedMode, accentColor]);

  return colors;
};
