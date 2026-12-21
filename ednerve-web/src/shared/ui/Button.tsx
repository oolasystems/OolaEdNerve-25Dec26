import type { LucideIcon } from "lucide-react";
import { Loader2 } from "lucide-react";
import type { ButtonHTMLAttributes, ReactNode } from "react";

/**
 * Shared action styles. `primary`, `secondary`, and `danger` remain supported
 * as compatibility aliases for existing screens.
 */
export type ButtonVariant =
  | "primary"
  | "secondary"
  | "danger"
  | "ghost"
  | "filled"
  | "soft"
  | "smooth"
  | "outline"
  | "raised";
export type ButtonSize = "sm" | "md" | "lg";
export type ButtonTone =
  | "brand"
  | "neutral"
  | "success"
  | "info"
  | "warning"
  | "danger"
  | "purple";

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  tone?: ButtonTone;
  size?: ButtonSize;
  loading?: boolean;
  icon?: LucideIcon;
  endIcon?: LucideIcon;
  fullWidth?: boolean;
}

/** Shared action button. Defaults to type="button" to avoid accidental form submission. */
export function Button({
  variant = "primary",
  tone,
  size = "md",
  loading = false,
  icon: Icon,
  endIcon: EndIcon,
  fullWidth = false,
  className = "",
  disabled,
  children,
  type = "button",
  ...rest
}: ButtonProps) {
  const resolvedTone = tone ?? (variant === "danger" ? "danger" : variant === "secondary" ? "neutral" : "brand");
  const classes = [
    "btn",
    `btn-${variant}`,
    `btn-tone-${resolvedTone}`,
    `btn-${size}`,
    fullWidth ? "btn-block" : "",
    className,
  ].filter(Boolean).join(" ");

  return (
    <button
      {...rest}
      type={type}
      className={classes}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
    >
      {loading ? (
        <Loader2 size={16} className="spinner" aria-hidden="true" />
      ) : Icon ? (
        <Icon size={16} aria-hidden="true" />
      ) : null}
      {children != null && <span className="btn-label">{children}</span>}
      {!loading && EndIcon && <EndIcon size={16} aria-hidden="true" />}
    </button>
  );
}

export interface IconButtonProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, "children"> {
  icon: LucideIcon;
  label: string;
  variant?: Exclude<ButtonVariant, "primary" | "secondary" | "danger">;
  tone?: ButtonTone;
  size?: ButtonSize;
}

/** Icon-only action with a required accessible name. */
export function IconButton({
  icon: Icon,
  label,
  variant = "outline",
  tone = "neutral",
  size = "md",
  className = "",
  type = "button",
  ...rest
}: IconButtonProps) {
  return (
    <button
      {...rest}
      type={type}
      className={["icon-btn", `icon-btn-${size}`, `btn-${variant}`, `btn-tone-${tone}`, className].filter(Boolean).join(" ")}
      aria-label={label}
      title={label}
    >
      <Icon size={size === "sm" ? 15 : size === "lg" ? 19 : 17} aria-hidden="true" />
    </button>
  );
}

export interface ButtonGroupProps {
  children: ReactNode;
  className?: string;
  label?: string;
}

export function ButtonGroup({ children, className = "", label }: ButtonGroupProps) {
  return <div className={["btn-group", className].filter(Boolean).join(" ")} role="group" aria-label={label}>{children}</div>;
}

export default Button;
