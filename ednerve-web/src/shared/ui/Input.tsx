import type {
  InputHTMLAttributes,
  SelectHTMLAttributes,
  TextareaHTMLAttributes,
} from "react";

export type InputProps = InputHTMLAttributes<HTMLInputElement>;
export type SelectProps = SelectHTMLAttributes<HTMLSelectElement>;
export type TextareaProps = TextareaHTMLAttributes<HTMLTextAreaElement>;

function mergeControlClassName(className?: string): string {
  return ["form-control", className].filter(Boolean).join(" ");
}

export function Input({ className, ...rest }: InputProps) {
  return <input className={mergeControlClassName(className)} {...rest} />;
}

/** Native select with a shared custom chevron and generous right-side clearance. */
export function Select({ className, children, ...rest }: SelectProps) {
  return (
    <select className={mergeControlClassName(["form-control-select", className].filter(Boolean).join(" "))} {...rest}>
      {children}
    </select>
  );
}

export function Textarea({ className, ...rest }: TextareaProps) {
  return <textarea className={mergeControlClassName(["form-control-textarea", className].filter(Boolean).join(" "))} {...rest} />;
}
