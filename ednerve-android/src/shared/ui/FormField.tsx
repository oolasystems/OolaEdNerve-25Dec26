import {
  Children,
  cloneElement,
  Fragment,
  isValidElement,
  useId,
  type ReactElement,
  type ReactNode,
} from "react";

export interface FormFieldProps {
  label: string;
  htmlFor: string;
  required?: boolean;
  hint?: string;
  error?: string;
  children: ReactNode;
  className?: string;
}

type FormControlAccessibilityProps = {
  "aria-describedby"?: string;
  "aria-invalid"?: boolean | "true" | "false";
  "aria-required"?: boolean | "true" | "false";
  id?: string;
};

function mergeAccessibilityProps(
  existingProps: FormControlAccessibilityProps,
  accessibilityProps: FormControlAccessibilityProps,
): FormControlAccessibilityProps {
  const describedBy = [
    existingProps["aria-describedby"],
    accessibilityProps["aria-describedby"],
  ]
    .filter(Boolean)
    .join(" ");

  return {
    ...accessibilityProps,
    ...(describedBy ? { "aria-describedby": describedBy } : {}),
    ...(accessibilityProps["aria-invalid"] === undefined &&
    existingProps["aria-invalid"] !== undefined
      ? { "aria-invalid": existingProps["aria-invalid"] }
      : {}),
  };
}

/**
 * Applies field accessibility attributes to the actual control. Layout wrappers
 * (for example, password controls containing an input and a visibility button)
 * are traversed so the label never targets a wrapper or creates duplicate IDs.
 */
function attachAccessibilityProps(
  children: ReactNode,
  accessibilityProps: FormControlAccessibilityProps,
): ReactNode {
  let attached = false;

  const visit = (node: ReactNode): ReactNode => {
    if (attached || !isValidElement(node)) return node;

    if (node.type === Fragment) {
      const fragment = node as ReactElement<{ children?: ReactNode }>;
      return cloneElement(
        fragment,
        undefined,
        Children.map(fragment.props.children, visit),
      );
    }

    const element = node as ReactElement<Record<string, unknown>>;
    const isNativeControl =
      typeof element.type === "string" &&
      ["input", "select", "textarea"].includes(element.type);
    const isCustomControl = typeof element.type !== "string";

    if (isNativeControl || isCustomControl) {
      attached = true;
      const existingProps = element.props as FormControlAccessibilityProps;
      return cloneElement(element, mergeAccessibilityProps(existingProps, accessibilityProps));
    }

    // A native layout element is not the labelled control; search its children.
    if (element.props.children !== undefined) {
      return cloneElement(
        element,
        undefined,
        Children.map(element.props.children as ReactNode, visit),
      );
    }

    return node;
  };

  return Children.map(children, visit);
}

export function FormField({
  label,
  htmlFor,
  required = false,
  hint,
  error,
  children,
  className = "",
}: FormFieldProps) {
  const generatedId = useId();
  const hintId = `${generatedId}-hint`;
  const errorId = `${generatedId}-error`;
  const descriptionId = error ? errorId : hint ? hintId : undefined;

  const control = attachAccessibilityProps(children, {
    id: htmlFor,
    ...(descriptionId ? { "aria-describedby": descriptionId } : {}),
    ...(error ? { "aria-invalid": true } : {}),
    ...(required ? { "aria-required": true } : {}),
  });

  return (
    <div className={`form-group ${className}`.trim()}>
      <label className="form-label" htmlFor={htmlFor}>
        {label}
        {required && (
          <>
            {" "}
            <span className="required-mark" aria-hidden="true">
              *
            </span>
          </>
        )}
      </label>

      {control}

      {hint && !error && (
        <small id={hintId} className="field-hint">
          {hint}
        </small>
      )}
      {error && (
        <small id={errorId} className="field-error" role="alert">
          {error}
        </small>
      )}
    </div>
  );
}

export default FormField;
