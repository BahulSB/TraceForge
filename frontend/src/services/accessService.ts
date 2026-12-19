import { apiRequest, API_BASE_URL } from "./api";
import type { AccessEventPayload, JustificationCode, RoleLens } from "../types";

export async function revokeAccess(role: RoleLens): Promise<{ status: string }> {
  await apiRequest("/api/access/revoke?actor_role=OWNER", {
    method: "POST",
    body: JSON.stringify({ role }),
  });
  return { status: "SESSION_REVOKED" };
}

export async function triggerBreakGlass(payload: {
  role: RoleLens; justificationCode: JustificationCode; note: string;
}): Promise<{ expires_at: string; status: string }> {
  const res = await apiRequest<{ ok: boolean; expiresAt: string }>("/api/break-glass", {
    method: "POST",
    body: JSON.stringify({
      ...payload,
      note: payload.note.length >= 8 ? payload.note : "Emergency read-only inspection",
    }),
  });
  return { expires_at: res.expiresAt, status: res.ok ? "GRANTED" : "DENIED" };
}

export function subscribeAccessStream(
  role: RoleLens,
  onEvent: (data: AccessEventPayload) => void
): () => void {
  const url = `${API_BASE_URL}/api/events/stream?role=${encodeURIComponent(role)}`;
  const source = new EventSource(url);
  const handle = (eventName: string) => (e: MessageEvent) => {
    try {
      const parsed = JSON.parse(e.data) as AccessEventPayload;
      onEvent({ ...parsed, event: parsed.event ?? eventName });
    } catch {
      onEvent({ event: eventName, message: e.data });
    }
  };
  source.addEventListener("CONNECTED", handle("CONNECTED"));
  source.addEventListener("SESSION_REVOKED", handle("SESSION_REVOKED"));
  source.addEventListener("BREAK_GLASS_ALERT", handle("BREAK_GLASS_ALERT"));
  return () => source.close();
}
