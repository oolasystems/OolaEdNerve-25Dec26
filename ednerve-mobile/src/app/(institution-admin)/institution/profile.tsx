
import React, { useState } from "react";
import { StyleSheet, View } from "react-native";

import InstitutionAdminPage from "@/modules/institution/components/institution-admin-page";
import { useAppColors } from "@/hooks/use-app-colors";
import { AppText } from "@/components/ui/app-text";
import { useInstitutionProfile, useUpdateInstitutionProfile } from "@/modules/institution/hooks/use-institution";
import { IconSymbol } from "@/components/ui/icon-symbol";
import { AppButton } from "@/components/ui/app-button";
import { AppInput } from "@/components/ui/app-input";

export default function InstitutionProfileScreen() {
  const colors = useAppColors();
  const { data: profile, isLoading, error } = useInstitutionProfile();
  const updateProfile = useUpdateInstitutionProfile();
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState({
    name: profile?.name ?? "",
    email: profile?.email ?? "",
    phone: profile?.phone ?? "",
    website: profile?.website ?? "",
    address: profile?.address_line ?? "",
    city: profile?.city ?? "",
    state: profile?.state ?? "",
    country: profile?.country ?? "",
  });

  const handleFieldChange = (key: string, value: string) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const handleSave = async () => {
    try {
      await updateProfile.mutateAsync({
        name: form.name.trim() || undefined,
        email: form.email.trim() || null,
        phone: form.phone.trim() || null,
        website: form.website.trim() || null,
        address_line: form.address.trim() || null,
        city: form.city.trim() || null,
        state: form.state.trim() || null,
        country: form.country.trim() || null,
      });
      setEditing(false);
    } catch {
      // Error handled by mutation; Toast/error UI can be added later
    }
  };

  if (isLoading) {
    return (
      <InstitutionAdminPage
        title="Institution Profile"
        subtitle="Manage institutional contact details and settings"
        icon="building-2"
      >
        <View style={[styles.loading, { backgroundColor: colors.background }]}>
          <AppText variant="muted" style={{ color: colors.textSecondary }}>
            Loading institution profile...
          </AppText>
        </View>
      </InstitutionAdminPage>
    );
  }

  if (error) {
    return (
      <InstitutionAdminPage
        title="Institution Profile"
        subtitle="Manage institutional contact details and settings"
        icon="building-2"
      >
        <View style={[styles.empty, { backgroundColor: colors.background }]}>
          <AppText variant="error" style={{ color: colors.danger }}>
            Unable to load institution profile.
          </AppText>
        </View>
      </InstitutionAdminPage>
    );
  }

  if (editing) {
    return (
      <InstitutionAdminPage
        title="Edit Institution Profile"
        subtitle="Update institutional contact details and settings"
        icon="building-2"
      >
        <View style={[styles.editForm, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <View style={styles.formRow}>
            <AppText variant="label" style={[styles.labelText, { color: colors.textMuted }]}>
              Institution name
            </AppText>
            <AppInput
              value={form.name}
              onChangeText={(v) => handleFieldChange("name", v)}
              placeholder="Institution name"
              style={[
                styles.input,
                { color: colors.text, backgroundColor: colors.backgroundElement },
              ]}
            />
          </View>
          <View style={[styles.formRow, { borderBottomWidth: 1, borderBottomColor: colors.border }]}>
            <AppText variant="label" style={[styles.labelText, { color: colors.textMuted }]}>
              Official email
            </AppText>
            <AppInput
              value={form.email}
              onChangeText={(v) => handleFieldChange("email", v)}
              placeholder="info@institution.edu.in"
              style={[
                styles.input,
                { color: colors.text, backgroundColor: colors.backgroundElement },
              ]}
            />
          </View>
          <View style={[styles.formRow, { borderBottomColor: colors.border }]}>
            <AppText variant="label" style={[styles.labelText, { color: colors.textMuted }]}>
              Contact phone
            </AppText>
            <AppInput
              value={form.phone}
              onChangeText={(v) => handleFieldChange("phone", v)}
              placeholder="+91 90672 82222"
              style={[
                styles.input,
                { color: colors.text, backgroundColor: colors.backgroundElement },
              ]}
            />
          </View>
          <View style={[styles.formRow, { borderBottomColor: colors.border }]}>
            <AppText variant="label" style={[styles.labelText, { color: colors.textMuted }]}>
              Official website
            </AppText>
            <AppInput
              value={form.website}
              onChangeText={(v) => handleFieldChange("website", v)}
              placeholder="https://institution.ac.in/"
              style={[
                styles.input,
                { color: colors.text, backgroundColor: colors.backgroundElement },
              ]}
            />
          </View>
          <View style={[styles.formRow, { borderBottomColor: colors.border }]}>
            <AppText variant="label" style={[styles.labelText, { color: colors.textMuted }]}>
              Institutional address
            </AppText>
            <AppInput
              value={form.address}
              onChangeText={(v) => handleFieldChange("address", v)}
              placeholder="Street address, city, state, pincode"
              style={[
                styles.input,
                { minHeight: 80, textAlignVertical: "top", color: colors.text, backgroundColor: colors.backgroundElement },
              ]}
              multiline
              numberOfLines={3}
            />
          </View>
          <View style={styles.formActions}>
            <AppButton
              title="Cancel"
              variant="primary"
              onPress={() => setEditing(false)}
              style={styles.cancelButton}
            />
            <AppButton
              title="Save changes"
              variant="primary"
              loading={updateProfile.isPending}
              onPress={handleSave}
              style={styles.saveButton}
            />
          </View>
        </View>
      </InstitutionAdminPage>
    );
  }

  return (
    <InstitutionAdminPage
      title="Institution Profile"
      subtitle="Manage institutional contact details and settings"
      icon="building-2"
    >
      <View style={[styles.identityCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <AppText variant="label" style={[styles.sectionTitle, { color: colors.text }]}>
          INSTITUTION
        </AppText>
        <View style={styles.identityRow}>
          <View style={styles.identityLabel}>
            <IconSymbol name="building-2" size={16} color={colors.primary} />
            <AppText variant="bodyBold" style={[styles.identityValue, { color: colors.text }]}>
              {profile?.name ?? "—"}
            </AppText>
          </View>
          <View style={styles.identityMeta}>
            <AppText variant="muted" style={[styles.identityMetaValue, { color: colors.textMuted }]}>
              {profile?.code ?? "—"}
            </AppText>
          </View>
        </View>
        <View style={styles.identityRow}>
          <View style={styles.identityLabel}>
            <IconSymbol name="hash" size={16} color={colors.textMuted} />
            <AppText variant="bodyBold" style={[styles.identityValue, { color: colors.text }]}>
              {profile?.code ?? "—"}
            </AppText>
          </View>
          <View style={styles.identityMeta}>
            <AppText variant="muted" style={[styles.identityMetaValue, { color: colors.textMuted }]}>
              {profile?.slug ?? "—"}
            </AppText>
          </View>
        </View>
        <View style={styles.identityRow}>
          <View style={styles.identityLabel}>
            <IconSymbol name="building" size={16} color={colors.textMuted} />
            <AppText variant="bodyBold" style={[styles.identityValue, { color: colors.text }]}>
              {profile?.institution_type ?? "Not specified"}
            </AppText>
          </View>
          <View style={styles.identityMeta}>
            <AppText
              variant="bodyBold"
              style={[styles.identityMetaValue, { color: colors.primary }]}
            >
              {profile?.status ?? "Active"}
            </AppText>
          </View>
        </View>
      </View>

      <View style={[styles.detailsCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <AppText variant="label" style={[styles.sectionTitle, { color: colors.text }]}>
          Institution details
        </AppText>
        <AppText variant="muted" style={[styles.detailsSubtitle, { color: colors.textSecondary }]}>
          Official identity and registration information
        </AppText>
        <View style={styles.fieldRow}>
          <View style={styles.fieldLabel}>
            <IconSymbol name="building-2" size={16} color={colors.textMuted} />
            <AppText variant="label" style={[styles.labelText, { color: colors.textMuted }]}>
              Institution name
            </AppText>
          </View>
          <AppText variant="body" style={[styles.fieldValue, { color: colors.text }]}>
            {profile?.name ?? "—"}
          </AppText>
        </View>
        <View style={[styles.fieldRow, { borderBottomColor: colors.border }]}>
          <View style={styles.fieldLabel}>
            <IconSymbol name="hash" size={16} color={colors.textMuted} />
            <AppText variant="label" style={[styles.labelText, { color: colors.textMuted }]}>
              Institution code
            </AppText>
          </View>
          <AppText variant="body" style={[styles.fieldValue, { color: colors.text }]}>
            {profile?.code ?? "—"}
          </AppText>
        </View>
        <View style={[styles.fieldRow, { borderBottomColor: colors.border }]}>
          <View style={styles.fieldLabel}>
            <IconSymbol name="building" size={16} color={colors.textMuted} />
            <AppText variant="label" style={[styles.labelText, { color: colors.textMuted }]}>
              Institution type
            </AppText>
          </View>
          <AppText variant="body" style={[styles.fieldValue, { color: colors.text }]}>
            {profile?.institution_type ?? "Not specified"}
          </AppText>
        </View>
        <View style={[styles.fieldRow, { borderBottomColor: colors.border }]}>
          <View style={styles.fieldLabel}>
            <IconSymbol name="circle" size={16} color={colors.textMuted} />
            <AppText variant="label" style={[styles.labelText, { color: colors.textMuted }]}>
              Account status
            </AppText>
          </View>
          <AppText variant="bodyBold" style={[styles.fieldValue, { color: colors.primary }]}>
            {profile?.status ?? "Active"}
          </AppText>
        </View>
      </View>

      <View style={[styles.contactCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <AppText variant="label" style={[styles.sectionTitle, { color: colors.text }]}>
          Contact information
        </AppText>
        <AppText variant="muted" style={[styles.detailsSubtitle, { color: colors.textSecondary }]}>
          Official communication channels and institutional website
        </AppText>
        <View style={styles.fieldRow}>
          <View style={styles.fieldLabel}>
            <IconSymbol name="mail" size={16} color={colors.textMuted} />
            <AppText variant="label" style={[styles.labelText, { color: colors.textMuted }]}>
              Official email
            </AppText>
          </View>
          <AppText variant="body" style={[styles.fieldValue, { color: colors.text }]}>
            {profile?.email ?? "Not specified"}
          </AppText>
        </View>
        <View style={[styles.fieldRow, { borderBottomColor: colors.border }]}>
          <View style={styles.fieldLabel}>
            <IconSymbol name="phone" size={16} color={colors.textMuted} />
            <AppText variant="label" style={[styles.labelText, { color: colors.textMuted }]}>
              Contact phone
            </AppText>
          </View>
          <AppText variant="body" style={[styles.fieldValue, { color: colors.text }]}>
            {profile?.phone ?? "Not specified"}
          </AppText>
        </View>
        <View style={[styles.fieldRow, { borderBottomColor: colors.border }]}>
          <View style={styles.fieldLabel}>
            <IconSymbol name="globe" size={16} color={colors.textMuted} />
            <AppText variant="label" style={[styles.labelText, { color: colors.textMuted }]}>
              Official website
            </AppText>
          </View>
          <AppText variant="body" style={[styles.fieldValue, { color: colors.primary }]}>
            {profile?.website ?? "Not specified"}
          </AppText>
        </View>
        <View style={[styles.fieldRow, { borderBottomColor: colors.border }]}>
          <View style={styles.fieldLabel}>
            <IconSymbol name="map-pin" size={16} color={colors.textMuted} />
            <AppText variant="label" style={[styles.labelText, { color: colors.textMuted }]}>
              Institutional address
            </AppText>
          </View>
          <AppText variant="body" style={[styles.fieldValue, { color: colors.text }]}>
            {profile?.address_line ?? "Not specified"}
          </AppText>
        </View>
      </View>

      <View style={[styles.portalCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <AppText variant="label" style={[styles.sectionTitle, { color: colors.text }]}>
          Applicant portal configuration
        </AppText>
        <AppText variant="muted" style={[styles.detailsSubtitle, { color: colors.textSecondary }]}>
          Public portal address configured for this institution
        </AppText>
        <View style={styles.fieldRow}>
          <View style={styles.fieldLabel}>
            <IconSymbol name="globe" size={16} color={colors.textMuted} />
            <AppText variant="label" style={[styles.labelText, { color: colors.textMuted }]}>
              Portal origin
            </AppText>
          </View>
          <AppText variant="body" style={[styles.fieldValue, { color: colors.text }]}>
            {profile?.applicant_portal_origin ?? "Not specified"}
          </AppText>
        </View>
        <View style={styles.fieldRow}>
          <View style={styles.fieldLabel}>
            <IconSymbol name="link-2" size={16} color={colors.textMuted} />
            <AppText variant="label" style={[styles.labelText, { color: colors.textMuted }]}>
              Portal entry path
            </AppText>
          </View>
          <AppText variant="body" style={[styles.fieldValue, { color: colors.primary }]}>
            {profile?.applicant_portal_entry_path ?? "Not specified"}
          </AppText>
        </View>
      </View>

      <AppButton
        title="Edit Profile"
        onPress={() => setEditing(true)}
        style={styles.editButton}
      />
    </InstitutionAdminPage>
  );
}

const styles = StyleSheet.create({
  loading: {
    paddingTop: 60,
    alignItems: "center",
  },
  empty: {
    paddingTop: 60,
    alignItems: "center",
  },
  identityCard: {
    borderWidth: 1,
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: "800",
    marginBottom: 8,
  },
  identityRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 8,
  },
  identityLabel: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  identityValue: {
    fontSize: 14,
    fontWeight: "600",
  },
  identityMeta: {
    alignItems: "flex-end",
  },
  identityMetaValue: {
    fontSize: 14,
    fontWeight: "600",
  },
  detailsCard: {
    borderWidth: 1,
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
  },
  contactCard: {
    borderWidth: 1,
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
  },
  portalCard: {
    borderWidth: 1,
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
  },
  detailsSubtitle: {
    fontSize: 13,
    marginBottom: 12,
  },
  fieldRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 16,
    paddingVertical: 10,
    borderBottomWidth: 1,
  },
  fieldLabel: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    flexShrink: 0,
    maxWidth: "45%",
  },
  labelText: {
    fontSize: 13,
    fontWeight: "600",
    textTransform: "uppercase",
    letterSpacing: 0.3,
  },
  fieldValue: {
    fontSize: 14,
    fontWeight: "500",
    flex: 1,
  },
  editForm: {
    borderWidth: 1,
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
  },
  formRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingVertical: 10,
    borderBottomWidth: 1,
  },
  input: {
    flex: 1,
    fontSize: 14,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  formActions: {
    flexDirection: "row",
    gap: 10,
    marginTop: 12,
  },
  cancelButton: {
    flex: 1,
  },
  saveButton: {
    flex: 1,
  },
  editButton: {
    marginTop: 8,
    alignSelf: "flex-start",
  },
});
