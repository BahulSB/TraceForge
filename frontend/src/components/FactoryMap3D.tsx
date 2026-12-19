import React, { useMemo, useState } from "react";
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  PowerOff,
  RotateCcw,
  Wrench,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import { useT } from "../i18n/translations";
import type { LanguageCode, Machine, MachineStatus, PlantConfig } from "../types";

interface FactoryMap3DProps {
  config: PlantConfig;
  lang: LanguageCode;
  onlyProblems?: boolean;
  onSelectMachine?: (machine: Machine) => void;
}

const STATUS_STYLE: Record<MachineStatus, { top: string; left: string; right: string; stroke: string; pill: string }> = {
  NORMAL: {
    top: "#14B8A6",
    left: "#0F766E",
    right: "#115E59",
    stroke: "#5EEAD4",
    pill: "bg-teal-500/20 text-teal-200 border-teal-400/50",
  },
  ANOMALOUS: {
    top: "#F59E0B",
    left: "#B45309",
    right: "#78350F",
    stroke: "#FDE68A",
    pill: "bg-amber-500/25 text-amber-200 border-amber-400/60",
  },
  OFFLINE: {
    top: "#64748B",
    left: "#475569",
    right: "#334155",
    stroke: "#CBD5E1",
    pill: "bg-slate-500/25 text-slate-200 border-slate-400/50",
  },
  MAINTENANCE: {
    top: "#6366F1",
    left: "#4338CA",
    right: "#312E81",
    stroke: "#A5B4FC",
    pill: "bg-indigo-500/25 text-indigo-200 border-indigo-400/50",
  },
};

