export const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || "http://localhost:8000").replace(/\/+$/, "");
export const DEMO_MODE = String(import.meta.env.VITE_DEMO_MODE ?? "false").toLowerCase() === "true";

export class ApiError extends Error {
  status: number;
  detail: string;
  constructor(status: number, detail: string) { super(detail); this.name = "ApiError"; this.status = status; this.detail = detail; }
}

export async function apiRequest<T>(path: string, options: RequestInit = {}): Promise<T> {
  const url = `${API_BASE_URL}${path.startsWith("/") ? path : `/${path}`}`;
  const response = await fetch(url, {
    ...options,
    headers: { "Content-Type": "application/json", ...(options.headers as Record<string, string> | undefined) },
  });
  if (!response.ok) {
    let msg = `Request failed (${response.status})`;
    try { const b = await response.json(); msg = b?.detail || b?.message || msg; } catch { /* ignore */ }
    throw new ApiError(response.status, msg);
  }
  if (response.status === 204) return undefined as T;
  return (await response.json()) as T;
}

export async function checkHealth() {
  return apiRequest<{ status: string; demo_mode?: boolean; version?: string }>("/api/health");
}
