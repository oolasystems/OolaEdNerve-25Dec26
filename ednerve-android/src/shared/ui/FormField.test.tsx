import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { FormField } from "./FormField";
import { Checkbox, Radio, Switch } from "./ChoiceControls";
import { SegmentedControl } from "./SegmentedControl";

describe("FormField", () => {
  it("associates the label, required marker, hint and control id", () => {
    render(
      <FormField label="Email" htmlFor="email" required hint="Use your work email">
        <input />
      </FormField>
    );

    const input = screen.getByLabelText(/Email/);
    expect(input).toHaveAttribute("id", "email");
    expect(input).toHaveAttribute("aria-required", "true");
    expect(input).toHaveAccessibleDescription("Use your work email");
    expect(screen.getByText("*")).toHaveAttribute("aria-hidden", "true");
  });

  it("shows validation errors instead of the hint and marks the control invalid", () => {
    render(
      <FormField label="Email" htmlFor="email" hint="Hint" error="Email is required">
        <input />
      </FormField>
    );

    const input = screen.getByLabelText("Email");
    expect(input).toHaveAttribute("aria-invalid", "true");
    expect(input).toHaveAccessibleDescription("Email is required");
    expect(screen.getByRole("alert")).toHaveTextContent("Email is required");
    expect(screen.queryByText("Hint")).not.toBeInTheDocument();
  });

  it("preserves existing aria-describedby values", () => {
    render(
      <FormField label="Phone" htmlFor="phone" hint="Digits only">
        <input aria-describedby="external-help" />
      </FormField>
    );

    const input = screen.getByLabelText("Phone");
    const describedBy = input.getAttribute("aria-describedby") ?? "";
    expect(describedBy).toContain("external-help");
    expect(describedBy.split(" ").length).toBeGreaterThan(1);
  });

  it("supports a control wrapped in a fragment", () => {
    render(
      <FormField label="Code" htmlFor="code" required>
        <>
          <input />
        </>
      </FormField>
    );

    expect(screen.getByLabelText(/Code/)).toHaveAttribute("id", "code");
  });
});

describe("ChoiceControls", () => {
  it("renders an interactive Checkbox with label and description", async () => {
    const user = userEvent.setup();
    render(<Checkbox label="Accept terms" description="Required to continue" />);

    const checkbox = screen.getByRole("checkbox", { name: /Accept terms/ });
    expect(checkbox).not.toBeChecked();
    await user.click(screen.getByText("Accept terms"));
    expect(checkbox).toBeChecked();
  });

  it("renders Radio inputs in the same group", async () => {
    const user = userEvent.setup();
    render(
      <div>
        <Radio name="choice" value="one" label="One" defaultChecked />
        <Radio name="choice" value="two" label="Two" />
      </div>
    );

    const one = screen.getByRole("radio", { name: "One" });
    const two = screen.getByRole("radio", { name: "Two" });
    expect(one).toBeChecked();
    await user.click(two);
    expect(two).toBeChecked();
    expect(one).not.toBeChecked();
  });

  it("renders a Switch with role=switch and toggles on keyboard activation", async () => {
    const user = userEvent.setup();
    render(<Switch label="Enable alerts" description="Email me updates" />);

    const toggle = screen.getByRole("switch", { name: /Enable alerts/ });
    expect(toggle).not.toBeChecked();
    toggle.focus();
    await user.keyboard(" ");
    expect(toggle).toBeChecked();
  });
});

describe("SegmentedControl", () => {
  it("exposes pressed state and invokes onChange for enabled options", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(
      <SegmentedControl
        ariaLabel="View mode"
        value="all"
        onChange={onChange}
        options={[
          { value: "all", label: "All" },
          { value: "active", label: "Active" },
          { value: "archived", label: "Archived", disabled: true },
        ]}
      />
    );

    expect(screen.getByRole("group", { name: "View mode" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "All" })).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByRole("button", { name: "Archived" })).toBeDisabled();

    await user.click(screen.getByRole("button", { name: "Active" }));
    expect(onChange).toHaveBeenCalledWith("active");
  });
});
