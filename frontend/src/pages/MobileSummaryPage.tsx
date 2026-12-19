import React from "react";
import { AlertTriangle, CheckCircle2, Printer } from "lucide-react";
import { useSearchParams } from "react-router-dom";
import type { LanguageCode, PlantConfig } from "../types";

export const MobileSummaryPage: React.FC<{ config: PlantConfig; lang: LanguageCode }> = ({ config }) => {
  const [params] = useSearchParams();
  const activeLang = (params.get("lang") as LanguageCode) || "en";
  const flagged = config.machines.filter((m) => m.status === "ANOMALOUS");
  const okCount = config.machines.filter((m) => m.status === "NORMAL").length;

  return (
    <div className="mx-auto max-w-md space-y-4 rounded-2xl bg-white p-5 text-slate-900 shadow-2xl">
      <div className="flex items-start justify-between border-b border-slate-200 pb-3">
        <div>
          <h1 className="text-lg font-extrabold text-slate-900">TraceForge Worker Summary</h1>
          <p className="text-xs text-slate-600">
            {config.plant_name} • {activeLang.toUpperCase()}
          </p>
        </div>
        <button
          type="button"
          onClick={() => window.print()}
          className="inline-flex items-center gap-1.5 rounded-lg bg-orange-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-orange-500 print:hidden"
        >
          <Printer className="h-3.5 w-3.5" /> Save PDF
        </button>
      </div>

      <div className="grid grid-cols-3 gap-2 text-center text-xs">
        <div className="rounded-xl bg-slate-100 p-2.5">
          <div className="text-slate-500">Total</div>
          <div className="text-xl font-black text-slate-900">{config.machines.length}</div>
        </div>
        <div className="rounded-xl bg-indigo-50 p-2.5 text-indigo-900">
          <div className="font-semibold">OK</div>
          <div className="text-xl font-black">{okCount}</div>
        </div>
        <div className="rounded-xl bg-amber-100 p-2.5 text-amber-900">
          <div className="font-semibold">Flagged</div>
          <div className="text-xl font-black">{flagged.length}</div>
        </div>
      </div>

      <div>
        <h2 className="mb-2 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-orange-700">
          <AlertTriangle className="h-3.5 w-3.5" />
          Problem Machines ({flagged.length})
        </h2>
        <div className="space-y-2">
          {flagged.map((m) => (
            <div key={m.id} className="rounded-xl border border-amber-300 bg-amber-50 p-2.5 text-xs">
              <div className="flex items-center justify-between">
                <span className="font-mono font-bold text-slate-900">{m.id}</span>
                <span className="rounded bg-amber-200 px-1.5 py-0.5 text-[10px] font-bold text-amber-900">{m.line}</span>
              </div>
              <div className="text-slate-700">{m.name}</div>
            </div>
          ))}
        </div>
      </div>

      <div className="flex items-center gap-1.5 border-t border-slate-200 pt-3 text-[11px] text-slate-500">
        <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
        Generated {new Date().toLocaleString()}
      </div>
    </div>
  );
};
