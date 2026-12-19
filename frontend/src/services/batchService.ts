import { apiRequest } from "./api";
import type { BatchLineagePayload, BatchSummary, QrPayloadResponse, RoleLens } from "../types";

export async function fetchBatches(role: RoleLens = "OWNER"): Promise<BatchSummary[]> {
  const rows = await apiRequest<Array<{ batchId: string; status: string; rawLotId?: string }>>(
    `/api/batches?role=${encodeURIComponent(role)}`
  );
  return rows.map((r) => ({
    batch_id: r.batchId,
    lot_id: r.rawLotId,
    status: r.status === "DEFECT" ? "DEFECT_FLAGGED" : "PASS",
    created_at: new Date().toISOString(),
  }));
}

export async function fetchBatchLineage(batchId: string, role: RoleLens): Promise<BatchLineagePayload> {
  const data = await apiRequest<{
    batchId: string;
    rankedCauses: Array<{
      causeId: string;
      stage: string;
      confidenceScore: number;
      summaryEn: string;
      summaryHi: string;
      summaryTa: string;
      citations: Array<{ sourceSystem: string; documentId: string; deltaFromBaseline: number }>;
      estimatedSavingsInr: number;
      estimatedHoursSaved: number;
      co2AvoidedKg: number;
    }>;
  }>(`/api/batches/${encodeURIComponent(batchId)}/lineage?role=${encodeURIComponent(role)}`);

  const hasInsufficient = data.rankedCauses.some((c) => c.causeId === "INSUFFICIENT_DATA");
  return {
    batch_id: data.batchId,
    role,
    status: hasInsufficient ? "INSUFFICIENT_DATA" : "CORRELATED",
    stages: {},
    root_causes: data.rankedCauses.map((c) => ({
      id: c.causeId,
      stage: (c.stage === "RAW_MATERIAL" || c.stage === "FURNACE" || c.stage === "ASSEMBLY"
        ? c.stage
        : "QUALITY_INSPECTION") as BatchLineagePayload["root_causes"][number]["stage"],
      machine_id: c.citations[0]?.documentId ?? c.stage,
      parameter: c.stage,
      title: c.causeId,
      confidence: c.confidenceScore,
      z_score: 0,
      delta_from_baseline: String(c.citations[0]?.deltaFromBaseline ?? 0),
      evidence_citation: c.citations[0]?.documentId ?? "N/A",
      estimated_savings_inr: c.estimatedSavingsInr,
      estimated_hours_saved: c.estimatedHoursSaved,
      estimated_co2_avoided_kg: c.co2AvoidedKg,
      summary_by_lang: { en: c.summaryEn, hi: c.summaryHi, ta: c.summaryTa },
    })),
  };
}

export async function fetchBatchQrPayload(batchId: string): Promise<QrPayloadResponse> {
  const res = await apiRequest<Record<string, unknown>>(
    `/api/batches/${encodeURIComponent(batchId)}/qr-payload`
  );
  return {
    batch_id: batchId,
    payload: JSON.stringify(res),
    signature_hmac_sha256: String(res.signature ?? ""),
    issued_at: new Date().toISOString(),
  };
}
