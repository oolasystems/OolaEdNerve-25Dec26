import { useState } from "react";
import { Eye, Pencil, UserX } from "lucide-react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  visitingFacultyService,
  type VisitingFaculty,
} from "../../../shared/services/visiting-faculty-service";
import { Button, Textarea } from "../../../shared/ui";
const emptyForm = {
  name: "",
  email: "",
  phone: "",
  designation: "",
  organisation: "",
  department: "",
  qualification: "",
  expertise: "",
  city: "",
  state: "",
  country: "India",
};

export default function VisitingFacultyPage() {
  const qc = useQueryClient();
  const query = useQuery({
    queryKey: ["visiting-faculty"],
    queryFn: visitingFacultyService.list,
  });
  const [form, setForm] = useState(emptyForm);
  const [editing, setEditing] = useState<VisitingFaculty | null>(null);
  const [viewing, setViewing] = useState<VisitingFaculty | null>(null);
  const [invite, setInvite] = useState(false);
  const save = useMutation({
    mutationFn: () =>
      editing
        ? visitingFacultyService.update(editing.id, form)
        : visitingFacultyService.create(form),
    onSuccess: async (result: { email_verification_pending?: boolean }) => {
      toast.success(
        result.email_verification_pending
          ? "Profile saved; verification email sent."
          : "Visiting Faculty profile saved.",
      );
      setEditing(null);
      setForm(emptyForm);
      await qc.invalidateQueries({ queryKey: ["visiting-faculty"] });
    },
    onError: () =>
      toast.error(
        "Unable to save profile. Check email uniqueness and permissions.",
      ),
  });
  const deactivate = useMutation({
    mutationFn: visitingFacultyService.deactivate,
    onSuccess: async () => {
      toast.success("Profile deactivated; history retained.");
      await qc.invalidateQueries({ queryKey: ["visiting-faculty"] });
    },
    onError: () => toast.error("Unable to deactivate this profile."),
  });
  const invitation = useMutation({
    mutationFn: () =>
      visitingFacultyService.invite({
        name: form.name,
        email: form.email,
        role_code: "visiting_faculty",
        phone: form.phone,
        designation: form.designation,
        organisation: form.organisation,
      }),
    onSuccess: async () => {
      toast.success("Portal invitation sent.");
      setInvite(false);
      setForm(emptyForm);
      await qc.invalidateQueries({ queryKey: ["visiting-faculty"] });
    },
    onError: () =>
      toast.error(
        "Invitation could not be sent. Check email configuration and permissions.",
      ),
  });
  const beginEdit = (person: VisitingFaculty) => {
    setEditing(person);
    setForm({
      name: person.name ?? "",
      email: person.email ?? "",
      phone: person.phone ?? "",
      designation: person.designation ?? "",
      organisation: person.organisation ?? "",
      department: person.department ?? "",
      qualification: person.qualification ?? "",
      expertise: person.expertise ?? "",
      city: person.city ?? "",
      state: person.state ?? "",
      country: person.country ?? "India",
    });
    setInvite(false);
  };
  const fields = [
    "name",
    "email",
    "phone",
    "designation",
    "organisation",
    "department",
    "qualification",
    "expertise",
    "city",
    "state",
    "country",
  ] as const;
  return (
    <main className="visiting-faculty-page">
      <div className="vf-page-actions">
        <Button
          className="vf-button"
          onClick={() => {
            setEditing(null);
            setInvite(false);
            setForm(emptyForm);
          }}
         variant="outline">
          Add profile
        </Button>
      </div>
      <section className="vf-panel">
        <h2>{editing ? "Edit Visiting Faculty" : "Add Visiting Faculty"}</h2>
        <div className="vf-form-grid">
          {fields.map((key) => (
            <label key={key}>
              {key.replaceAll("_", " ").replace(/^./, (c) => c.toUpperCase())}
              {key === "expertise" ? (
                <Textarea
                  rows={2}
                  value={form[key]}
                  onChange={(e) => setForm({ ...form, [key]: e.target.value })}
                />
              ) : (
                <input
                  type={key === "email" ? "email" : "text"}
                  value={form[key]}
                  onChange={(e) => setForm({ ...form, [key]: e.target.value })}
                />
              )}
            </label>
          ))}
        </div>
        <div className="vf-actions">
          <Button
            className="vf-button"
            disabled={save.isPending || !form.name.trim() || !form.email.trim()}
            onClick={() => save.mutate()}
           variant="outline">
            {save.isPending
              ? "Saving…"
              : editing
                ? "Update profile"
                : "Save profile"}
          </Button>
          <Button
            className="vf-button vf-button-muted"
            disabled={!form.name.trim() || !form.email.trim()}
            onClick={() => {
              setInvite(true);
              invitation.mutate();
            }}
           variant="outline">
            {invitation.isPending
              ? "Sending invitation…"
              : "Save & send portal invitation"}
          </Button>
          {editing && (
            <Button
              className="vf-button vf-button-muted"
              onClick={() => {
                setEditing(null);
                setForm(emptyForm);
              }}
             variant="outline">
              Cancel edit
            </Button>
          )}
        </div>
        {invite && <p className="vf-note">Invitation requested.</p>}
      </section>
      <section className="vf-panel">
        <h2>Visiting Faculty Directory</h2>
        {query.isLoading ? (
          <p>Loading directory…</p>
        ) : query.isError ? (
          <p>Unable to load directory. Check your access permissions.</p>
        ) : (
          <div className="vf-table-wrap">
            <table className="vf-table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Email</th>
                  <th>Designation / Organisation</th>
                  <th>Portal</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {(query.data?.visiting_faculty ?? []).map((person) => (
                  <tr key={person.id}>
                    <td>{person.name}</td>
                    <td>{person.email}</td>
                    <td>
                      {[person.designation, person.organisation]
                        .filter(Boolean)
                        .join(" · ") || "—"}
                    </td>
                    <td>
                      {person.user
                        ? person.user.email_verified_at
                          ? "Activated · verified"
                          : "Activated · verification pending"
                        : "Not activated"}
                    </td>
                    <td>{person.is_active ? "Active" : "Inactive"}</td>
                    <td>
                      <div className="vf-row-actions">
                        <Button
                          aria-label={`View ${person.name}`}
                          title="View"
                          onClick={() => setViewing(person)}
                        >
                          <Eye size={16} />
                        </Button>
                        <Button
                          aria-label={`Edit ${person.name}`}
                          title="Edit"
                          onClick={() => beginEdit(person)}
                        >
                          <Pencil size={16} />
                        </Button>
                        <Button
                          aria-label={`Deactivate ${person.name}`}
                          title="Deactivate"
                          disabled={!person.is_active || deactivate.isPending}
                          onClick={() => deactivate.mutate(person.id)}
                        >
                          <UserX size={16} />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
                {!query.data?.visiting_faculty?.length && (
                  <tr>
                    <td colSpan={6}>No Visiting Faculty records found.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </section>
      {viewing && (
        <div
          className="vf-modal-backdrop"
          role="presentation"
          onClick={() => setViewing(null)}
        >
          <section
            className="vf-modal"
            role="dialog"
            aria-modal="true"
            aria-label="Visiting Faculty profile"
            onClick={(e) => e.stopPropagation()}
          >
            <header>
              <h2>Visiting Faculty Profile</h2>
              <Button onClick={() => setViewing(null)}>Close</Button>
            </header>
            <dl>
              {fields.map((key) => (
                <div key={key}>
                  <dt>{key.replaceAll("_", " ")}</dt>
                  <dd>{viewing[key] || "—"}</dd>
                </div>
              ))}
            </dl>
          </section>
        </div>
      )}
    </main>
  );
}
