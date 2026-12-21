import { useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Eye,
  Mail,
  RefreshCw,
  RotateCcw,
  Search,
  Slash,
} from "lucide-react";
import { toast } from "sonner";

import { useAuth } from "../../../contexts/AuthContext";
import { hasPermissions, toRbacSubject } from "../../../shared/lib/rbac";
import {
  useNotificationDeliveries,
  useRetryNotificationDelivery,
} from "../hooks";
import {
  DataTable,
  FilterSelect,
  PaginationControls,
} from "../../../shared/crud";
import type { DataTableColumn } from "../../../shared/crud";
import {
  Alert,
  Badge,
  Button,
  Input,
  Modal,
  SearchInput,
  StatCard,
} from "../../../shared/ui";
import { useDebouncedValue } from "../../../shared/lib/hooks/useDebouncedValue";
import { getApiErrorMessage } from "../../../shared/lib/api-error";
import type { NotificationDelivery } from "../../../shared/types/notification";
import "../notifications.css";

const STATUS_OPTIONS = [
  { value: "all", label: "All statuses" },
  { value: "sent", label: "Sent" },
  { value: "failed", label: "Failed" },
  { value: "pending", label: "Pending" },
  { value: "skipped", label: "Skipped" },
];

const CHANNEL_OPTIONS = [
  { value: "all", label: "All channels" },
  { value: "email", label: "Email" },
  { value: "in_app", label: "In-App" },
];

