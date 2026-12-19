import React, { useEffect, useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import { QrCode, RefreshCw, Search, ShieldAlert } from "lucide-react";
import { fetchBatchLineage, fetchBatchQrPayload } from "../services/batchService";
import { triggerBreakGlass } from "../services/accessService";
import type { BatchLineagePayload, BatchSummary, JustificationCode, LanguageCode, QrPayloadResponse, RoleLens } from "../types";

export const InvestigationPage: React.FC<{ role: RoleLens; lang: LanguageCode; batches: BatchSummary[]; onRefreshBatches: () => void }> = ({ role, lang, batches, onRefreshBatches }) => {
  const [selectedBatch, setSelectedBatch] = useState(batches[0]?.batch_id ?? "BATCH-409");
  const [lineage, setLineage] = useState<BatchLineagePayload | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [qrData, setQrData] = useState<QrPayloadResponse | null>(null);
  const [justification, setJustification] = useState<JustificationCode>("QUALITY_AUDIT");
  const [note, setNote] = useState("");
  const [status, setStatus] = useState<string | null>(null);

  const load = async () => {
    setError(null);
    try { setLineage(await fetchBatchLineage(selectedBatch, role)); }
    catch (err) { setError(err instanceof Error ? err.message : "Server offline — connect FastAPI for live batch check."); setLineage(null); }
  };

  useEffect(() => { void load(); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [selectedBatch, role]);

  return (
    <div className="space-y-4">
      <div className="tf-card flex flex-wrap items-center gap-2 p-4">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-400" />
          <input className="tf-input pl-9 font-mono" value={selectedBatch} onChange={(e) => setSelectedBatch(e.target.value)} placeholder="BATCH-409" />
        </div>
        <button type="button" onClick={() => { onRefreshBatches(); void load(); }} className="tf-btn-primary"><RefreshCw className="h-4 w-4" /> Check</button>
        <button type="button" onClick={async () => {
          try { setQrData(await fetchBatchQrPayload(selectedBatch)); }
          catch (err) { setStatus(err instanceof Error ? err.message : "QR needs live backend"); }
        }} className="tf-btn-soft"><QrCode className="h-4 w-4" /> QR Code</button>
      </div>

      {status && <div className="rounded-xl border border-teal-400/40 bg-teal-500/15 px-4 py-2 text-sm text-teal-200">{status}</div>}

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div className="tf-card p-4 lg:col-span-2">
          <h2 className="mb-3 text-base font-bold text-white">Batch Check — {selectedBatch}</h2>
          {error ? <p className="text-sm text-amber-200">{error}</p>
          : !lineage ? <p className="text-sm text-slate-300">No batch details yet.</p>
          : lineage.status === "INSUFFICIENT_DATA" ? <p className="text-sm font-semibold text-amber-300">INSUFFICIENT_DATA — Manual Metallurgical Check Required</p>
          : lineage.root_causes.map((rc) => (
            <div key={rc.id} className="mb-2.5 rounded-xl border border-slate-700/60 bg-slate-950/60 p-3.5">
              <div className="font-bold text-white">{rc.title} ({rc.machine_id})</div>
              <p className="mt-1 text-sm text-slate-300">{rc.summary_by_lang?.[lang] ?? rc.delta_from_baseline}</p>
            </div>
          ))}
        </div>

        <div className="space-y-4">
          {qrData && (
            <div className="tf-card flex flex-col items-center gap-2 p-4">
              <div className="rounded-xl bg-white p-3"><QRCodeSVG value={qrData.payload} size={130} /></div>
              <span className="text-xs text-slate-300">Scan to verify batch</span>
            </div>
          )}
          <form onSubmit={async (e) => {
            e.preventDefault();
            try {
              const r = await triggerBreakGlass({ role, justificationCode: justification, note: note || "Emergency check" });
              setStatus(`1-hour access granted until ${r.expires_at}`);
            } catch (err) { setStatus(err instanceof Error ? err.message : "Failed"); }
          }} className="tf-card space-y-2.5 p-4">
            <h3 className="flex items-center gap-2 text-sm font-bold text-amber-300"><ShieldAlert className="h-4 w-4" /> Emergency 1-Hour Access</h3>
            <select className="tf-input text-xs" value={justification} onChange={(e) => setJustification(e.target.value as JustificationCode)}>
              <option value="ACTIVE_LINE_STOPPAGE">Line Stopped</option>
              <option value="SAFETY_RISK">Safety Risk</option>
              <option value="QUALITY_AUDIT">Quality Audit</option>
            </select>
            <input className="tf-input text-xs" value={note} onChange={(e) => setNote(e.target.value)} placeholder="Short reason..." />
            <button type="submit" className="tf-btn-primary w-full text-xs">Request Access</button>
          </form>
        </div>
      </div>
    </div>
  );
};
