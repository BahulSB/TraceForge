import { apiRequest } from "./api";
import type { AuditLedgerEntry, RoleLens } from "../types";

export async function fetchAuditLedger(role: RoleLens): Promise<AuditLedgerEntry[]> {
  const rows = await apiRequest<Array<{
    id: number; createdAt: string; actorRole: RoleLens; action: string; payload: Record<string, unknown>;
  }>>(`/api/audit-ledger?role=${encodeURIComponent(role)}`);
  return rows.map((r) => ({
    id: String(r.id),
    timestamp: r.createdAt,
    actor_role: r.actorRole,
    action: r.action,
    resource: String(r.payload?.batchId ?? r.payload?.role ?? "SYSTEM"),
    details: JSON.stringify(r.payload),
  }));
}
