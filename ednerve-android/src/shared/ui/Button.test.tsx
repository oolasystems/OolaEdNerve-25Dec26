import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Archive, Plus, Save } from "lucide-react";
import { describe, expect, it, vi } from "vitest";
import { Button, ButtonGroup, IconButton } from "./Button";

describe("shared/ui/Button", () => {
  it("renders a default type=button with brand styling and forwards clicks", async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();
    render(<Button onClick={onClick}>Save changes</Button>);

    const button = screen.getByRole("button", { name: "Save changes" });
    expect(button).toHaveAttribute("type", "button");
    expect(button).toHaveClass("btn", "btn-primary", "btn-tone-brand", "btn-md");

    await user.click(button);
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it("supports variant, tone, size, full width and icons", () => {
    render(
      <Button variant="secondary" size="lg" fullWidth icon={Plus} endIcon={Archive}>
        Add record
      </Button>
    );

    const button = screen.getByRole("button", { name: "Add record" });
    expect(button).toHaveClass("btn-secondary", "btn-tone-neutral", "btn-lg", "btn-block");
    expect(button.querySelectorAll("svg")).toHaveLength(2);
    expect(button.querySelectorAll("svg[aria-hidden='true']")).toHaveLength(2);
  });

  it("disables the button and shows a spinner while loading", () => {
    const onClick = vi.fn();
    render(
      <Button loading onClick={onClick} endIcon={Save}>
        Saving
      </Button>
    );

    const button = screen.getByRole("button", { name: "Saving" });
    expect(button).toBeDisabled();
    expect(button).toHaveAttribute("aria-busy", "true");
    expect(button.querySelector(".spinner")).toBeInTheDocument();
    expect(button.querySelectorAll("svg")).toHaveLength(1);
  });

  it("respects an explicitly disabled button", async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();
    render(<Button disabled onClick={onClick}>Disabled</Button>);

    const button = screen.getByRole("button", { name: "Disabled" });
    expect(button).toBeDisabled();
    await user.click(button);
    expect(onClick).not.toHaveBeenCalled();
  });

  it("renders an accessible icon button with label and title", async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();
    render(
      <IconButton icon={Archive} label="Archive record" tone="danger" size="sm" onClick={onClick} />
    );

    const button = screen.getByRole("button", { name: "Archive record" });
    expect(button).toHaveAttribute("title", "Archive record");
    expect(button).toHaveClass("icon-btn-sm", "btn-tone-danger");
    await user.click(button);
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it("groups buttons with an accessible group label", () => {
    render(
      <ButtonGroup label="Form actions">
        <Button>Cancel</Button>
        <Button variant="filled">Continue</Button>
      </ButtonGroup>
    );

    expect(screen.getByRole("group", { name: "Form actions" })).toBeInTheDocument();
  });
});
