import type { InputHTMLAttributes } from "react";

export interface CheckboxProps extends Omit<InputHTMLAttributes<HTMLInputElement>, "type"> {
  label?: string;
  description?: string;
}

export function Checkbox({ label, description, className = "", id, ...rest }: CheckboxProps) {
  return (
    <label className={["choice-control", "choice-checkbox", className].filter(Boolean).join(" ")}>
      <input {...rest} id={id} type="checkbox" className="choice-input" />
      <span className="choice-indicator" aria-hidden="true" />
      {(label || description) && <span className="choice-copy">
        {label && <span className="choice-label">{label}</span>}
        {description && <span className="choice-description">{description}</span>}
      </span>}
    </label>
  );
}

export interface RadioProps extends Omit<InputHTMLAttributes<HTMLInputElement>, "type"> {
  label?: string;
  description?: string;
}

export function Radio({ label, description, className = "", id, ...rest }: RadioProps) {
  return (
    <label className={["choice-control", "choice-radio", className].filter(Boolean).join(" ")}>
      <input {...rest} id={id} type="radio" className="choice-input" />
      <span className="choice-indicator" aria-hidden="true" />
      {(label || description) && <span className="choice-copy">
        {label && <span className="choice-label">{label}</span>}
        {description && <span className="choice-description">{description}</span>}
      </span>}
    </label>
  );
}

export interface SwitchProps extends Omit<InputHTMLAttributes<HTMLInputElement>, "type"> {
  label?: string;
  description?: string;
}

export function Switch({ label, description, className = "", id, ...rest }: SwitchProps) {
  return (
    <label className={["choice-control", "choice-switch", className].filter(Boolean).join(" ")}>
      <input {...rest} id={id} type="checkbox" role="switch" className="choice-input" />
      <span className="switch-track" aria-hidden="true"><span className="switch-thumb" /></span>
      {(label || description) && <span className="choice-copy">
        {label && <span className="choice-label">{label}</span>}
        {description && <span className="choice-description">{description}</span>}
      </span>}
    </label>
  );
}
