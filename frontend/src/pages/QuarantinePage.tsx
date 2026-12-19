import React, { useEffect, useState } from "react";
import { CheckCircle2, RefreshCw } from "lucide-react";
import { approveQuarantineRecord, fetchQuarantine, submitQuarantineRecord } from "../services/quarantineService";
import type { QuarantineSubmission, RoleLens } from "../types";

export const QuarantinePage: React.FC<{ role: RoleLens }> = ({ role }) => {
  const [items, setItems] = useState<QuarantineSubmission[]>([]);
  const [supplier, setSupplier] = useState("");
  const [lot, setLot] = useState("");
  const [msg, setMsg] = useState<string | null>(null);

  const load = async () => {
    try { setItems(await fetchQuarantine()); } catch { setItems([]); }
  };
  useEffect(() => { void load(); }, []);

  return (
    <div className="space-y-4">
      <form onSubmit={async (e) => {
        e.preventDefault();
        try { await submitQuarantineRecord({ supplier_name: supplier || "Supplier A", lot_id: lot || "RM-410", impurity_pct: 0.45 }); setMsg("Submitted for approval."); setSupplier(""); setLot(""); await load(); }
        catch (err) { setMsg(err instanceof Error ? err.message : "Server offline"); }
      }} className="tf-card grid grid-cols-1 gap-2 p-4 sm:grid-cols-3">
        <input className="tf-input text-sm" placeholder="Supplier Name" value={supplier} onChange={(e) => setSupplier(e.target.value)} />
        <input className="tf-input text-sm" placeholder="Lot ID" value={lot} onChange={(e) => setLot(e.target.value)} />
        <button type="submit" className="tf-btn-primary">Send for Approval</button>
      </form>
      {msg && <div className="rounded-xl border border-teal-400/40 bg-teal-500/15 px-4 py-2 text-sm text-teal-200">{msg}</div>}
      <div className="tf-card p-4">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-base font-bold text-white">Pending Approvals ({items.length})</h2>
          <button type="button" onClick={() => void load()} className="tf-btn-soft text-xs"><RefreshCw className="h-4 w-4" /></button>
        </div>
        {items.length === 0 ? <p className="text-sm text-slate-400">No items waiting right now.</p> : (
          <div className="space-y-2">
            {items.map((i) => (
              <div key={i.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-700/60 bg-slate-950/50 p-3 text-sm">
                <div><b>{i.supplier_name}</b> • Lot <span className="font-mono text-teal-300">{i.lot_id}</span> ({i.status})</div>
                {i.status === "PENDING" && role === "OWNER" && (
                  <button type="button" onClick={async () => { await approveQuarantineRecord(i.id); await load(); }} className="tf-btn-primary py-1.5 text-xs"><CheckCircle2 className="h-3.5 w-3.5" /> Approve</button>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
