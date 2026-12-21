import { useState, type FormEvent } from "react";
import { Pencil, Plus, Search, Trash2 } from "lucide-react";
import { toast } from "sonner";

import {
  useCreateNotificationTemplate,
  useDeleteNotificationTemplate,
  useNotificationTemplates,
  useUpdateNotificationTemplate,
} from "../hooks";
import { DataTable, FilterSelect } from "../../../shared/crud";
import type { DataTableColumn } from "../../../shared/crud";
import {
  Alert,
  Badge,
  Button,
  FormField,
  Input,
  Modal,
  SearchInput,
  Select,
  StatusBadge,
  Switch,
  Textarea,
} from "../../../shared/ui";
import { useDebouncedValue } from "../../../shared/lib/hooks/useDebouncedValue";
import { getApiErrorMessage } from "../../../shared/lib/api-error";
import type { NotificationChannel, NotificationTemplate } from "../../../shared/types/notification";
import "../notifications.css";

interface TemplateFormState {
  key: string;
  category: string;
  name: string;
  channel: NotificationChannel;
  subject: string;
  title: string;
  body: string;
  is_active: boolean;
}

const EMPTY_FORM: TemplateFormState = {
  key: "",
  category: "administration",
  name: "",
  channel: "both",
  subject: "",
  title: "",
  body: "",
  is_active: true,
};

const CHANNEL_OPTIONS = [
  { value: "all", label: "All channels" },
  { value: "both", label: "In-App & Email" },
  { value: "in_app", label: "In-App only" },
  { value: "email", label: "Email only" },
];

