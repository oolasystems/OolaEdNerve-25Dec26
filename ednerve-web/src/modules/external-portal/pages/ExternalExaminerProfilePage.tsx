import { useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  externalPersonPortalService,
  type ExternalExaminerProfileInput,
} from "../../../shared/services/external-person-portal-service";

const fields: {
  key: keyof ExternalExaminerProfileInput;
  label: string;
  required?: boolean;
  type?: string;
}[] = [
  { key: "name", label: "Full name", required: true },
  { key: "phone", label: "Mobile number", type: "tel" },
  { key: "designation", label: "Designation" },
  { key: "qualification", label: "Highest qualification" },
  { key: "organisation", label: "Parent institution / organisation" },
  { key: "department", label: "Department" },
  { key: "expertise", label: "Subject expertise" },
  { key: "city", label: "City" },
  { key: "state", label: "State" },
  { key: "country", label: "Country" },
];

export default function ExternalExaminerProfilePage() {
  const profileQuery = useQuery({
    queryKey: ["external-portal-profile"],
    queryFn: externalPersonPortalService.profile,
  });

  if (profileQuery.isLoading) return <p className="external-portal-message">Loading your profile…</p>;
  if (profileQuery.isError || !profileQuery.data?.profile) {
    return <p role="alert" className="external-portal-message">Unable to load your examiner profile. Please contact your institution&apos;s Examination Department.</p>;
  }

  return (
    <ExternalExaminerProfileForm
      key={profileQuery.data.profile.id}
      profile={profileQuery.data.profile}
    />
  );
}

function ExternalExaminerProfileForm({
  profile,
}: {
  profile: NonNullable<Awaited<ReturnType<typeof externalPersonPortalService.profile>>["profile"]>;
}) {
  const client = useQueryClient();
  const [form, setForm] = useState<ExternalExaminerProfileInput>(() => ({
    name: profile.name ?? "",
    phone: profile.phone ?? "",
    designation: profile.designation ?? "",
    organisation: profile.organisation ?? "",
    department: profile.department ?? "",
    expertise: profile.expertise ?? "",
    qualification: profile.qualification ?? "",
    city: profile.city ?? "",
    state: profile.state ?? "",
    country: profile.country ?? "India",
  }));

  const save = useMutation({
    mutationFn: () => externalPersonPortalService.updateProfile(form),
    onSuccess: async (result) => {
      toast.success(result.message);
      await client.invalidateQueries({ queryKey: ["external-portal-profile"] });
    },
    onError: () => toast.error("Unable to save your profile. Please check the fields and try again."),
  });

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    save.mutate();
  };

  return (
    <div className="external-portal external-portal-page">
      <header className="external-portal-page-heading">
        <h1>My Profile</h1>
        <p>Maintain your professional information for institutional verification and examination appointments.</p>
      </header>
      <section className="external-portal-panel">
        <div className="external-portal-panel-heading">
          <div>
            <h2>Profile verification</h2>
            <p>Your institution verifies your professional details before confirming your examiner record.</p>
          </div>
          <span className={`external-portal-status ${profile.verified_at ? "is-verified" : "is-pending"}`}>
            {profile.verified_at ? "Verified" : "Verification pending"}
          </span>
        </div>
        {profile.verification_note && <p className="external-portal-note">Institution note: {profile.verification_note}</p>}
      </section>
      <form onSubmit={submit} className="external-portal-panel">
        <div className="external-portal-panel-heading">
          <div>
            <h2>Professional details</h2>
            <p>Your email address is linked to your invitation and cannot be changed here.</p>
          </div>
        </div>
        <div className="external-portal-field-grid">
          <label className="external-portal-field external-portal-field-wide">
            Email address
            <input className="form-control" value={profile.email} readOnly />
          </label>
          {fields.map((field) => (
            <label key={field.key} className="external-portal-field">
              {field.label}{field.required ? " *" : ""}
              <input
                className="form-control"
                type={field.type ?? "text"}
                required={field.required}
                value={form[field.key] ?? ""}
                onChange={(event) => setForm((current) => ({ ...current, [field.key]: event.target.value }))}
              />
            </label>
          ))}
        </div>
        <div className="external-portal-form-actions">
          <button type="submit" className="btn btn-primary" disabled={save.isPending}>
            {save.isPending ? "Saving…" : "Save profile"}
          </button>
        </div>
      </form>
    </div>
  );
}
