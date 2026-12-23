
import React, { useState } from "react";
import {
  Alert,
  Image,
  StyleSheet,
  View,
} from "react-native";

import InstitutionAdminPage from "@/modules/institution/components/institution-admin-page";
import { useAppColors } from "@/hooks/use-app-colors";
import { AppText } from "@/components/ui/app-text";
import { IconSymbol } from "@/components/ui/icon-symbol";
import { AppButton } from "@/components/ui/app-button";
import { AppInput } from "@/components/ui/app-input";
import {
  useMfaStatus,
  useEnrolMfa,
  useConfirmMfa,
  useRegenerateRecoveryCodes,
  useDisableMfa,
  useMfaTokens,
  useRevokeAuthToken,
  useRevokeAllAuthTokens,
} from "@/modules/institution/hooks/use-institution";

export default function InstitutionAccessSecurityScreen() {
  const colors = useAppColors();
  const statusQuery = useMfaStatus();
  const tokensQuery = useMfaTokens();
  const enrol = useEnrolMfa();
  const confirmMfa = useConfirmMfa();
  const regenerateCodes = useRegenerateRecoveryCodes();
  const disableMfa = useDisableMfa();
  const revokeToken = useRevokeAuthToken();
  const revokeAllTokens = useRevokeAllAuthTokens();

  const [code, setCode] = useState("");
  const [secret, setSecret] = useState<string | null>(null);
  const [qrCode, setQrCode] = useState<string | null>(null);
  const [formError, setFormError] = useState("");
  const [message, setMessage] = useState("");
  const [recoveryCodes, setRecoveryCodes] = useState<string[] | null>(null);

  const enrolled = statusQuery.data?.enrolled ?? false;
  const tokens = tokensQuery.data ?? [];

  const refresh = () => {
    statusQuery.refetch();
    tokensQuery.refetch();
  };

  const handleEnrol = () => {
    setFormError("");
    enrol.mutate(undefined, {
      onSuccess: (data) => {
        setSecret(data.secret);
        setQrCode(data.qr_code ?? null);
        setCode("");
      },
      onError: () => setFormError("Unable to start MFA enrolment."),
    });
  };

  const handleConfirm = () => {
    setFormError("");
    if (!secret) return;
    if (!code.trim()) {
      setFormError("Enter the 6-digit authenticator code.");
      return;
    }
    // `secret` is used as the enrolment token handle; the server returns a
    // dedicated token from /auth/mfa/enrol which we keep alongside the secret.
    const token = enrol.data?.token ?? "";
    confirmMfa.mutate(
      { token, code: code.trim() },
      {
        onSuccess: (data) => {
          setSecret(null);
          setQrCode(null);
          setCode("");
          setFormError("");
          setMessage("MFA enabled. Store these recovery codes safely.");
          // Expose the freshly generated recovery codes for one-time viewing.
          if (data.recovery_codes?.length) {
            setRecoveryCodes(data.recovery_codes);
          }
          refresh();
        },
        onError: () => setFormError("Invalid code. Please try again."),
      },
    );
  };

  const handleRegenerate = () => {
    Alert.alert("Regenerate Recovery Codes", "This will invalidate the current recovery codes. Continue?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Regenerate",
        style: "destructive",
        onPress: () => {
          regenerateCodes.mutate(undefined, {
            onSuccess: (data) => {
              setRecoveryCodes(data.recovery_codes ?? null);
              setMessage("Recovery codes regenerated.");
              refresh();
            },
            onError: () => setFormError("Unable to regenerate recovery codes."),
          });
        },
      },
    ]);
  };

  const handleDisable = () => {
    Alert.alert("Disable MFA", "This removes two-factor protection from your account. Continue?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Disable",
        style: "destructive",
        onPress: () => {
          disableMfa.mutate(undefined, {
            onSuccess: () => {
              setMessage("MFA disabled.");
              refresh();
            },
            onError: () => setFormError("Unable to disable MFA."),
          });
        },
      },
    ]);
  };

  const handleRevokeToken = (id: number) => {
    revokeToken.mutate(id, {
      onSuccess: () => {
        setMessage("Session revoked.");
        refresh();
      },
      onError: () => setFormError("Unable to revoke session."),
    });
  };

  const handleRevokeAll = () => {
    Alert.alert("Revoke All Sessions", "This signs out all sessions except the current one. Continue?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Revoke All",
        style: "destructive",
        onPress: () => {
          revokeAllTokens.mutate(undefined, {
            onSuccess: () => {
              setMessage("All other sessions revoked.");
              refresh();
            },
            onError: () => setFormError("Unable to revoke sessions."),
          });
        },
      },
    ]);
  };

  return (
    <InstitutionAdminPage
      title="Security & MFA"
      subtitle="Authenticator setup, recovery codes, and active sessions"
      icon="shield-check"
    >
      {formError ? (
        <View style={[styles.banner, { backgroundColor: colors.surface, borderColor: colors.danger }]}>
          <AppText variant="body" style={{ color: colors.danger }}>
            {formError}
          </AppText>
        </View>
      ) : null}

      {message ? (
        <View style={[styles.banner, { backgroundColor: colors.surface, borderColor: colors.success }]}>
          <AppText variant="body" style={{ color: colors.success }}>
            {message}
          </AppText>
        </View>
      ) : null}

      <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <View style={styles.cardHeader}>
          <AppText variant="label" style={[styles.sectionTitle, { color: colors.text }]}>
            Two-Factor Authentication
          </AppText>
          <AppText variant="muted" style={{ color: enrolled ? colors.success : colors.warning }}>
            {statusQuery.isLoading ? "Checking..." : enrolled ? "Enabled" : "Disabled"}
          </AppText>
        </View>

        {!enrolled ? (
          <View>
            <AppText variant="body" style={[styles.text, { color: colors.textSecondary }]}>
              Add an authenticator app to protect your account with a time-based one-time
              password. You will need your recovery codes once this is set up.
            </AppText>
            <AppButton
              title="Enable MFA"
              variant="primary"
              icon="shield-plus"
              loading={enrol.isPending}
              onPress={handleEnrol}
              style={styles.blockButton}
            />
          </View>
        ) : (
          <View>
            <AppText variant="body" style={[styles.text, { color: colors.textSecondary }]}>
              Your account is protected by a time-based one-time password authenticator.
            </AppText>

            {recoveryCodes ? (
              <View style={[styles.recoveryBox, { backgroundColor: colors.backgroundElement, borderColor: colors.border }]}>
                <AppText variant="label" style={[styles.recoveryTitle, { color: colors.text }]}>
                  Recovery Codes
                </AppText>
                {recoveryCodes.map((c, i) => (
                  <AppText
                    key={`${c}-${i}`}
                    variant="bodyBold"
                    style={[styles.recoveryCode, { color: colors.text }]}
                  >
                    {c}
                  </AppText>
                ))}
                <AppText variant="tiny" style={[styles.text, { color: colors.textMuted }]}>
                  Store these codes somewhere safe. Each can be used once.
                </AppText>
              </View>
            ) : statusQuery.data?.recovery_codes?.length ? (
              <AppText variant="small" style={[styles.text, { color: colors.textMuted }]}>
                Recovery codes are available. Use Regenerate to view new ones.
              </AppText>
            ) : null}

            <View style={styles.actionRow}>
              <AppButton
                title="Regenerate Codes"
                variant="small"
                icon="refresh-cw"
                onPress={handleRegenerate}
                loading={regenerateCodes.isPending}
              />
              <AppButton
                title="Disable MFA"
                variant="small"
                icon="shield-off"
                onPress={handleDisable}
                loading={disableMfa.isPending}
              />
            </View>
          </View>
        )}
      </View>

      {/* Enrolment confirmation */}
      {secret ? (
        <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <AppText variant="label" style={[styles.sectionTitle, { color: colors.text }]}>
            Confirm Your Authenticator
          </AppText>
          <AppText variant="body" style={[styles.text, { color: colors.textSecondary }]}>
            Open your authenticator app and scan the QR code, or enter the key below.
          </AppText>
          {qrCode ? (
            <View style={styles.qrContainer}>
              <Image
                source={{ uri: qrCode }}
                style={styles.qrImage}
                accessible
                accessibilityLabel="MFA QR code"
              />
            </View>
          ) : null}
          <View style={[styles.secretBox, { backgroundColor: colors.backgroundElement, borderColor: colors.border }]}>
            <AppText variant="tiny" style={[styles.text, { color: colors.textMuted }]}>
              Manual key (if you cannot scan a QR code)
            </AppText>
            <AppText variant="bodyBold" style={[styles.secretText, { color: colors.text, fontFamily: "monospace" }]}>
              {secret}
            </AppText>
          </View>
          <AppInput
            value={code}
            onChangeText={(v) => setCode(v)}
            placeholder="6-digit code"
            keyboardType="number-pad"
            maxLength={6}
            style={[styles.input, { color: colors.text, backgroundColor: colors.backgroundElement }]}
          />
          <View style={styles.formActions}>
            <AppButton
              title="Cancel"
              variant="primary"
              onPress={() => {
                setSecret(null);
                setQrCode(null);
                setCode("");
              }}
              style={styles.cancelButton}
            />
            <AppButton
              title="Verify & Enable"
              variant="primary"
              loading={confirmMfa.isPending}
              onPress={handleConfirm}
              style={styles.saveButton}
            />
          </View>
        </View>
      ) : null}

      <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <View style={styles.cardHeader}>
          <AppText variant="label" style={[styles.sectionTitle, { color: colors.text }]}>
            Active Sessions
          </AppText>
          <AppText variant="muted" style={{ color: colors.textMuted }}>
            {tokens.length} session{tokens.length === 1 ? "" : "s"}
          </AppText>
        </View>

        {tokensQuery.isLoading ? (
          <AppText variant="muted" style={{ color: colors.textSecondary }}>
            Loading sessions...
          </AppText>
        ) : tokens.length === 0 ? (
          <View style={styles.emptyState}>
            <IconSymbol name="monitor" size={32} color={colors.textMuted} />
            <AppText variant="body" style={[styles.emptyText, { color: colors.textSecondary }]}>
              No active sessions found.
            </AppText>
          </View>
        ) : (
          <View style={styles.list}>
            {tokens.map((token) => (
              <View
                key={token.id}
                style={[styles.sessionItem, { borderColor: colors.border }]}
              >
                <View style={styles.sessionContent}>
                  <AppText variant="bodyBold" style={[styles.sessionName, { color: colors.text }]}>
                    {token.name ?? "Session"}
                  </AppText>
                  <AppText variant="muted" style={[styles.sessionMeta, { color: colors.textMuted }]}>
                    Created {new Date(token.created_at).toLocaleDateString()}
                    {token.last_used_at ? ` · Last used ${new Date(token.last_used_at).toLocaleDateString()}` : ""}
                  </AppText>
                </View>
                <AppButton
                  title="Revoke"
                  variant="small"
                  icon="trash-2"
                  onPress={() => handleRevokeToken(token.id)}
                  loading={revokeToken.isPending && revokeToken.variables === token.id}
                />
              </View>
            ))}
          </View>
        )}

        {tokens.length > 0 ? (
          <AppButton
            title="Revoke All Sessions"
            variant="small"
            icon="log-out"
            onPress={handleRevokeAll}
            loading={revokeAllTokens.isPending}
            style={styles.blockButton}
          />
        ) : null}
      </View>
    </InstitutionAdminPage>
  );
}

