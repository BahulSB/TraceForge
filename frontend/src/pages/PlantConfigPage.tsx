import React, { useMemo, useState } from "react";
import { FileDown, Plus, RotateCcw, Save, Search, Trash2 } from "lucide-react";
import { exportMachineSummaryPdf } from "../utils/pdfReport";
import { useT } from "../i18n/translations";
import type { LanguageCode, Machine, MachineParameter, MachineStatus, ManufacturingStage, PlantConfig } from "../types";

const PAGE_SIZE = 20;

export const PlantConfigPage: React.FC<{
  lang: LanguageCode;
  config: PlantConfig;
  onSaveConfig: (next: PlantConfig) => Promise<PlantConfig>;
  onAddMachine: (m: Machine) => Promise<PlantConfig>;
  onUpdateMachine: (id: string, p: Partial<Machine>) => Promise<PlantConfig>;
  onDeleteMachine: (id: string) => Promise<PlantConfig>;
  onAddParameter: (id: string, p: MachineParameter) => Promise<PlantConfig>;
  onUpdateParameter: (id: string, pid: string, p: Partial<MachineParameter>) => Promise<PlantConfig>;
  onDeleteParameter: (id: string, pid: string) => Promise<PlantConfig>;
  onResetDemo: () => PlantConfig;
}> = ({ lang, config, onSaveConfig, onAddMachine, onUpdateMachine, onDeleteMachine, onAddParameter, onUpdateParameter, onDeleteParameter, onResetDemo }) => {
  const t = useT(lang);
  const [plantName, setPlantName] = useState(config.plant_name);
  const [selectedId, setSelectedId] = useState(config.machines[0]?.id ?? "");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [page, setPage] = useState(1);
  const [msg, setMsg] = useState<string | null>(null);
  const [newId, setNewId] = useState("");
  const [newName, setNewName] = useState("");
  const [newStage, setNewStage] = useState<ManufacturingStage>("QUALITY_INSPECTION");
  const [paramName, setParamName] = useState("");
  const [paramUnit, setParamUnit] = useState("°C");

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return config.machines.filter((m) => {
      if (statusFilter !== "ALL" && m.status !== statusFilter) return false;
      if (q && !m.id.toLowerCase().includes(q) && !m.name.toLowerCase().includes(q) && !(m.line ?? "").toLowerCase().includes(q)) return false;
      return true;
    });
  }, [config.machines, search, statusFilter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paged = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);
  const selected = useMemo(() => config.machines.find((m) => m.id === selectedId) ?? null, [config.machines, selectedId]);

  return (
    <div className="space-y-4">
      <div className="tf-card flex flex-wrap items-center gap-2 p-4">
        <input className="tf-input min-w-[220px] flex-1" value={plantName} onChange={(e) => setPlantName(e.target.value)} />
        <button type="button" onClick={() => exportMachineSummaryPdf(config)} className="tf-btn-soft text-xs"><FileDown className="h-4 w-4" /> {t("exportPdf")}</button>
        <button type="button" onClick={async () => { await onSaveConfig({ ...config, plant_name: plantName }); setMsg("Saved!"); }} className="tf-btn-primary text-xs"><Save className="h-4 w-4" /> {t("saveName")}</button>
        <button type="button" onClick={() => { onResetDemo(); setMsg("Reset to 500 machines."); }} className="tf-btn-soft text-xs"><RotateCcw className="h-4 w-4" /> {t("reset500")}</button>
      </div>
      {msg && <div className="rounded-xl border border-teal-400/40 bg-teal-500/15 px-4 py-2 text-sm text-teal-200">{msg}</div>}

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div className="tf-card space-y-3 p-4">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-400" />
            <input className="tf-input pl-9 text-xs" placeholder={t("searchHint")} value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} />
          </div>
          <select className="tf-input py-2 text-xs" value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}>
            <option value="ALL">All ({config.machines.length})</option>
            <option value="ANOMALOUS">{t("statusProblem")}</option>
            <option value="NORMAL">{t("statusOk")}</option>
            <option value="OFFLINE">{t("statusOff")}</option>
          </select>
          <div className="max-h-72 space-y-1.5 overflow-y-auto pr-1">
            {paged.map((m) => (
              <button key={m.id} type="button" onClick={() => setSelectedId(m.id)}
                className={`flex w-full items-center justify-between rounded-xl border px-3 py-2 text-left text-xs ${m.id === selectedId ? "border-teal-400 bg-teal-500/15 text-white" : m.status === "ANOMALOUS" ? "border-amber-400/40 bg-amber-500/10 text-amber-100" : "border-slate-800 bg-slate-950/50 text-slate-300"}`}>
                <div><div className="font-mono font-bold text-teal-300">{m.id}</div><div className="truncate max-w-[160px]">{m.name}</div></div>
                <span className="font-semibold">{m.status === "ANOMALOUS" ? "⚠" : "✓"}</span>
              </button>
            ))}
          </div>
          <div className="flex items-center justify-between text-xs text-slate-400">
            <button type="button" disabled={safePage <= 1} onClick={() => setPage((p) => p - 1)} className="rounded-lg border border-slate-700 px-2.5 py-1 disabled:opacity-40">Prev</button>
            <span>{safePage} / {totalPages}</span>
            <button type="button" disabled={safePage >= totalPages} onClick={() => setPage((p) => p + 1)} className="rounded-lg border border-slate-700 px-2.5 py-1 disabled:opacity-40">Next</button>
          </div>
          <form onSubmit={async (e) => {
            e.preventDefault();
            if (!newId.trim() || !newName.trim()) return;
            await onAddMachine({ id: newId.trim().toUpperCase(), name: newName.trim(), type: "Custom", stage: newStage, status: "NORMAL", line: "Line 01", position: { x: 0, y: 0, z: 0 }, parameters: [] });
            setSelectedId(newId.trim().toUpperCase()); setNewId(""); setNewName(""); setMsg("Machine added!");
          }} className="space-y-2 border-t border-slate-800 pt-3">
            <input className="tf-input text-xs" placeholder="New ID (e.g. QC-501)" value={newId} onChange={(e) => setNewId(e.target.value)} />
            <input className="tf-input text-xs" placeholder="Machine Name" value={newName} onChange={(e) => setNewName(e.target.value)} />
            <select className="tf-input text-xs" value={newStage} onChange={(e) => setNewStage(e.target.value as ManufacturingStage)}>
              <option value="RAW_MATERIAL">{t("stageRaw")}</option>
              <option value="FURNACE">{t("stageFurnace")}</option>
              <option value="MACHINING">{t("stageCnc")}</option>
              <option value="ASSEMBLY">{t("stageAssembly")}</option>
              <option value="QUALITY_INSPECTION">{t("stageQc")}</option>
            </select>
            <button type="submit" className="tf-btn-primary w-full text-xs"><Plus className="h-4 w-4" /> {t("addMachine")}</button>
          </form>
        </div>

        <div className="tf-card space-y-4 p-4 lg:col-span-2">
          {selected ? (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-3">
                <div>
                  <div className="font-mono text-xs text-teal-300">{selected.id} • {selected.line ?? "Line 01"}</div>
                  <h2 className="text-base font-bold text-white">{selected.name}</h2>
                </div>
                <div className="flex gap-2">
                  <select className="tf-input w-36 py-1.5 text-xs" value={selected.status} onChange={(e) => void onUpdateMachine(selected.id, { status: e.target.value as MachineStatus })}>
                    <option value="NORMAL">{t("statusOk")}</option>
                    <option value="ANOMALOUS">{t("statusProblem")}</option>
                    <option value="OFFLINE">{t("statusOff")}</option>
                    <option value="MAINTENANCE">{t("statusRepair")}</option>
                  </select>
                  <button type="button" onClick={() => void onDeleteMachine(selected.id)} className="tf-btn-danger"><Trash2 className="h-3.5 w-3.5" /> {t("remove")}</button>
                </div>
              </div>
              <div className="space-y-2">
                {selected.parameters.map((p) => (
                  <div key={p.id} className="flex items-center justify-between rounded-xl border border-slate-700/60 bg-slate-950/50 p-3 text-xs">
                    <div><b>{p.name}</b> ({p.unit}) — Safe: {p.min_value}–{p.max_value}</div>
                    <div className="flex items-center gap-3">
                      <input type="checkbox" checked={p.enabled} onChange={(e) => void onUpdateParameter(selected.id, p.id, { enabled: e.target.checked })} />
                      <button type="button" onClick={() => void onDeleteParameter(selected.id, p.id)} className="tf-btn-danger"><Trash2 className="h-3.5 w-3.5" /></button>
                    </div>
                  </div>
                ))}
              </div>
              <form onSubmit={async (e) => {
                e.preventDefault();
                if (!paramName.trim()) return;
                await onAddParameter(selected.id, { id: `p-${Date.now()}`, name: paramName.trim(), unit: paramUnit || "unit", baseline: 50, min_value: 40, max_value: 60, enabled: true });
                setParamName(""); setMsg("Reading added!");
              }} className="flex flex-wrap gap-2 border-t border-slate-800 pt-3">
                <input className="tf-input flex-1 text-xs" placeholder="New reading name" value={paramName} onChange={(e) => setParamName(e.target.value)} />
                <input className="tf-input w-24 text-xs" placeholder="Unit" value={paramUnit} onChange={(e) => setParamUnit(e.target.value)} />
                <button type="submit" className="tf-btn-primary text-xs"><Plus className="h-4 w-4" /> {t("addReading")}</button>
              </form>
            </>
          ) : <p className="text-sm text-slate-400">Select a machine.</p>}
        </div>
      </div>
    </div>
  );
};
