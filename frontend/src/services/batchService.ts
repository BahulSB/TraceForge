import { apiRequest } from "./api";
import type { BatchLineagePayload, BatchSummary, QrPayloadResponse, RoleLens } from "../types";

export async function fetchBatches(): Promise<BatchSummary[]> {
  const data = await apiRequest<BatchSummary[] | { batches: BatchSummary[] }>("/api/batches");
  return Array.isArray(data) ? data : data.batches ?? [];
}

export async function fetchBatchLineage(batchId: string, role: RoleLens): Promise<BatchLineagePayload> {
  return apiRequest<BatchLineagePayload>(`/api/batches/${encodeURIComponent(batchId)}/lineage?role=${encodeURIComponent(role)}`);
}

export async function fetchBatchQrPayload(batchId: string): Promise<QrPayloadResponse> {
  return apiRequest<QrPayloadResponse>(`/api/batches/${encodeURIComponent(batchId)}/qr-payload`);
}
