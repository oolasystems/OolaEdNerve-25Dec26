import { useState } from "react";
import { Save } from "lucide-react";
import { toast } from "sonner";

import {
  useNotificationPreferences,
  useUpdateNotificationPreferences,
} from "../hooks";
import {
  Alert,
  Button,
  Card,
  LoadingState,
  Switch,
} from "../../../shared/ui";
import { getApiErrorMessage } from "../../../shared/lib/api-error";
import type { NotificationPreferenceItem } from "../../../shared/types/notification";
import "../notifications.css";

export default function NotificationPreferencesPage() {
  const prefsQuery = useNotificationPreferences();
  const updateMutation = useUpdateNotificationPreferences();
  const [draft, setDraft] = useState<NotificationPreferenceItem[]>(
    () => prefsQuery.data?.preferences ?? []
  );
  const [dirty, setDirty] = useState(false);

  const editable = prefsQuery.data?.editable ?? false;

  const toggleChannel = (
    category: string,
    channel: "in_app" | "email",
    checked: boolean
  ) => {
    setDraft((current) =>
      current.map((item) =>
        item.category === category
          ? {
              ...item,
              channels: {
                ...item.channels,
                [channel]: checked,
              },
            }
          : item
      )
    );
    setDirty(true);
  };

  const handleSave = async () => {
    try {
      await updateMutation.mutateAsync(
        draft.map((item) => ({
          category: item.category,
          channels: item.channels,
        }))
      );
      setDirty(false);
      toast.success("Notification preferences saved.");
    } catch (error) {
      toast.error(getApiErrorMessage(error, "Failed to update notification preferences."));
    }
  };

  if (prefsQuery.isLoading) {
    return <LoadingState message="Loading notification preferences..." />;
  }

  if (prefsQuery.isError) {
    return (
      <Alert tone="error">
        {getApiErrorMessage(prefsQuery.error, "Unable to load notification preferences.")}
      </Alert>
    );
  }

  return (
    <div className="notification-page-stack">
      <Card>
        <div className="notification-toolbar">
          <div>
            <h2 style={{ margin: "0 0 4px", fontSize: "var(--font-size-xl)" }}>
              Channel Preferences
            </h2>
            <p style={{ margin: 0, color: "var(--text-secondary)" }}>
              Choose how you want to receive notifications for each ERP module.
            </p>
          </div>
          {editable && (
            <Button
              variant="primary"
              disabled={!dirty || updateMutation.isPending}
              onClick={() => void handleSave()}
            >
              <Save size={15} />
              {updateMutation.isPending ? "Saving..." : "Save Preferences"}
            </Button>
          )}
        </div>
      </Card>

      {!editable && (
        <Alert tone="info">
          Channel preferences are configured per institution account.
        </Alert>
      )}

      <div className="notification-preferences-list">
        {draft.map((item) => (
          <div key={item.category} className="notification-preference-row">
            <div className="notification-preference-copy">
              <h3>{item.label}</h3>
              <p>{item.description}</p>
            </div>

            <div className="notification-preference-toggles">
              <Switch
                label="In-App"
                disabled={!editable}
                checked={item.channels.in_app}
                onChange={(event) =>
                  toggleChannel(item.category, "in_app", event.target.checked)
                }
              />
              <Switch
                label="Email"
                disabled={!editable}
                checked={item.channels.email}
                onChange={(event) =>
                  toggleChannel(item.category, "email", event.target.checked)
                }
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
