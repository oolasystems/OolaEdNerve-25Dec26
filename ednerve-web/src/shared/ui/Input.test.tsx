import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { Input, Select, Textarea } from "./Input";
import { SearchInput } from "./SearchInput";

describe("shared/ui form inputs", () => {
  it("renders Input, Select and Textarea with shared classes and custom classes", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(
      <div>
        <label htmlFor="name">Name</label>
        <Input id="name" className="extra" onChange={onChange} />
        <label htmlFor="level">Level</label>
        <Select id="level" className="extra-select">
          <option value="ug">UG</option>
          <option value="pg">PG</option>
        </Select>
        <label htmlFor="notes">Notes</label>
        <Textarea id="notes" className="extra-text" />
      </div>
    );

    const input = screen.getByLabelText("Name");
    expect(input).toHaveClass("form-control", "extra");
    await user.type(input, "Ada");
    expect(onChange).toHaveBeenCalled();

    const select = screen.getByLabelText("Level");
    expect(select).toHaveClass("form-control", "form-control-select", "extra-select");
    await user.selectOptions(select, "pg");
    expect(select).toHaveValue("pg");

    expect(screen.getByLabelText("Notes")).toHaveClass(
      "form-control",
      "form-control-textarea",
      "extra-text"
    );
  });

  it("renders SearchInput with type=search and optional icon", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    const { container } = render(
      <SearchInput
        aria-label="Search programmes"
        placeholder="Search"
        wrapperClassName="wrapper-extra"
        inputClassName="input-extra"
        onChange={onChange}
      />
    );

    const input = screen.getByRole("searchbox", { name: "Search programmes" });
    expect(input).toHaveAttribute("type", "search");
    expect(input).toHaveClass("input-extra");
    expect(container.firstChild).toHaveClass("search-input", "wrapper-extra");
    await user.type(input, "cse");
    expect(onChange).toHaveBeenCalled();
  });
});
