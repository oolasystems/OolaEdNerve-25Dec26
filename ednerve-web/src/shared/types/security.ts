export interface MfaStatus {
  enrolled: boolean;
  confirmed: boolean;
  recovery_codes_remaining?: number;
  required?: boolean;
}

export interface TokenInfo {
  id: number;
  name: string;
  abilities: unknown;
  last_used_at: string | null;
  created_at: string;
  expires_at: string | null;
  current: boolean;
}

export interface AuditVerifyResult {
  chain_valid: boolean;
  entries_verified: number;
  broken_at: { id: number; created_at: string } | null;
  checkpoints: Array<{
    for_date: string;
    record_count: number;
    last_entry_hash: string;
    signature_valid: boolean;
  }>;
  checkpoints_count: number;
}

export interface SecurityAlertItem {
  id: number;
  kind: string;
  severity: "info" | "warning" | "high" | "critical";
  message: string;
  context?: Record<string, unknown> | null;
  ip_address: string | null;
  created_at: string;
  acknowledged_at: string | null;
}