import { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Bell,
  Check,
  CheckCheck,
  ExternalLink,
  RefreshCw,
  Search,
} from "lucide-react";
import { toast } from "sonner";

import {
  useMarkAllNotificationsRead,
  useMarkNotificationRead,
  useNotificationsList,
} from "../hooks";
import { FilterSelect, PaginationControls } from "../../../shared/crud";
import {
  Alert,
  Badge,
  Button,
  EmptyState,
  LoadingState,
  SearchInput,
} from "../../../shared/ui";
import { useDebouncedValue } from "../../../shared/lib/hooks/useDebouncedValue";
import { getApiErrorMessage } from "../../../shared/lib/api-error";
import type { AppNotification } from "../../../shared/types/notification";
import "../notifications.css";

const STATUS_OPTIONS = [
  { value: "all", label: "All notifications" },
  { value: "unread", label: "Unread only" },
  { value: "read", label: "Read only" },
];

function formatDateTime(value: string): string {
  return new Date(value).toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function isSafeInternalRoute(url: unknown): url is string {
  return typeof url === "string" && url.startsWith("/") && !url.startsWith("//");
}

export default function NotificationCenterPage() {
  const navigate = useNavigate();
  const [status, setStatus] = useState<"all" | "unread" | "read">("all");
  const [category, setCategory] = useState("all");
  const [searchInput, setSearchInput] = useState("");
  const search = useDebouncedValue(searchInput.trim(), 350);
  const [page, setPage] = useState(1);

  const listQuery = useNotificationsList({
    page,
    per_page: 15,
    status,
    ...(category !== "all" ? { category } : {}),
    ...(search ? { q: search } : {}),
  });

  const markReadMutation = useMarkNotificationRead();
  const markAllMutation = useMarkAllNotificationsRead();

  const paginator = listQuery.data?.notifications;
  const items = paginator?.data ?? [];
  const unreadCount = listQuery.data?.unread_count ?? 0;
  const categories = listQuery.data?.categories ?? [];

  const categoryOptions = [
    { value: "all", label: "All categories" },
    ...categories.map((cat) => ({ value: cat.key, label: cat.label })),
  ];

  const handleMarkRead = async (item: AppNotification) => {
    try {
      await markReadMutation.mutateAsync(item.id);
    } catch (error) {
      toast.error(getApiErrorMessage(error, "Could not mark notification as read."));
    }
  };

  const handleMarkAllRead = async () => {
    try {
      const res = await markAllMutation.mutateAsync();
      toast.success(res.message || "All notifications marked as read.");
    } catch (error) {
      toast.error(getApiErrorMessage(error, "Could not mark all notifications as read."));
    }
  };

  const handleOpenTarget = (item: AppNotification) => {
    if (!item.read_at) {
      markReadMutation.mutate(item.id);
    }
    if (isSafeInternalRoute(item.data?.action_url)) {
      navigate(item.data.action_url);
    }
  };

  return (
    <div className="notification-page-stack">
      <div className="notification-toolbar">
        <div className="notification-toolbar-filters">
          <SearchInput
            icon={Search}
            placeholder="Search notifications..."
            value={searchInput}
            onChange={(event) => {
              setSearchInput(event.target.value);
              setPage(1);
            }}
            aria-label="Search notifications"
          />

          <FilterSelect
            aria-label="Filter by status"
            value={status}
            onChange={(value) => {
              setStatus(value as "all" | "unread" | "read");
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
        </div>

        <div className="notification-toolbar-actions">
          <Button
            variant="secondary"
            size="sm"
            onClick={() => void listQuery.refetch()}
            disabled={listQuery.isFetching}
          >
            <RefreshCw size={15} />
            Refresh
          </Button>
          <Button
            variant="primary"
            size="sm"
            disabled={unreadCount === 0 || markAllMutation.isPending}
            onClick={() => void handleMarkAllRead()}
          >
            <CheckCheck size={15} />
            Mark all as read ({unreadCount})
          </Button>
        </div>
      </div>

      {listQuery.isError && (
        <Alert tone="error">
          {getApiErrorMessage(listQuery.error, "Failed to load notifications.")}
        </Alert>
      )}

      {listQuery.isLoading ? (
        <LoadingState message="Loading notifications..." />
      ) : items.length === 0 ? (
        <EmptyState
          icon={<Bell size={28} />}
          title="No notifications found"
          description="When workflows trigger updates for your account, they will appear here."
        />
      ) : (
        <div className="notification-feed">
          {items.map((item) => {
            const categoryLabel =
              categories.find((c) => c.key === item.data?.category)?.label ??
              item.data?.category ??
              "General";

            return (
              <article
                key={item.id}
                className={`notification-item-card ${item.read_at ? "" : "unread"}`}
              >
                <div className="notification-item-head">
                  <div className="notification-item-title-row">
                    <h3>{item.data?.title || item.type}</h3>
                    {!item.read_at ? (
                      <Badge tone="info" dot>
                        Unread
                      </Badge>
                    ) : (
                      <Badge tone="neutral">Read</Badge>
                    )}
                    <Badge tone="neutral">{categoryLabel}</Badge>
                  </div>

                  <time dateTime={item.created_at}>
                    {formatDateTime(item.created_at)}
                  </time>
                </div>

                {item.data?.body && (
                  <p className="notification-item-body">{item.data.body}</p>
                )}

                <div className="notification-item-footer">
                  <span className="notification-mono">{item.type}</span>
                  <div className="notification-item-actions">
                    {isSafeInternalRoute(item.data?.action_url) && (
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => handleOpenTarget(item)}
                      >
                        <ExternalLink size={14} />
                        {item.data?.action_label || "Open"}
                      </Button>
                    )}
                    {!item.read_at && (
                      <Button
                        variant="ghost"
                        size="sm"
                        disabled={markReadMutation.isPending}
                        onClick={() => void handleMarkRead(item)}
                      >
                        <Check size={14} />
                        Mark read
                      </Button>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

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
    </div>
  );
}
