import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { DataTable, type DataTableColumn } from "./DataTable";
import { FilterSelect } from "./FilterSelect";
import { PaginationControls } from "./PaginationControls";

interface Row {
  id: number;
  name: string;
  status: string;
}

const columns: DataTableColumn<Row>[] = [
  { key: "name", header: "Name", render: (row) => row.name },
  { key: "status", header: "Status", render: (row) => row.status, align: "right" },
];

describe("shared/crud/DataTable", () => {
  it("renders columns and rows with alignment classes", () => {
    render(
      <DataTable
        columns={columns}
        rows={[
          { id: 1, name: "Ada", status: "Active" },
          { id: 2, name: "Grace", status: "Inactive" },
        ]}
        rowKey={(row) => row.id}
      />
    );

    expect(screen.getByRole("columnheader", { name: "Name" })).toBeInTheDocument();
    expect(screen.getByRole("columnheader", { name: "Status" })).toHaveClass(
      "data-table-align-right"
    );
    expect(screen.getByText("Ada")).toBeInTheDocument();
    expect(screen.getByText("Grace")).toBeInTheDocument();
  });

  it("shows loading state safely while hiding row content", () => {
    render(
      <DataTable
        columns={columns}
        rows={[{ id: 1, name: "Ada", status: "Active" }]}
        rowKey={(row) => row.id}
        loading
      />
    );

    expect(screen.getByRole("status")).toHaveTextContent("Loading records...");
    expect(screen.getByRole("table")).toHaveAttribute("aria-busy", "true");
    expect(screen.queryByText("Ada")).not.toBeInTheDocument();
  });

  it("shows API error state", () => {
    render(
      <DataTable
        columns={columns}
        rows={[]}
        rowKey={(row) => row.id}
        error="Unable to load students."
      />
    );
    expect(screen.getByRole("alert")).toHaveTextContent("Unable to load students.");
  });

  it("shows custom empty state when there are no rows", () => {
    render(
      <DataTable
        columns={columns}
        rows={[]}
        rowKey={(row) => row.id}
        emptyMessage="No students yet."
      />
    );
    expect(screen.getByRole("status")).toHaveTextContent("No students yet.");
  });
});

describe("shared/crud/PaginationControls", () => {
  it("renders range summary and disables unavailable navigation", () => {
    render(
      <PaginationControls
        page={1}
        lastPage={3}
        total={45}
        from={1}
        to={20}
        onPageChange={vi.fn()}
      />
    );

    expect(screen.getByText("Showing 1–20 of 45 records")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Previous page" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Next page" })).toBeEnabled();
  });

  it("calls onPageChange for previous and next navigation", async () => {
    const user = userEvent.setup();
    const onPageChange = vi.fn();
    render(
      <PaginationControls
        page={2}
        lastPage={3}
        total={45}
        from={21}
        to={40}
        itemLabel="students"
        onPageChange={onPageChange}
      />
    );

    await user.click(screen.getByRole("button", { name: "Previous page" }));
    expect(onPageChange).toHaveBeenLastCalledWith(1);
    await user.click(screen.getByRole("button", { name: "Next page" }));
    expect(onPageChange).toHaveBeenLastCalledWith(3);
  });

  it("ignores navigation while loading and handles null ranges", async () => {
    const user = userEvent.setup();
    const onPageChange = vi.fn();
    render(
      <PaginationControls
        page={1}
        lastPage={1}
        total={0}
        from={null}
        to={null}
        loading
        onPageChange={onPageChange}
      />
    );

    expect(screen.getByText("Showing 0–0 of 0 records")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Previous page" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Next page" })).toBeDisabled();
    await user.click(screen.getByRole("button", { name: "Next page" }));
    expect(onPageChange).not.toHaveBeenCalled();
  });
});

describe("shared/crud/FilterSelect", () => {
  it("passes the selected value back to onChange", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(
      <FilterSelect aria-label="Filter status" value="all" onChange={onChange}>
        <option value="all">All</option>
        <option value="active">Active</option>
      </FilterSelect>
    );

    const select = screen.getByRole("combobox", { name: "Filter status" });
    expect(select).toHaveClass("form-control", "filter-select");
    await user.selectOptions(select, "active");
    expect(onChange).toHaveBeenCalledWith("active");
  });
});