export default function NotificationTemplatesPage() {
  const [searchInput, setSearchInput] = useState("");
  const search = useDebouncedValue(searchInput.trim(), 350);
  const [category, setCategory] = useState("all");
  const [channel, setChannel] = useState("all");

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<NotificationTemplate | null>(null);
  const [form, setForm] = useState<TemplateFormState>(EMPTY_FORM);
  const [formError, setFormError] = useState("");

  const templatesQuery = useNotificationTemplates({
    ...(category !== "all" ? { category } : {}),
    ...(channel !== "all" ? { channel } : {}),
    ...(search ? { q: search } : {}),
  });

  const createMutation = useCreateNotificationTemplate();
  const updateMutation = useUpdateNotificationTemplate();
  const deleteMutation = useDeleteNotificationTemplate();

  const templates = templatesQuery.data?.templates ?? [];
  const categories = templatesQuery.data?.categories ?? [];

  const categoryFilterOptions = [
    { value: "all", label: "All categories" },
    ...categories.map((cat) => ({ value: cat.key, label: cat.label })),
  ];

  const openCreateModal = () => {
    setEditing(null);
    setForm({
      ...EMPTY_FORM,
      category: categories[0]?.key ?? "administration",
    });
    setFormError("");
    setModalOpen(true);
  };

  const openEditModal = (tpl: NotificationTemplate) => {
    setEditing(tpl);
    setForm({
      key: tpl.key,
      category: tpl.category,
      name: tpl.name,
      channel: tpl.channel,
      subject: tpl.subject ?? "",
      title: tpl.title ?? "",
      body: tpl.body ?? "",
      is_active: tpl.is_active,
    });
    setFormError("");
    setModalOpen(true);
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setFormError("");

    try {
      if (editing) {
        await updateMutation.mutateAsync({
          id: editing.id,
          payload: {
            category: form.category,
            name: form.name,
            channel: form.channel,
            subject: form.subject || null,
            title: form.title,
            body: form.body,
            is_active: form.is_active,
          },
        });
        toast.success("Notification template updated.");
      } else {
        await createMutation.mutateAsync({
          key: form.key.trim(),
          category: form.category,
          name: form.name,
          channel: form.channel,
          subject: form.subject || null,
          title: form.title,
          body: form.body,
          is_active: form.is_active,
        });
        toast.success("Notification template created.");
      }
      setModalOpen(false);
    } catch (error) {
      setFormError(getApiErrorMessage(error, "Could not save notification template."));
    }
  };

  const handleDelete = async (tpl: NotificationTemplate) => {
    if (!window.confirm(`Remove template "${tpl.name}"?`)) return;
    try {
      await deleteMutation.mutateAsync(tpl.id);
      toast.success("Notification template removed.");
    } catch (error) {
      toast.error(getApiErrorMessage(error, "Could not delete notification template."));
    }
  };

  const handleQuickToggle = async (tpl: NotificationTemplate) => {
    try {
      await updateMutation.mutateAsync({
        id: tpl.id,
        payload: { is_active: !tpl.is_active },
      });
      toast.success(
        !tpl.is_active ? "Template enabled." : "Template disabled."
      );
    } catch (error) {
      toast.error(getApiErrorMessage(error, "Could not update template status."));
    }
  };

  const columns: DataTableColumn<NotificationTemplate>[] = [
    {
      key: "name",
      header: "Template",
      render: (tpl) => (
        <div>
          <strong>{tpl.name}</strong>
          <div className="notification-mono">{tpl.key}</div>
        </div>
      ),
    },
    {
      key: "category",
      header: "Category",
      render: (tpl) => (
        <Badge tone="neutral">
          {categories.find((c) => c.key === tpl.category)?.label ?? tpl.category}
        </Badge>
      ),
    },
    {
      key: "channel",
      header: "Channel",
      render: (tpl) => (
        <Badge tone="info">
          {tpl.channel === "both"
            ? "In-App & Email"
            : tpl.channel === "in_app"
              ? "In-App"
              : "Email"}
        </Badge>
      ),
    },
    {
      key: "status",
      header: "Status",
      render: (tpl) => (
        <StatusBadge status={tpl.is_active ? "active" : "inactive"} />
      ),
    },
    {
      key: "actions",
      header: "",
      align: "right",
      render: (tpl) => (
        <div className="notification-item-actions" style={{ justifyContent: "flex-end" }}>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => void handleQuickToggle(tpl)}
            disabled={updateMutation.isPending}
          >
            {tpl.is_active ? "Disable" : "Enable"}
          </Button>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => openEditModal(tpl)}
          >
            <Pencil size={14} />
            Edit
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => void handleDelete(tpl)}
            disabled={deleteMutation.isPending}
            aria-label={`Delete ${tpl.name}`}
          >
            <Trash2 size={14} />
          </Button>
        </div>
      ),
    },
  ];

  const isSaving = createMutation.isPending || updateMutation.isPending;

  return (
    <div className="notification-page-stack">
      <div className="notification-toolbar">
        <div className="notification-toolbar-filters">
          <SearchInput
            icon={Search}
            placeholder="Search key, name, subject..."
            value={searchInput}
            onChange={(event) => setSearchInput(event.target.value)}
            aria-label="Search notification templates"
          />
          <FilterSelect
            aria-label="Filter templates by category"
            value={category}
            onChange={(value) => setCategory(value)}
          >
            {categoryFilterOptions.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </FilterSelect>
          <FilterSelect
            aria-label="Filter templates by channel"
            value={channel}
            onChange={(value) => setChannel(value)}
          >
            {CHANNEL_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </FilterSelect>
        </div>

        <div className="notification-toolbar-actions">
          <Button variant="primary" size="sm" onClick={openCreateModal}>
            <Plus size={15} />
            New Template
          </Button>
        </div>
      </div>

      {templatesQuery.isError && (
        <Alert tone="error">
          {getApiErrorMessage(templatesQuery.error, "Failed to load notification templates.")}
        </Alert>
      )}

      <DataTable
        columns={columns}
        rows={templates}
        rowKey={(row) => row.id}
        loading={templatesQuery.isLoading}
        emptyMessage="No notification templates matched the selected filters."
      />

      <Modal
        open={modalOpen}
        title={editing ? `Edit Template: ${editing.name}` : "Create Notification Template"}
        description="Institution branding (name, code, contact email, and website) is automatically included in email headers and footers."
        onClose={() => setModalOpen(false)}
        maxWidth={680}
        footer={
          <>
            <Button
              variant="secondary"
              onClick={() => setModalOpen(false)}
              disabled={isSaving}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              form="notification-template-form"
              variant="primary"
              disabled={isSaving}
            >
              {isSaving ? "Saving..." : "Save Template"}
            </Button>
          </>
        }
      >
        <form
          id="notification-template-form"
          className="notification-template-form"
          onSubmit={(event) => void handleSubmit(event)}
        >
          {formError && <Alert tone="error">{formError}</Alert>}

          <div className="notification-template-grid">
            <FormField
              label="Template Key"
              htmlFor="tpl-key"
              required
              hint="Lowercase letters, numbers, dots, underscores, or hyphens."
            >
              <Input
                value={form.key}
                disabled={Boolean(editing)}
                onChange={(event) => setForm({ ...form, key: event.target.value })}
                placeholder="e.g. admissions.offer_issued"
                required
              />
            </FormField>

            <FormField label="Template Name" htmlFor="tpl-name" required>
              <Input
                value={form.name}
                onChange={(event) => setForm({ ...form, name: event.target.value })}
                placeholder="Display name"
                required
              />
            </FormField>

            <FormField label="Category" htmlFor="tpl-category" required>
              <Select
                value={form.category}
                onChange={(event) => setForm({ ...form, category: event.target.value })}
              >
                {categories.map((cat) => (
                  <option key={cat.key} value={cat.key}>
                    {cat.label}
                  </option>
                ))}
              </Select>
            </FormField>

            <FormField label="Delivery Channel" htmlFor="tpl-channel" required>
              <Select
                value={form.channel}
                onChange={(event) =>
                  setForm({
                    ...form,
                    channel: event.target.value as NotificationChannel,
                  })
                }
              >
                <option value="both">In-App & Email</option>
                <option value="in_app">In-App only</option>
                <option value="email">Email only</option>
              </Select>
            </FormField>
          </div>

          <FormField label="Email Subject" htmlFor="tpl-subject">
            <Input
              value={form.subject}
              onChange={(event) => setForm({ ...form, subject: event.target.value })}
              placeholder="{{institution_name}}: ..."
            />
          </FormField>

          <FormField label="In-App / Heading Title" htmlFor="tpl-title" required>
            <Input
              value={form.title}
              onChange={(event) => setForm({ ...form, title: event.target.value })}
              required
            />
          </FormField>

          <FormField label="Message Body" htmlFor="tpl-body" required>
            <Textarea
              rows={4}
              value={form.body}
              onChange={(event) => setForm({ ...form, body: event.target.value })}
              required
            />
          </FormField>

          {editing?.variables && editing.variables.length > 0 && (
            <div>
              <small style={{ color: "var(--text-secondary)" }}>
                Available placeholders (click to append to body):
              </small>
              <div className="notification-variables-hint">
                {editing.variables.map((variable) => (
                  <button
                    key={variable}
                    type="button"
                    className="notification-variable-chip"
                    onClick={() =>
                      setForm((curr) => ({
                        ...curr,
                        body: `${curr.body}${curr.body.endsWith(" ") || curr.body === "" ? "" : " "}{{${variable}}}`,
                      }))
                    }
                  >
                    {`{{${variable}}}`}
                  </button>
                ))}
              </div>
            </div>
          )}

          <Switch
            label="Template active"
            description="Disabled templates skip dispatch and record skipped deliveries."
            checked={form.is_active}
            onChange={(event) =>
              setForm({ ...form, is_active: event.target.checked })
            }
          />
        </form>
      </Modal>
    </div>
  );
}