export const FactoryMap3D: React.FC<FactoryMap3DProps> = ({
  config,
  lang,
  onlyProblems = false,
  onSelectMachine,
}) => {
  const t = useT(lang);
  const lines = useMemo(
    () => ["ALL", ...Array.from(new Set(config.machines.map((m) => m.line ?? "Line 01"))).sort()],
    [config.machines]
  );

  // Default to ALL so users immediately see all 500 interlinked machines
  const [selectedLine, setSelectedLine] = useState<string>("ALL");
  const [zoom, setZoom] = useState(1);

  const visibleMachines = useMemo(() => {
    const inLine =
      selectedLine === "ALL"
        ? config.machines
        : config.machines.filter((m) => (m.line ?? "Line 01") === selectedLine);
    return onlyProblems ? inLine.filter((m) => m.status === "ANOMALOUS") : inLine;
  }, [config.machines, selectedLine, onlyProblems]);

  const [selectedId, setSelectedId] = useState<string | null>(config.machines[0]?.id ?? null);
  const selectedMachine = useMemo(
    () => config.machines.find((m) => m.id === selectedId) ?? visibleMachines[0] ?? null,
    [config.machines, selectedId, visibleMachines]
  );

  const isAllMode = selectedLine === "ALL";
  const cols = isAllMode ? 25 : 10; // 25x20 = 500 machines | 10x5 = 50 machines per line
  const blockW = isAllMode ? 12 : 24;
  const blockH = isAllMode ? 6 : 12;
  const blockDepth = isAllMode ? 10 : 18;
  const tileW = isAllMode ? 34 : 74;
  const tileH = isAllMode ? 17 : 37;
  const originX = isAllMode ? 520 : 450;
  const originY = isAllMode ? 48 : 70;
  const viewBox = isAllMode ? "0 0 1120 620" : "0 0 920 460";

  const coordMap = useMemo(() => {
    const map = new Map<string, { x: number; y: number }>();
    visibleMachines.forEach((m, idx) => {
      const gx = idx % cols;
      const gy = Math.floor(idx / cols);
      map.set(m.id, {
        x: (gx - gy) * (tileW / 2) + originX,
        y: (gx + gy) * (tileH / 2) + originY,
      });
    });
    return map;
  }, [visibleMachines, cols, tileW, tileH, originX, originY]);

  const visibleConnections = useMemo(
    () => config.connections.filter((c) => coordMap.has(c.from) && coordMap.has(c.to)),
    [config.connections, coordMap]
  );

  // Upstream & downstream linked machines for the selected machine
  const linkedPrev = useMemo(() => {
    if (!selectedMachine) return null;
    const conn = config.connections.find((c) => c.to === selectedMachine.id);
    return conn ? config.machines.find((m) => m.id === conn.from) ?? null : null;
  }, [config.connections, config.machines, selectedMachine]);

  const linkedNext = useMemo(() => {
    if (!selectedMachine) return null;
    const conn = config.connections.find((c) => c.from === selectedMachine.id);
    return conn ? config.machines.find((m) => m.id === conn.to) ?? null : null;
  }, [config.connections, config.machines, selectedMachine]);

  const statusText = (s: MachineStatus) => {
    if (s === "ANOMALOUS") return t("statusProblem");
    if (s === "OFFLINE") return t("statusOff");
    if (s === "MAINTENANCE") return t("statusRepair");
    return t("statusOk");
  };

  return (
    <div className="tf-card p-4 sm:p-5">
      {/* Header & Controls */}
      <div className="mb-3 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-base font-bold text-white sm:text-lg">{t("mapTitle")}</h2>
          <p className="text-xs text-slate-300 sm:text-sm">{t("mapSub")}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            className="tf-input w-44 py-2 text-xs font-semibold"
            value={selectedLine}
            onChange={(e) => setSelectedLine(e.target.value)}
            aria-label="Select Factory Line"
          >
            {lines.map((l) => (
              <option key={l} value={l}>
                {l === "ALL" ? `${t("viewAll500")} (${config.machines.length})` : l}
              </option>
            ))}
          </select>

          <div className="flex items-center gap-1 rounded-xl border border-slate-700 bg-slate-950/70 p-1">
            <button type="button" onClick={() => setZoom((z) => Math.max(0.7, Number((z - 0.15).toFixed(2))))} className="rounded-lg p-1.5 text-slate-200 hover:bg-slate-800" aria-label="Zoom Out"><ZoomOut className="h-4 w-4" /></button>
            <span className="w-10 text-center text-xs font-semibold text-slate-300">{Math.round(zoom * 100)}%</span>
            <button type="button" onClick={() => setZoom((z) => Math.min(2.2, Number((z + 0.15).toFixed(2))))} className="rounded-lg p-1.5 text-slate-200 hover:bg-slate-800" aria-label="Zoom In"><ZoomIn className="h-4 w-4" /></button>
            <button type="button" onClick={() => setZoom(1)} className="rounded-lg p-1.5 text-slate-200 hover:bg-slate-800" aria-label="Reset Zoom"><RotateCcw className="h-4 w-4" /></button>
          </div>
        </div>
      </div>

      {/* Friendly Stage Flow Strip */}
      <div className="mb-3 flex flex-wrap items-center gap-1.5 rounded-xl bg-slate-950/50 px-3 py-2 text-[11px] font-medium text-slate-200">
        <span className="text-teal-300">{t("stageRaw")}</span>
        <ArrowRight className="h-3 w-3 text-slate-500" />
        <span className="text-amber-300">{t("stageFurnace")}</span>
        <ArrowRight className="h-3 w-3 text-slate-500" />
        <span className="text-sky-300">{t("stageCnc")}</span>
        <ArrowRight className="h-3 w-3 text-slate-500" />
        <span className="text-indigo-300">{t("stageAssembly")}</span>
        <ArrowRight className="h-3 w-3 text-slate-500" />
        <span className="text-emerald-300">{t("stageQc")}</span>
        <span className="ml-auto text-slate-400">{visibleMachines.length} shown</span>
      </div>

      {/* Legend */}
      <div className="mb-3 flex flex-wrap gap-3 text-xs">
        <span className="inline-flex items-center gap-1.5 text-teal-200"><span className="h-2.5 w-2.5 rounded-full bg-teal-400" /> {t("statusOk")}</span>
        <span className="inline-flex items-center gap-1.5 text-amber-200"><span className="h-2.5 w-2.5 rounded-full bg-amber-400" /> {t("statusProblem")}</span>
        <span className="inline-flex items-center gap-1.5 text-slate-300"><span className="h-2.5 w-2.5 rounded-full bg-slate-400" /> {t("statusOff")}</span>
        <span className="inline-flex items-center gap-1.5 text-indigo-200"><span className="h-2.5 w-2.5 rounded-full bg-indigo-400" /> {t("statusRepair")}</span>
      </div>

      {/* Map + Inspector */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div className="relative overflow-auto rounded-2xl border border-slate-700/70 bg-[#08101c] lg:col-span-2">
          <svg
            viewBox={viewBox}
            className="h-[300px] w-full min-w-[320px] select-none transition-transform duration-200 sm:h-[390px]"
            style={{ transform: `scale(${zoom})`, transformOrigin: "center center" }}
          >
            {/* Soft flow connection lines between interlinked machines */}
            {visibleConnections.map((conn, idx) => {
              const p1 = coordMap.get(conn.from);
              const p2 = coordMap.get(conn.to);
              if (!p1 || !p2) return null;
              const isFocused = selectedMachine && (conn.from === selectedMachine.id || conn.to === selectedMachine.id);
              return (
                <line
                  key={`${conn.from}-${conn.to}-${idx}`}
                  x1={p1.x}
                  y1={p1.y - blockDepth / 2}
                  x2={p2.x}
                  y2={p2.y - blockDepth / 2}
                  stroke={isFocused ? "#FDE68A" : "#38BDF8"}
                  strokeWidth={isFocused ? 2.6 : isAllMode ? 0.7 : 1.8}
                  strokeDasharray={isAllMode ? "3 3" : "5 5"}
                  opacity={isFocused ? 1 : isAllMode ? 0.38 : 0.7}
                  className={isFocused || !isAllMode ? "tf-flow-line" : ""}
                />
              );
            })}

            {/* Isometric 3D Machine Cubes */}
            {visibleMachines.map((machine) => {
              const pos = coordMap.get(machine.id);
              if (!pos) return null;
              const { x, y } = pos;
              const style = STATUS_STYLE[machine.status] ?? STATUS_STYLE.NORMAL;
              const isSelected = machine.id === selectedMachine?.id;
              const isLinked = machine.id === linkedPrev?.id || machine.id === linkedNext?.id;
              const d = machine.status === "ANOMALOUS" ? blockDepth + 4 : blockDepth;

              return (
                <g
                  key={machine.id}
                  className="cursor-pointer transition hover:brightness-125"
                  onClick={() => {
                    setSelectedId(machine.id);
                    onSelectMachine?.(machine);
                  }}
                >
                  <title>{`${machine.id} — ${machine.name} (${machine.status})`}</title>
                  {(isSelected || isLinked) && (
                    <ellipse
                      cx={x}
                      cy={y + 4}
                      rx={blockW + 6}
                      ry={blockH + 4}
                      fill="none"
                      stroke={isSelected ? "#FFFFFF" : "#38BDF8"}
                      strokeWidth={isSelected ? 2.2 : 1.5}
                    />
                  )}
                  <polygon
                    points={`${x},${y - d - blockH} ${x + blockW},${y - d} ${x},${y - d + blockH} ${x - blockW},${y - d}`}
                    fill={style.top}
                    stroke={isSelected ? "#FFFFFF" : style.stroke}
                    strokeWidth={isSelected ? 1.8 : 0.7}
                  />
                  <polygon
                    points={`${x - blockW},${y - d} ${x},${y - d + blockH} ${x},${y + blockH} ${x - blockW},${y}`}
                    fill={style.left}
                    stroke={style.stroke}
                    strokeWidth={0.5}
                  />
                  <polygon
                    points={`${x + blockW},${y - d} ${x},${y - d + blockH} ${x},${y + blockH} ${x + blockW},${y}`}
                    fill={style.right}
                    stroke={style.stroke}
                    strokeWidth={0.5}
                  />
                  {!isAllMode && (
                    <text x={x} y={y + blockH + 11} textAnchor="middle" fill="#CBD5E1" fontSize="8" fontWeight="600">
                      {machine.id.split("-").pop()}
                    </text>
                  )}
                </g>
              );
            })}
          </svg>
        </div>

        {/* Selected Machine Details & Interlink Chain */}
        <div className="flex flex-col rounded-2xl border border-slate-700/70 bg-slate-950/60 p-4">
          {selectedMachine ? (
            <>
              <div className="mb-3 flex items-start justify-between gap-2">
                <div>
                  <div className="font-mono text-xs text-teal-300">{selectedMachine.id} • {selectedMachine.line ?? "Line 01"}</div>
                  <h3 className="text-base font-bold text-white">{selectedMachine.name}</h3>
                </div>
                <span className={`inline-flex shrink-0 items-center gap-1 rounded-xl border px-2.5 py-1 text-xs font-bold ${STATUS_STYLE[selectedMachine.status].pill}`}>
                  {selectedMachine.status === "ANOMALOUS" ? <AlertTriangle className="h-3.5 w-3.5" /> : selectedMachine.status === "OFFLINE" ? <PowerOff className="h-3.5 w-3.5" /> : selectedMachine.status === "MAINTENANCE" ? <Wrench className="h-3.5 w-3.5" /> : <CheckCircle2 className="h-3.5 w-3.5" />}
                  {statusText(selectedMachine.status)}
                </span>
              </div>

              {/* How this machine is interlinked */}
              <div className="mb-3 rounded-xl border border-slate-700/70 bg-slate-900/70 p-3 text-xs">
                <div className="mb-2 font-bold uppercase tracking-wider text-sky-300">{t("linkedFlow")}</div>
                <div className="flex flex-col gap-1.5">
                  <button
                    type="button"
                    disabled={!linkedPrev}
                    onClick={() => linkedPrev && setSelectedId(linkedPrev.id)}
                    className="flex items-center justify-between rounded-lg bg-slate-950/70 px-2.5 py-1.5 text-left hover:bg-slate-800 disabled:opacity-40"
                  >
                    <span className="text-slate-400">{t("prevMachine")}:</span>
                    <span className="font-mono font-semibold text-white">{linkedPrev ? linkedPrev.id : "Start"}</span>
                  </button>
                  <button
                    type="button"
                    disabled={!linkedNext}
                    onClick={() => linkedNext && setSelectedId(linkedNext.id)}
                    className="flex items-center justify-between rounded-lg bg-slate-950/70 px-2.5 py-1.5 text-left hover:bg-slate-800 disabled:opacity-40"
                  >
                    <span className="text-slate-400">{t("nextMachine")}:</span>
                    <span className="font-mono font-semibold text-white">{linkedNext ? linkedNext.id : "End"}</span>
                  </button>
                </div>
              </div>

              {/* Readings */}
              <div className="space-y-2">
                <div className="text-xs font-bold uppercase tracking-wider text-slate-400">{t("readings")}</div>
                {selectedMachine.parameters.filter((p) => p.enabled).map((param) => {
                  const val = param.current_value ?? param.baseline;
                  const out = val < param.min_value || val > param.max_value;
                  return (
                    <div key={param.id} className={`rounded-xl border p-3 text-xs ${out ? "border-amber-400/60 bg-amber-500/15" : "border-slate-700/60 bg-slate-900/60"}`}>
                      <div className="flex items-center justify-between">
                        <span className="font-medium text-slate-100">{param.name}</span>
                        <span className={`font-mono text-sm font-bold ${out ? "text-amber-300" : "text-teal-300"}`}>{val} {param.unit}</span>
                      </div>
                      <div className="mt-1 text-slate-300">{t("safeRange")}: {param.min_value} – {param.max_value} {param.unit}</div>
                      <div className={`mt-0.5 font-semibold ${out ? "text-amber-200" : "text-teal-300"}`}>{out ? t("outRange") : t("inRange")}</div>
                    </div>
                  );
                })}
              </div>
            </>
          ) : (
            <p className="text-sm text-slate-400">Tap any machine block to view its links and readings.</p>
          )}
        </div>
      </div>
    </div>
  );
};
