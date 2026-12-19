import { apiRequest, API_BASE_URL } from "./api";
import type { AccessEventPayload, JustificationCode, RoleLens } from "../types";

export async function revokeAccess(role: RoleLens): Promise<{ status: string }> {
  return apiRequest<{ status: string }>("/api/access/revoke", { method: "POST", body: JSON.stringify({ role }) });
}

export async function triggerBreakGlass(payload: { role: RoleLens; justificationCode: JustificationCode; note: string }): Promise<{ expires_at: string; status: string }> {
  return apiRequest<{ expires_at: string; status: string }>("/api/break-glass", { method: "POST", body: JSON.stringify(payload) });
}

export function subscribeAccessStream(role: RoleLens, onEvent: (data: AccessEventPayload) => void): () => void {
  const url = `${API_BASE_URL}/api/events/stream?role=${encodeURIComponent(role)}`;
  const source = new EventSource(url);
  source.onmessage = (event) => {
    try { onEvent(JSON.parse(event.data) as AccessEventPayload); }
    catch { onEvent({ event: "MESSAGE", message: event.data }); }
  };
  source.onerror = () => { /* auto reconnect */ };
  return () => source.close();
}
