import { Bell, CheckCheck } from "lucide-react";
import { useNavigate } from "react-router-dom";
import {
  useMarkAllNotificationsRead,
  useMarkNotificationRead,
  useNotificationsList,
  useUnreadNotificationCount,
} from "../hooks";
import { ROUTE_PATHS } from "../../../app/route-paths";
import type { AuthUser } from "../../../shared/types/auth";
import type { AppNotification } from "../../../shared/types/notification";
import "../notifications.css";

interface NotificationBellProps {
  user: AuthUser;
  isOpen: boolean;
  onToggle: () => void;
  onClose: () => void;
}

function formatRelativeTime(isoDate: string): string {
  const date = new Date(isoDate);
  const diffMs = Date.now() - date.getTime();
  const minutes = Math.floor(diffMs / 60_000);
  if (minutes < 1) return "Just now";
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d ago`;
  return date.toLocaleDateString("en-IN", { day: "2-digit", month: "short" });
}

function isSafeInternalRoute(url: unknown): url is string {
  return typeof url === "string" && url.startsWith("/") && !url.startsWith("//");
}

export default function NotificationBell({
  user,
  isOpen,
  onToggle,
  onClose,
}: NotificationBellProps) {
  const navigate = useNavigate();

  const unreadQuery = useUnreadNotificationCount(Boolean(user));
  const listQuery = useNotificationsList(
    { page: 1, per_page: 8, status: "all" },
    Boolean(user) && isOpen
  );
  const markReadMutation = useMarkNotificationRead();
  const markAllMutation = useMarkAllNotificationsRead();

  const unreadCount = unreadQuery.data ?? 0;
  const items = listQuery.data?.notifications.data ?? [];

  const centerRoute =
    user.account_type === "platform"
      ? ROUTE_PATHS.platform.notifications.center
      : ROUTE_PATHS.institution.notifications.center;

  const preferencesRoute =
    user.account_type === "institution"
      ? ROUTE_PATHS.institution.notifications.preferences
      : null;

  const handleItemClick = (item: AppNotification) => {
    if (!item.read_at) {
      markReadMutation.mutate(item.id);
    }
    onClose();
    if (isSafeInternalRoute(item.data?.action_url)) {
      navigate(item.data.action_url);
    } else {
      navigate(centerRoute);
    }
  };

  const badgeText = unreadCount > 99 ? "99+" : String(unreadCount);

  return (
    <div className="header-menu-container">
      <button
        type="button"
        className="header-icon-button notification-bell-button"
        onClick={onToggle}
        aria-label={
          unreadCount > 0 ? `Notifications (${unreadCount} unread)` : "Notifications"
        }
        aria-expanded={isOpen}
      >
        <Bell size={19} />
        {unreadCount > 0 && (
          <span className="notification-count-badge" aria-hidden="true">
            {badgeText}
          </span>
        )}
      </button>

      {isOpen && (
        <div
          className="header-dropdown notification-dropdown"
          role="region"
          aria-label="Recent notifications"
        >
          <div className="notification-dropdown-header">
            <strong>
              Notifications {unreadCount > 0 ? `(${unreadCount})` : ""}
            </strong>
            {unreadCount > 0 && (
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                disabled={markAllMutation.isPending}
                onClick={() => markAllMutation.mutate()}
              >
                <CheckCheck size={14} />
                Mark all read
              </button>
            )}
          </div>

          <div className="notification-dropdown-list">
            {listQuery.isLoading ? (
              <p className="dropdown-empty" style={{ padding: "16px" }}>
                Loading notifications...
              </p>
            ) : listQuery.isError ? (
              <p className="dropdown-empty" style={{ padding: "16px" }}>
                Unable to load notifications right now.
              </p>
            ) : items.length === 0 ? (
              <p className="dropdown-empty" style={{ padding: "16px" }}>
                No notifications yet.
              </p>
            ) : (
              items.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className={`notification-dropdown-item ${item.read_at ? "" : "unread"}`}
                  onClick={() => handleItemClick(item)}
                >
                  <div className="notification-dropdown-item-head">
                    <span className="notification-dropdown-item-title">
                      {item.data?.title || item.type}
                    </span>
                    {!item.read_at && <span className="badge badge-info">Unread</span>}
                  </div>
                  {item.data?.body && (
                    <span className="notification-dropdown-item-body">
                      {item.data.body}
                    </span>
                  )}
                  <div className="notification-dropdown-item-meta">
                    <span>{item.data?.category ?? "system"}</span>
                    <time dateTime={item.created_at}>
                      {formatRelativeTime(item.created_at)}
                    </time>
                  </div>
                </button>
              ))
            )}
          </div>

          <div className="notification-dropdown-footer">
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => {
                onClose();
                navigate(centerRoute);
              }}
            >
              Notification Centre
            </button>
            {preferencesRoute && (
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => {
                  onClose();
                  navigate(preferencesRoute);
                }}
              >
                Preferences
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
