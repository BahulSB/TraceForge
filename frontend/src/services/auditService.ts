import { apiRequest } from "./api";
import type { AuditLedgerEntry, RoleLens } from "../types";

export async function fetchAuditLedger(role: RoleLens): Promise<AuditLedgerEntry[]> {
  const data = await apiRequest<AuditLedgerEntry[] | { entries: AuditLedgerEntry[] }>(`/api/audit-ledger?role=${encodeURIComponent(role)}`);
  return Array.isArray(data) ? data : data.entries ?? [];
}
