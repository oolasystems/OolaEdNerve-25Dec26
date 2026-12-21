import { vi } from "vitest";
import { act, renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";
import { ThemeProvider, useTheme } from "./ThemeProvider";

describe("ThemeProvider", () => {
  beforeEach(() => {
    localStorage.clear();
    document.documentElement.className = "";
    document.documentElement.removeAttribute("data-theme");
    document.documentElement.removeAttribute("data-accent");
  });

  it("throws when useTheme is used outside the provider", () => {
    const consoleError = vi.spyOn(console, "error").mockImplementation(() => {});
    expect(() => renderHook(() => useTheme())).toThrow(
      "useTheme must be used inside <ThemeProvider>"
    );
    consoleError.mockRestore();
  });

  it("defaults to system preference and applies the resolved theme", () => {
    const { result } = renderHook(() => useTheme(), { wrapper: ThemeProvider });

    expect(result.current.preference).toBe("system");
    expect(result.current.resolvedTheme).toBe("light");
    expect(result.current.accentPalette).toBe("teal");
    expect(result.current.accentColor).toBe("#0BC8B5");
    expect(document.documentElement.dataset.theme).toBe("light");
    expect(document.documentElement.dataset.accent).toBe("teal");
  });

  it("cycles theme preference and persists it", () => {
    const { result } = renderHook(() => useTheme(), { wrapper: ThemeProvider });

    act(() => result.current.toggle());
    expect(result.current.preference).toBe("light");
    expect(localStorage.getItem("ednerve-theme")).toBe("light");

    act(() => result.current.toggle());
    expect(result.current.preference).toBe("dark");
    expect(result.current.resolvedTheme).toBe("dark");
    expect(document.documentElement.classList.contains("dark")).toBe(true);

    act(() => result.current.toggle());
    expect(result.current.preference).toBe("system");
    expect(result.current.resolvedTheme).toBe("light");

    act(() => result.current.setTheme("dark"));
    expect(localStorage.getItem("ednerve-theme")).toBe("dark");
    expect(document.documentElement.dataset.theme).toBe("dark");
  });

  it("updates preset accent palettes and persists them", () => {
    const { result } = renderHook(() => useTheme(), { wrapper: ThemeProvider });

    act(() => result.current.setAccentPalette("violet"));
    expect(result.current.accentPalette).toBe("violet");
    expect(result.current.accentColor).toBe("#9870F5");
    expect(localStorage.getItem("ednerve-accent-palette")).toBe("violet");
    expect(document.documentElement.dataset.accent).toBe("violet");
  });

  it("accepts valid custom accent hex values and rejects invalid ones", () => {
    const { result } = renderHook(() => useTheme(), { wrapper: ThemeProvider });

    act(() => result.current.setCustomAccent("not-a-colour"));
    expect(result.current.accentPalette).toBe("teal");
    expect(result.current.accentColor).toBe("#0BC8B5");

    act(() => result.current.setCustomAccent("#112233"));
    expect(result.current.accentPalette).toBe("custom");
    expect(result.current.accentColor).toBe("#112233");
    expect(localStorage.getItem("ednerve-accent-palette")).toBe("custom");
    expect(localStorage.getItem("ednerve-custom-accent")).toBe("#112233");
  });

  it("reads persisted preferences on mount", () => {
    localStorage.setItem("ednerve-theme", "dark");
    localStorage.setItem("ednerve-accent-palette", "rose");
    const { result } = renderHook(() => useTheme(), { wrapper: ThemeProvider });

    expect(result.current.preference).toBe("dark");
    expect(result.current.resolvedTheme).toBe("dark");
    expect(result.current.accentPalette).toBe("rose");
    expect(result.current.accentColor).toBe("#E65D83");
  });
});
