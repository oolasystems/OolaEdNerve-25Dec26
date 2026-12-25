import { useState } from "react";
import { Eye, Pencil, UserX, Plus } from "lucide-react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  visitingFacultyService,
  type VisitingFaculty,
} from "@/shared/services/visiting-faculty-service";
import {
  Button,
  Card,
} from "@/shared/ui";
import { VisitingFacultyCategoriesPage } from "./VisitingFacultyCategoriesPage";
import { VisitingFacultyAppointmentsPage } from "./VisitingFacultyAppointmentsPage";
import { VisitingFacultyClaimsPage } from "./VisitingFacultyClaimsPage";
import { VisitingFacultyQualificationsPage } from "./VisitingFacultyQualificationsPage";
import { VisitingFacultyDocumentsPage } from "./VisitingFacultyDocumentsPage";
import { VisitingFacultyWorkloadPage } from "./VisitingFacultyWorkloadPage";
import { VisitingFacultyAttendancePage } from "./VisitingFacultyAttendancePage";
import { VisitingFacultyRateSettingsPage } from "./VisitingFacultyRateSettingsPage";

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
  const [tab, setTab] = useState<"profile" | "categories" | "appointments" | "claims" | "qualifications" | "documents" | "workload" | "attendance" | "rates">("profile");
  const [editing, setEditing] = useState<VisitingFaculty | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [invite, setInvite] = useState(false);
  const [viewing, setViewing] = useState<VisitingFaculty | null>(null);

  const query = useQuery({
    queryKey: ["visiting-faculty"],
    queryFn: visitingFacultyService.listProfiles,
  });

  const save = useMutation({
    mutationFn: () =>
      editing
        ? visitingFacultyService.updateProfile(editing.id, form)
        : visitingFacultyService.createProfile(form),
    onSuccess: async (result: VisitingFaculty & { email_verification_pending?: boolean }) => {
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
      toast.error("Unable to save profile. Check email uniqueness and permissions."),
  });

  const deactivate = useMutation({
    mutationFn: visitingFacultyService.deactivateProfile,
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
      toast.error("Invitation could not be sent."),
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
      <div className="visiting-faculty-header">
        <div>
          <h1>Visiting Faculty Management</h1>
          <p>Manage visiting faculty profiles, categories, appointments, qualifications, documents, workload, attendance, claims, and remuneration.</p>
        </div>
        <div className="visiting-faculty-actions">
          <Button variant="outline" onClick={() => setTab("profile")} disabled={tab === "profile"}>
            <UserX size={16} /> Profiles
          </Button>
          <Button variant="outline" onClick={() => setTab("categories")} disabled={tab === "categories"}>
            <span style={{ fontWeight: 600 }}>Categories</span>
          </Button>
          <Button variant="outline" onClick={() => setTab("appointments")} disabled={tab === "appointments"}>
            <CalendarIcon size={16} /> Appointments
          </Button>
          <Button variant="outline" onClick={() => setTab("claims")} disabled={tab === "claims"}>
            <RupeeSign size={16} /> Claims
          </Button>
          <Button variant="outline" onClick={() => setTab("qualifications")} disabled={tab === "qualifications"}>
            <span style={{ fontWeight: 600 }}>Qualifications</span>
          </Button>
          <Button variant="outline" onClick={() => setTab("documents")} disabled={tab === "documents"}>
            <span style={{ fontWeight: 600 }}>Documents</span>
          </Button>
          <Button variant="outline" onClick={() => setTab("workload")} disabled={tab === "workload"}>
            <span style={{ fontWeight: 600 }}>Workload</span>
          </Button>
          <Button variant="outline" onClick={() => setTab("attendance")} disabled={tab === "attendance"}>
            <span style={{ fontWeight: 600 }}>Attendance</span>
          </Button>
          <Button variant="outline" onClick={() => setTab("rates")} disabled={tab === "rates"}>
            <span style={{ fontWeight: 600 }}>Rate Settings</span>
          </Button>
        </div>
      </div>

      {tab === "profile" && (
        <section className="visiting-faculty-section">
          <div className="visiting-faculty-section-header">
            <Button className="vf-button" onClick={() => {
              setEditing(null);
              setInvite(false);
              setForm(emptyForm);
            }}>
              <Plus size={16} /> Add profile
            </Button>
          </div>

          <Card className="vf-card">
            <h2>{editing ? "Edit Visiting Faculty" : "Add Visiting Faculty"}</h2>
            <div className="vf-form-grid">
              {fields.map((key) => (
                <label key={key}>
                  {key.replaceAll("_", " ").replace(/^./, (c) => c.toUpperCase())}
                  {key === "expertise" ? (
                    <textarea rows={2} value={form[key]} onChange={(e) => setForm({ ...form, [key]: e.target.value })} />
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
              >
                {save.isPending ? "Saving…" : editing ? "Update profile" : "Save profile"}
              </Button>
              <Button
                className="vf-button vf-button-muted"
                disabled={!form.name.trim() || !form.email.trim()}
                onClick={() => {
                  setInvite(true);
                  invitation.mutate();
                }}
              >
                {invitation.isPending ? "Sending invitation…" : "Save & send portal invitation"}
              </Button>
              {editing ? (
                <Button
                  className="vf-button vf-button-muted"
                  onClick={() => {
                    setEditing(null);
                    setForm(emptyForm);
                  }}
                >
                  Cancel edit
                </Button>
              ) : null}
            </div>
            {invite && <p className="vf-note">Invitation requested.</p>}
          </Card>

          <Card className="vf-card mt-4">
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
                    {(query.data ?? []).map((person) => (
                      <tr key={person.id}>
                        <td>{person.name}</td>
                        <td>{person.email}</td>
                        <td>
                          {[person.designation, person.organisation].filter(Boolean).join(" · ") || "—"}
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
                    {!(query.data ?? []).length && (
                      <tr>
                        <td colSpan={6}>No Visiting Faculty records found.</td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            )}
          </Card>
        </section>
      )}

      {tab === "categories" && <VisitingFacultyCategoriesPage />}
      {tab === "appointments" && <VisitingFacultyAppointmentsPage />}
      {tab === "claims" && <VisitingFacultyClaimsPage />}
      {tab === "qualifications" && <VisitingFacultyQualificationsPage />}
      {tab === "documents" && <VisitingFacultyDocumentsPage />}
      {tab === "workload" && <VisitingFacultyWorkloadPage />}
      {tab === "attendance" && <VisitingFacultyAttendancePage />}
      {tab === "rates" && <VisitingFacultyRateSettingsPage />}

      {viewing && (
        <div className="vf-modal-backdrop" role="presentation" onClick={() => setViewing(null)}>
          <section className="vf-modal" role="dialog" aria-modal="true" aria-label="Visiting Faculty profile" onClick={(e) => e.stopPropagation()}>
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

/* Lucide icons used inline */
function CalendarIcon({ size = 16, ...props }: React.SVGProps<SVGSVGElement> & { size?: number }) { return <svg width={size} height={size} {...props} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>; }
function RupeeSign({ size = 16, ...props }: React.SVGProps<SVGSVGElement> & { size?: number }) { return <svg width={size} height={size} {...props} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M5 8c4-2 8-2 12 0"/><path d="M11 15H8"/><path d="M21 12a8 8 0 0 0-8-8 8 8 0 0 0-8 8M16 21v-4"/><path d="M4 21v-4"/></svg>; }
