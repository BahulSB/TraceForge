import { useEffect, useState } from "react";
import { subscribeAccessStream } from "../services/accessService";
import type { AccessEventPayload, RoleLens } from "../types";

export function useAccessStream(role: RoleLens) {
  const [events, setEvents] = useState<AccessEventPayload[]>([]);
  useEffect(() => {
    return subscribeAccessStream(role, (evt) => {
      setEvents((prev) => [{ ...evt, timestamp: evt.timestamp ?? new Date().toISOString() }, ...prev.slice(0, 19)]);
    });
  }, [role]);
  return { events };
}
