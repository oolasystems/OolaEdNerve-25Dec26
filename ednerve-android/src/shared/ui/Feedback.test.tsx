import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Alert } from "./Alert";
import { Badge, StatusBadge } from "./Badge";
import { Card, StatCard } from "./Card";
import { EmptyState } from "./EmptyState";
import { LoadingState, Spinner } from "./Spinner";

describe("shared/ui feedback and surfaces", () => {
  it.each(["error", "success", "info", "warning"] as const)(
    "renders an %s alert with role=alert",
    (tone) => {
      render(<Alert tone={tone}>Message for {tone}</Alert>);
      const alert = screen.getByRole("alert");
      expect(alert).toHaveClass("alert", `alert-${tone}`);
      expect(alert).toHaveTextContent(`Message for ${tone}`);
    }
  );

  it("allows overriding the Alert role and class", () => {
    render(
      <Alert tone="info" role="status" className="custom-alert">
        Saved
      </Alert>
    );
    expect(screen.getByRole("status")).toHaveClass("custom-alert");
  });

  it("renders Badge tone, optional dot and children", () => {
    render(<Badge tone="success" dot>Approved</Badge>);
    const badge = screen.getByText("Approved");
    expect(badge).toHaveClass("badge", "badge-success");
    expect(badge.querySelector(".badge-dot")).toBeInTheDocument();
  });

  it("maps known statuses and preserves unknown status text", () => {
    const { rerender } = render(<StatusBadge status=" Active " />);
    expect(screen.getByText("Active")).toHaveClass("badge-success");

    rerender(<StatusBadge status="INACTIVE" />);
    expect(screen.getByText("Inactive")).toHaveClass("badge-warning");

    rerender(<StatusBadge status="Pending" />);
    expect(screen.getByText("Pending")).toHaveClass("badge-neutral");
  });

  it("renders Card modifiers and arbitrary div attributes", () => {
    render(
      <Card elevated accent glow className="extra" data-testid="card">
        Body
      </Card>
    );
    expect(screen.getByTestId("card")).toHaveClass(
      "page-card",
      "page-card--elevated",
      "page-card--accent",
      "page-card--glow",
      "extra"
    );
  });

  it("formats StatCard numbers using the Indian locale and renders strings verbatim", () => {
    const { rerender } = render(
      <StatCard title="Students" value={12345} description="Enrolled" icon={<span>icon</span>} />
    );
    expect(screen.getByText("Students")).toBeInTheDocument();
    expect(screen.getByText("12,345")).toBeInTheDocument();
    expect(screen.getByText("Enrolled")).toBeInTheDocument();

    rerender(<StatCard title="Status" value="Open" icon={<span>icon</span>} />);
    expect(screen.getByText("Open")).toBeInTheDocument();
  });

  it("renders EmptyState with the default icon and optional action", () => {
    render(
      <EmptyState
        title="No applications"
        description="Try changing the filters."
        action={<button type="button">Reset</button>}
      />
    );

    expect(screen.getByText("No applications")).toBeInTheDocument();
    expect(screen.getByText("Try changing the filters.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Reset" })).toBeInTheDocument();
    expect(document.querySelector(".empty-state-icon svg")).toBeInTheDocument();
  });

  it("renders Spinner and LoadingState with accessible status labels", () => {
    const { rerender } = render(<Spinner />);
    expect(screen.getByRole("status", { name: "Loading" })).toBeInTheDocument();

    rerender(<LoadingState message="Loading records" />);
    expect(screen.getByRole("status", { name: "Loading records" })).toBeInTheDocument();
    expect(screen.getByText("Loading records")).toBeInTheDocument();
  });
});
