import { apiRequest } from "./api";
import type { QuarantineSubmission } from "../types";

export async function fetchQuarantine(): Promise<QuarantineSubmission[]> {
  const rows = await apiRequest<Array<{
    id: number; sourceSystem: string; documentId: string; batchId: string;
    record: { impurityPct?: number }; status: "PENDING" | "APPROVED" | "REJECTED"; submittedAt: string;
  }>>("/api/quarantine?role=OWNER");
  return rows.map((r) => ({
    id: String(r.id),
    supplier_name: r.sourceSystem,
    lot_id: r.batchId,
    impurity_pct: r.record?.impurityPct,
    status: r.status,
    submitted_at: r.submittedAt,
  }));
}

export async function submitQuarantineRecord(
  payload: Omit<QuarantineSubmission, "id" | "status" | "submitted_at">
): Promise<QuarantineSubmission> {
  const res = await apiRequest<{ id: number; status: "PENDING" }>("/api/quarantine/submit", {
    method: "POST",
    body: JSON.stringify({
      sourceSystem: "ERP_RAW",
      documentId: payload.supplier_name || "SUP-DOC-01",
      batchId: payload.lot_id || "BATCH-0009",
      record: { impurityPct: payload.impurity_pct ?? 0.45 },
    }),
  });
  return {
    id: String(res.id),
    supplier_name: payload.supplier_name,
    lot_id: payload.lot_id,
    impurity_pct: payload.impurity_pct,
    status: res.status,
    submitted_at: new Date().toISOString(),
  };
}

export async function approveQuarantineRecord(id: string): Promise<{ approved: boolean; id: string }> {
  await apiRequest(`/api/quarantine/${encodeURIComponent(id)}/approve?role=OWNER`, { method: "POST" });
  return { approved: true, id };
}
