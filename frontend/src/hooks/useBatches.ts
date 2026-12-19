import { useCallback, useEffect, useState } from "react";
import { fetchBatches } from "../services/batchService";
import type { BatchSummary } from "../types";

export function useBatches() {
  const [batches, setBatches] = useState<BatchSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const reload = useCallback(async () => {
    setLoading(true); setError(null);
    try { setBatches(await fetchBatches()); }
    catch (err) { setError(err instanceof Error ? err.message : "Could not reach /api/batches"); setBatches([]); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { void reload(); }, [reload]);
  return { batches, loading, error, reload };
}
