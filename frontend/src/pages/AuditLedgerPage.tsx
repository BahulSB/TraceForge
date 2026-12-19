import React, { useEffect, useState } from "react";
import { RefreshCw } from "lucide-react";
import { fetchAuditLedger } from "../services/auditService";
import type { AuditLedgerEntry, RoleLens } from "../types";

export const AuditLedgerPage: React.FC<{ role: RoleLens }> = ({ role }) => {
  const [entries, setEntries] = useState<AuditLedgerEntry[]>([]);
  const load = async () => { try { setEntries(await fetchAuditLedger(role)); } catch { setEntries([]); } };
  useEffect(() => { void load(); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [role]);

  return (
    <div className="tf-card p-4">
      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-base font-bold text-white">Activity History</h2>
        <button type="button" onClick={() => void load()} className="tf-btn-soft text-xs"><RefreshCw className="h-4 w-4" /></button>
      </div>
      {entries.length === 0 ? <p className="text-sm text-slate-400">No history entries loaded yet.</p> : (
        <div className="space-y-2">
          {entries.map((e) => (
            <div key={e.id} className="rounded-xl border border-slate-700/60 bg-slate-950/50 p-3 text-xs">
              <div className="font-semibold text-teal-300">{e.actor_role} — {e.action}</div>
              <div className="text-slate-300">{e.resource} • {e.timestamp}</div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
