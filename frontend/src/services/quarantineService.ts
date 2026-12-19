import { apiRequest } from "./api";
import type { QuarantineSubmission } from "../types";

export async function fetchQuarantine(): Promise<QuarantineSubmission[]> {
  const data = await apiRequest<QuarantineSubmission[] | { items: QuarantineSubmission[] }>("/api/quarantine");
  return Array.isArray(data) ? data : data.items ?? [];
}

export async function submitQuarantineRecord(payload: Omit<QuarantineSubmission, "id" | "status" | "submitted_at">): Promise<QuarantineSubmission> {
  return apiRequest<QuarantineSubmission>("/api/quarantine/submit", { method: "POST", body: JSON.stringify(payload) });
}

export async function approveQuarantineRecord(id: string): Promise<{ approved: boolean; id: string }> {
  return apiRequest<{ approved: boolean; id: string }>(`/api/quarantine/${encodeURIComponent(id)}/approve`, { method: "POST" });
}