function formatDateTime(value: string | null): string {
  if (!value) return "—";
  return new Date(value).toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function DeliveryStatusBadge({ status }: { status: NotificationDelivery["status"] }) {
  switch (status) {
    case "sent":
      return (
        <Badge tone="success" dot>
          Sent
        </Badge>
      );
    case "failed":
      return (
        <Badge tone="danger" dot>
          Failed
        </Badge>
      );
    case "pending":
      return (
        <Badge tone="warning" dot>
          Pending
        </Badge>
      );
    case "skipped":
      return (
        <Badge tone="neutral" dot>
          Skipped
        </Badge>
      );
  }
}

export default function NotificationDeliveriesPage() {
  const { user } = useAuth();
  const canRetry = hasPermissions(toRbacSubject(user), [
    "notifications.deliveries.manage",
  ]);

  const [searchInput, setSearchInput] = useState("");
  const search = useDebouncedValue(searchInput.trim(), 350);
  const [status, setStatus] = useState("all");
  const [channel, setChannel] = useState("all");
  const [category, setCategory] = useState("all");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [page, setPage] = useState(1);
  const [inspected, setInspected] = useState<NotificationDelivery | null>(null);

  const deliveriesQuery = useNotificationDeliveries({
    page,
    per_page: 20,
    ...(status !== "all" ? { status } : {}),
    ...(channel !== "all" ? { channel } : {}),
    ...(category !== "all" ? { category } : {}),
    ...(dateFrom ? { date_from: dateFrom } : {}),
    ...(dateTo ? { date_to: dateTo } : {}),
    ...(search ? { q: search } : {}),
  });

  const retryMutation = useRetryNotificationDelivery();

  const paginator = deliveriesQuery.data?.deliveries;
  const rows = paginator?.data ?? [];
  const summary = deliveriesQuery.data?.summary ?? {
    total: 0,
    sent: 0,
    failed: 0,
    pending: 0,
    skipped: 0,
  };
  const categories = deliveriesQuery.data?.categories ?? [];

  const categoryOptions = [
    { value: "all", label: "All categories" },
    ...categories.map((cat) => ({ value: cat.key, label: cat.label })),
  ];

  const handleRetry = async (delivery: NotificationDelivery) => {
    try {
      const res = await retryMutation.mutateAsync(delivery.id);
      if (res.delivery.status === "sent") {
        toast.success("Notification delivery succeeded on retry.");
      } else {
        toast.warning(res.message || "Retry completed with failure.");
      }
      if (inspected?.id === delivery.id) {
        setInspected(res.delivery);
      }
    } catch (error) {
      toast.error(getApiErrorMessage(error, "Could not retry delivery."));
    }
  };

  const columns: DataTableColumn<NotificationDelivery>[] = [
    {
      key: "created_at",
      header: "Created",
      render: (row) => (
        <time dateTime={row.created_at}>{formatDateTime(row.created_at)}</time>
      ),
    },
    {
      key: "recipient",
      header: "Recipient",
      render: (row) => (
        <div>
          <strong>{row.user?.name ?? "External / Applicant"}</strong>
          <div style={{ fontSize: "var(--font-size-sm)", color: "var(--text-secondary)" }}>
            {row.to_email ?? row.user?.email ?? "In-app only"}
          </div>
        </div>
      ),
    },
    {
      key: "template",
      header: "Template",
      render: (row) => (
        <div>
          <div>{row.subject || "—"}</div>
          <div className="notification-mono">{row.template_key ?? "—"}</div>
        </div>
      ),
    },
    {
      key: "channel",
      header: "Channel",
      render: (row) => (
        <Badge tone="info">{row.channel === "email" ? "Email" : "In-App"}</Badge>
      ),
    },
    {
      key: "status",
      header: "Status",
      render: (row) => <DeliveryStatusBadge status={row.status} />,
    },
    {
      key: "attempts",
      header: "Attempts",
      render: (row) => `${row.attempts} / ${row.max_attempts}`,
    },
    {
      key: "actions",
      header: "",
      align: "right",
      render: (row) => (
        <div className="notification-item-actions" style={{ justifyContent: "flex-end" }}>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setInspected(row)}
            aria-label="Inspect delivery details"
          >
            <Eye size={14} />
            Details
          </Button>
          {canRetry &&
            row.channel === "email" &&
            (row.status === "failed" || row.status === "pending") && (
              <Button
                variant="secondary"
                size="sm"
                disabled={retryMutation.isPending}
                onClick={() => void handleRetry(row)}
              >
                <RotateCcw size={14} />
                Retry
              </Button>
            )}
        </div>
      ),
    },
  ];

  return (
    <div className="notification-page-stack">
      <div className="notification-stats-grid">
        <StatCard
          title="Total Logged"
          value={summary.total}
          icon={<Mail size={20} />}
          iconTone="blue"
        />
        <StatCard
          title="Delivered"
          value={summary.sent}
          icon={<CheckCircle2 size={20} />}
          iconTone="green"
        />
        <StatCard
          title="Failed"
          value={summary.failed}
          icon={<AlertTriangle size={20} />}
          iconTone="red"
        />
        <StatCard
          title="Pending"
          value={summary.pending}
          icon={<Clock size={20} />}
          iconTone="amber"
        />
        <StatCard
          title="Skipped"
          value={summary.skipped}
          icon={<Slash size={20} />}
          iconTone="slate"
        />
      </div>

      <div className="notification-toolbar">
        <div className="notification-toolbar-filters">
          <SearchInput
            icon={Search}
            placeholder="Search email, template key, subject..."
            value={searchInput}
            onChange={(event) => {
              setSearchInput(event.target.value);
              setPage(1);
            }}
            aria-label="Search delivery logs"
          />
          <FilterSelect
            aria-label="Filter by status"
            value={status}
            onChange={(value) => {
              setStatus(value);
              setPage(1);
            }}
          >
            {STATUS_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </FilterSelect>
          <FilterSelect
            aria-label="Filter by channel"
            value={channel}
            onChange={(value) => {
              setChannel(value);
              setPage(1);
            }}
          >
            {CHANNEL_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </FilterSelect>
          <FilterSelect
            aria-label="Filter by category"
            value={category}
            onChange={(value) => {
              setCategory(value);
              setPage(1);
            }}
          >
            {categoryOptions.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </FilterSelect>
          <Input
            type="date"
            aria-label="Date from"
            value={dateFrom}
            onChange={(event) => {
              setDateFrom(event.target.value);
              setPage(1);
            }}
            style={{ width: "auto" }}
          />
          <Input
            type="date"
            aria-label="Date to"
            value={dateTo}
            onChange={(event) => {
              setDateTo(event.target.value);
              setPage(1);
            }}
            style={{ width: "auto" }}
          />
        </div>

        <div className="notification-toolbar-actions">
          <Button
            variant="secondary"
            size="sm"
            onClick={() => void deliveriesQuery.refetch()}
            disabled={deliveriesQuery.isFetching}
          >
            <RefreshCw size={15} />
            Refresh
          </Button>
        </div>
      </div>

      {deliveriesQuery.isError && (
        <Alert tone="error">
          {getApiErrorMessage(deliveriesQuery.error, "Failed to load delivery logs.")}
        </Alert>
      )}

      <DataTable
        columns={columns}
        rows={rows}
        rowKey={(row) => row.id}
        loading={deliveriesQuery.isLoading}
        emptyMessage="No notification deliveries recorded yet."
      />

      {paginator && paginator.last_page > 1 && (
        <PaginationControls
          page={paginator.current_page}
          lastPage={paginator.last_page}
          total={paginator.total}
          from={paginator.from}
          to={paginator.to}
          onPageChange={setPage}
        />
      )}

      <Modal
        open={Boolean(inspected)}
        title="Notification Delivery Details"
        onClose={() => setInspected(null)}
        maxWidth={600}
        footer={
          <>
            {inspected &&
              canRetry &&
              inspected.channel === "email" &&
              (inspected.status === "failed" || inspected.status === "pending") && (
                <Button
                  variant="primary"
                  disabled={retryMutation.isPending}
                  onClick={() => void handleRetry(inspected)}
                >
                  <RotateCcw size={14} />
                  Retry Email Delivery
                </Button>
              )}
            <Button variant="secondary" onClick={() => setInspected(null)}>
              Close
            </Button>
          </>
        }
      >
        {inspected && (
          <div className="notification-page-stack">
            <div style={{ display: "flex", gap: "8px", alignItems: "center", flexWrap: "wrap" }}>
              <DeliveryStatusBadge status={inspected.status} />
              <Badge tone="info">{inspected.channel}</Badge>
              <span className="notification-mono">{inspected.template_key}</span>
            </div>

            <div>
              <strong>Recipient:</strong>{" "}
              {inspected.to_email ?? inspected.user?.email ?? inspected.user?.name ?? "—"}
            </div>
            <div>
              <strong>Subject:</strong> {inspected.subject ?? "—"}
            </div>
            <div>
              <strong>Provider:</strong> {inspected.provider ?? "—"} ·{" "}
              <strong>Attempts:</strong> {inspected.attempts} / {inspected.max_attempts}
            </div>
            <div>
              <strong>Last Attempt:</strong> {formatDateTime(inspected.last_attempted_at)} ·{" "}
              <strong>Sent At:</strong> {formatDateTime(inspected.sent_at)}
            </div>
            {inspected.dedupe_key && (
              <div>
                <strong>Dedupe Key:</strong>{" "}
                <span className="notification-mono">{inspected.dedupe_key}</span>
              </div>
            )}
            {inspected.body && (
              <div>
                <strong>Rendered Message:</strong>
                <p
                  style={{
                    margin: "6px 0 0",
                    padding: "10px 12px",
                    background: "var(--surface-secondary)",
                    borderRadius: "var(--radius-sm)",
                    whiteSpace: "pre-line",
                  }}
                >
                  {inspected.body}
                </p>
              </div>
            )}
            {inspected.error_message && (
              <div className="notification-error-box">
                <strong>Delivery Error / Skip Reason:</strong> {inspected.error_message}
              </div>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
}
