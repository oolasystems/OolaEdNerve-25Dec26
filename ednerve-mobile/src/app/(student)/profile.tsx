import React, { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { View } from "react-native";

import StudentPage from "@/modules/students/components/student-page";
import { AppButton } from "@/components/ui/app-button";
import { AppInput } from "@/components/ui/app-input";
import { AppText } from "@/components/ui/app-text";
import {
  Card,
  DetailRow,
  InfoBanner,
  Section,
  StatusBadge,
  StudentError,
  StudentLoading,
  formatDate,
} from "@/modules/students/components/student-ui";
import { getApiErrorMessage } from "@/lib/api-error";
import { queryKeys } from "@/lib/query";
import { useAppColors } from "@/hooks/use-app-colors";
import { studentApi, type StudentProfile, type UpdateProfileInput } from "@/modules/students/services/student-service";

type FormState = {
  phone: string;
  guardian_name: string;
  guardian_relation: string;
  guardian_phone: string;
  address_line: string;
  city: string;
  state: string;
  pin_code: string;
};

function toForm(profile: StudentProfile): FormState {
  return {
    phone: profile.user.phone ?? "",
    guardian_name: profile.guardian_name ?? "",
    guardian_relation: profile.guardian_relation ?? "",
    guardian_phone: profile.guardian_phone ?? "",
    address_line: profile.address_line ?? "",
    city: profile.city ?? "",
    state: profile.state ?? "",
    pin_code: profile.pin_code ?? "",
  };
}

function ProfileForm({ profile }: { profile: StudentProfile }) {
  const colors = useAppColors();
  const queryClient = useQueryClient();
  const [form, setForm] = useState<FormState>(() => toForm(profile));
  const [formError, setFormError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  const mutation = useMutation({
    mutationFn: studentApi.updateProfile,
    onSuccess: (response) => {
      setSuccessMessage(response.message);
      setFormError("");
      void queryClient.invalidateQueries({ queryKey: queryKeys.student.profile });
    },
  });

  const update = (key: keyof FormState) => (value: string) =>
    setForm((current) => ({ ...current, [key]: value }));

  const save = () => {
    const payload: UpdateProfileInput = {
      phone: form.phone.trim() || null,
      guardian_name: form.guardian_name.trim() || null,
      guardian_relation: form.guardian_relation.trim() || null,
      guardian_phone: form.guardian_phone.trim() || null,
      address_line: form.address_line.trim() || null,
      city: form.city.trim() || null,
      state: form.state.trim() || null,
      pin_code: form.pin_code.trim() || null,
    };
    if (!Object.values(payload).some((value) => value !== null)) {
      setFormError("Update at least one field before saving.");
      return;
    }
    setFormError("");
    setSuccessMessage("");
    mutation.mutate(payload);
  };

  return (
    <Card>
      <InfoBanner title="What you can update">
        Your mobile number, guardian details and address. Name, email, programme and enrolment details are managed by the institution.
      </InfoBanner>

      <View style={{ gap: 10, marginTop: 12 }}>
        <View style={{ flexDirection: "row", gap: 10 }}>
          <View style={{ flex: 1 }}>
            <AppText style={{ color: colors.text, fontSize: 12, fontWeight: "700", marginBottom: 6 }}>
              Phone
            </AppText>
            <AppInput value={form.phone} onChangeText={update("phone")} placeholder="Mobile number" />
          </View>
          <View style={{ flex: 1 }}>
            <AppText style={{ color: colors.text, fontSize: 12, fontWeight: "700", marginBottom: 6 }}>
              Guardian relation
            </AppText>
            <AppInput
              value={form.guardian_relation}
              onChangeText={update("guardian_relation")}
              placeholder="Parent / Guardian"
            />
          </View>
        </View>

        <View style={{ flexDirection: "row", gap: 10 }}>
          <View style={{ flex: 1 }}>
            <AppText style={{ color: colors.text, fontSize: 12, fontWeight: "700", marginBottom: 6 }}>
              Guardian name
            </AppText>
            <AppInput
              value={form.guardian_name}
              onChangeText={update("guardian_name")}
              placeholder="Guardian full name"
            />
          </View>
          <View style={{ flex: 1 }}>
            <AppText style={{ color: colors.text, fontSize: 12, fontWeight: "700", marginBottom: 6 }}>
              Guardian phone
            </AppText>
            <AppInput value={form.guardian_phone} onChangeText={update("guardian_phone")} placeholder="Guardian mobile" />
          </View>
        </View>

        <AppText style={{ color: colors.text, fontSize: 12, fontWeight: "700", marginBottom: 6 }}>
          Address line
        </AppText>
        <AppInput
          value={form.address_line}
          onChangeText={update("address_line")}
          placeholder="Street, area or building"
          multiline
          numberOfLines={2}
          style={{ minHeight: 60, textAlignVertical: "top", marginBottom: 10 }}
        />

        <View style={{ flexDirection: "row", gap: 10 }}>
          <View style={{ flex: 1 }}>
            <AppText style={{ color: colors.text, fontSize: 12, fontWeight: "700", marginBottom: 6 }}>
              City
            </AppText>
            <AppInput value={form.city} onChangeText={update("city")} placeholder="City" />
          </View>
          <View style={{ flex: 1 }}>
            <AppText style={{ color: colors.text, fontSize: 12, fontWeight: "700", marginBottom: 6 }}>
              State
            </AppText>
            <AppInput value={form.state} onChangeText={update("state")} placeholder="State" />
          </View>
        </View>

        <AppText style={{ color: colors.text, fontSize: 12, fontWeight: "700", marginBottom: 6 }}>
          PIN code
        </AppText>
        <AppInput value={form.pin_code} onChangeText={update("pin_code")} placeholder="PIN code" />

        {successMessage ? (
          <InfoBanner title="Profile updated" tone="success">
            {successMessage}
          </InfoBanner>
        ) : null}
        {formError ? <AppText style={{ color: colors.danger, fontSize: 12, marginTop: 8 }}>{formError}</AppText> : null}
        {mutation.isError ? (
          <AppText style={{ color: colors.danger, fontSize: 12, marginTop: 8 }}>
            {getApiErrorMessage(mutation.error, "Unable to save your profile.")}
          </AppText>
        ) : null}
        <AppButton
          title={mutation.isPending ? "Saving..." : "Save changes"}
          loading={mutation.isPending}
          onPress={save}
          style={{ marginTop: 12 }}
        />
      </View>
    </Card>
  );
}

export default function ProfileScreen() {
  const { data, isLoading, isError, error, refetch, isRefetching } = useQuery({
    queryKey: queryKeys.student.profile,
    queryFn: studentApi.getProfile,
  });

  const content = (() => {
    if (isLoading) return <StudentLoading label="Loading your profile..." />;
    if (isError || !data) {
      return (
        <StudentError
          message={getApiErrorMessage(error, "Unable to load your profile.")}
          onRetry={refetch}
        />
      );
    }

    return (
      <>
        <Section title="Identity">
          <Card>
            <DetailRow label="Name" value={data.user.name} />
            <DetailRow label="Email" value={data.user.email} />
            <DetailRow label="Registration number" value={data.registration_number || "—"} />
            <DetailRow label="Application number" value={data.application_number || "—"} />
            <DetailRow label="Programme" value={data.programme?.name ?? "—"} />
            <DetailRow label="Academic session" value={data.academic_session?.name ?? "—"} />
            <DetailRow label="Section" value={data.academic_section?.name ?? "—"} />
            <DetailRow label="Enrolment" value={<StatusBadge status={data.enrollment_status} />} />
            <DetailRow label="Admitted on" value={formatDate(data.admitted_on)} />
            {data.left_on ? <DetailRow label="Left on" value={formatDate(data.left_on)} /> : null}
          </Card>
        </Section>

        <Section title="Personal details">
          <Card>
            <DetailRow label="Father" value={data.father_name || "—"} />
            <DetailRow label="Mother" value={data.mother_name || "—"} />
            <DetailRow label="Date of birth" value={formatDate(data.dob)} />
            <DetailRow label="Gender" value={data.gender || "—"} />
            <DetailRow label="Nationality" value={data.nationality || "—"} />
            <DetailRow label="Category" value={data.category || "—"} />
            {data.remarks ? <DetailRow label="Remarks" value={data.remarks} /> : null}
          </Card>
        </Section>

        <Section title="Contact and guardian">
          <Card>
            <DetailRow label="Phone" value={data.user.phone || "—"} />
            <DetailRow label="Guardian" value={data.guardian_name || "—"} />
            <DetailRow label="Guardian relation" value={data.guardian_relation || "—"} />
            <DetailRow label="Guardian phone" value={data.guardian_phone || "—"} />
          </Card>
        </Section>

        <Section title="Address">
          <Card>
            <DetailRow label="Address" value={data.address_line || "—"} />
            <DetailRow label="City" value={data.city || "—"} />
            <DetailRow label="State" value={data.state || "—"} />
            <DetailRow label="PIN code" value={data.pin_code || "—"} />
          </Card>
        </Section>

        <Section title="Edit profile">
          <ProfileForm key={data.id} profile={data} />
        </Section>
      </>
    );
  })();

  return (
    <StudentPage
      title="My Profile"
      subtitle="Personal, guardian and address details"
      icon="user-round"
      refreshing={isRefetching}
      onRefresh={refetch}
    >
      {content}
    </StudentPage>
  );
}