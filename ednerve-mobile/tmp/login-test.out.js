import { jsx } from "react/jsx-runtime";
import { fireEvent, render, screen } from "@testing-library/react-native";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ApiError } from "@/lib/api-error";
const { login } = vi.hoisted(() => ({ login: vi.fn() }));
vi.mock("@/contexts/auth-context", () => ({
  useAuth: () => ({
    login,
    isLoading: false,
    completeMfa: vi.fn()
  })
}));
vi.mock("@/contexts/theme-context", () => ({
  useTheme: () => ({ theme: "light", toggle: vi.fn() })
}));
vi.mock("@/hooks/use-app-colors", () => ({
  useAppColors: () => ({
    background: "#F4F8FA",
    surface: "#FFFFFF",
    border: "#D8E3E8",
    text: "#081A2E",
    textMuted: "#56697A",
    textSecondary: "#46586A",
    textAccent: "#0B787C",
    primary: "#0BE0E7",
    primaryForeground: "#081A2E",
    danger: "#DC2626",
    cardShadow: "rgba(8, 26, 46, 0.09)",
    divider: "#D8E3E8"
  })
}));
import LoginScreen from "./login";
describe("LoginScreen", () => {
  beforeEach(() => {
    login.mockReset();
    login.mockResolvedValue({ mfa_required: false });
  });
  it("ignores rapid repeated taps and sends one request", async () => {
    render(/* @__PURE__ */ jsx(LoginScreen, {}));
    fireEvent.changeText(
      screen.getByLabelText("Email address"),
      "student@example.test"
    );
    fireEvent.changeText(screen.getByLabelText("Password"), "password");
    fireEvent.press(screen.getByRole("button", { name: "Sign in" }));
    fireEvent.press(screen.getByRole("button", { name: "Sign in" }));
    expect(login).toHaveBeenCalledTimes(1);
    expect(login).toHaveBeenCalledWith(
      "student@example.test",
      "password"
    );
  });
  it("applies a cooldown and clear retry message after a 429", async () => {
    login.mockRejectedValue(
      new ApiError("Too many requests", {
        status: 429,
        retryAfterSeconds: 45
      })
    );
    render(/* @__PURE__ */ jsx(LoginScreen, {}));
    fireEvent.changeText(
      screen.getByLabelText("Email address"),
      "student@example.test"
    );
    fireEvent.changeText(screen.getByLabelText("Password"), "password");
    fireEvent.press(screen.getByRole("button", { name: "Sign in" }));
    expect(
      await screen.findByText(/Too many login attempts\. Please try again in 45 seconds\./)
    ).toBeTruthy();
    expect(
      screen.getByRole("button", { name: "Try again in 45s" })
    ).toBeTruthy();
  });
});