const styles = StyleSheet.create({
  banner: {
    borderWidth: 1,
    borderRadius: 12,
    padding: 12,
    marginBottom: 12,
  },
  card: {
    borderWidth: 1,
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
  },
  cardHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: "800",
  },
  text: {
    fontSize: 14,
    lineHeight: 20,
    marginBottom: 12,
  },
  actionRow: {
    flexDirection: "row",
    gap: 10,
    marginTop: 12,
  },
  blockButton: {
    marginTop: 12,
  },
  recoveryBox: {
    borderWidth: 1,
    borderRadius: 10,
    padding: 14,
    marginTop: 8,
  },
  recoveryTitle: {
    fontSize: 13,
    fontWeight: "700",
    marginBottom: 8,
  },
  recoveryCode: {
    fontSize: 13,
    fontWeight: "700",
    marginBottom: 4,
  },
  secretBox: {
    borderWidth: 1,
    borderRadius: 10,
    padding: 14,
    marginVertical: 12,
  },
  qrContainer: {
    alignItems: "center",
    marginVertical: 8,
  },
  qrImage: {
    width: 220,
    height: 220,
    backgroundColor: "#ffffff",
    borderRadius: 10,
  },
  secretText: {
    fontSize: 14,
    marginTop: 4,
  },
  input: {
    marginTop: 12,
    fontSize: 16,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 12,
    letterSpacing: 4,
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
  list: {
    gap: 8,
  },
  sessionItem: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    padding: 12,
    borderBottomWidth: 1,
    borderRadius: 8,
  },
  sessionContent: {
    flex: 1,
  },
  sessionName: {
    fontSize: 14,
    fontWeight: "700",
    marginBottom: 2,
  },
  sessionMeta: {
    fontSize: 11,
  },
  emptyState: {
    alignItems: "center",
    paddingVertical: 24,
  },
  emptyText: {
    marginTop: 12,
  },
});
