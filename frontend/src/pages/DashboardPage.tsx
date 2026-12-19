import React, { useState } from "react";
import { Link } from "react-router-dom";
import { QRCodeSVG } from "qrcode.react";
import { AlertTriangle, ArrowRight, CheckCircle2, Cpu, FileDown, PowerOff, QrCode } from "lucide-react";
import { FactoryMap3D } from "../components/FactoryMap3D";
import { exportMachineSummaryPdf } from "../utils/pdfReport";
import { useT } from "../i18n/translations";
import type { LanguageCode, PlantConfig, RoleLens } from "../types";

export const DashboardPage: React.FC<{ lang: LanguageCode; role: RoleLens; config: PlantConfig }> = ({ lang, role, config }) => {
  const t = useT(lang);
  const [onlyProblems, setOnlyProblems] = useState(false);

  const total = config.machines.length;
  const ok = config.machines.filter((m) => m.status === "NORMAL").length;
  const problem = config.machines.filter((m) => m.status === "ANOMALOUS").length;
  const off = config.machines.filter((m) => m.status === "OFFLINE" || m.status === "MAINTENANCE").length;

  const reportUrl = `${window.location.origin}/report?lang=${lang}&role=${role}`;

  const issues = [
    { id: "RM-SCAN-001", title: "Raw Material Impurity — Lot RM-409", note: "Slightly higher impurity than safe level", save: "₹48,500" },
    { id: "F-IND-003", title: "Furnace F-03 Running Hot", note: "+18.4°C above safe limit", save: "₹72,000" },
    { id: "ROB-TRQ-019", title: "Torque Station Uneven", note: "Tightness variation detected", save: "₹31,200" },
  ];

  return (
    <div className="space-y-4 sm:space-y-5">
      {/* HERO ROW: Welcome + Prominent Worker QR Card on FIRST PAGE for EVERY login */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div className="tf-card flex flex-col justify-between gap-4 p-5 lg:col-span-2">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-orange-400/40 bg-orange-500/15 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-orange-300">
              Logged in as: {role.replace(/_/g, " ")}
            </span>
            <h2 className="mt-2 text-xl font-extrabold text-white sm:text-2xl">{t("heroTitle")}</h2>
            <p className="mt-1 text-xs text-slate-300 sm:text-sm">{t("heroSub")}</p>
          </div>
          <div className="flex flex-wrap gap-2.5">
            <button
              type="button"
              onClick={() => setOnlyProblems((v) => !v)}
              className={`inline-flex flex-1 items-center justify-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-semibold transition sm:flex-none ${
                onlyProblems
                  ? "border-amber-300 bg-amber-400 text-slate-950"
                  : "border-orange-400/40 bg-orange-500/15 text-orange-200 hover:bg-orange-500/25"
              }`}
            >
              <AlertTriangle className="h-4 w-4" />
              {onlyProblems ? t("showAll") : t("onlyProblems")}
            </button>
            <button type="button" onClick={() => exportMachineSummaryPdf(config)} className="tf-btn-primary flex-1 sm:flex-none">
              <FileDown className="h-4 w-4" />
              {t("exportPdf")}
            </button>
          </div>
        </div>

        {/* WORKER QR CARD — Always visible on first page */}
        <div className="tf-card flex items-center gap-4 border-orange-400/40 bg-gradient-to-br from-orange-500/15 via-[#1b1726]/85 to-indigo-500/15 p-4">
          <div className="shrink-0 rounded-xl bg-white p-2 shadow-lg">
            <QRCodeSVG value={reportUrl} size={96} />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-orange-300">
              <QrCode className="h-4 w-4" /> Worker Summary QR
            </div>
            <p className="mt-1 text-xs text-slate-200">
              Show this QR to any shop-floor worker. Scanning opens the summary PDF on their phone.
            </p>
            <Link
              to={`/report?lang=${lang}&role=${role}`}
              className="mt-2 inline-flex items-center gap-1 text-xs font-bold text-amber-300 hover:text-amber-200"
            >
              Preview Mobile PDF <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      </div>

      {/* Simple 4-Card Summary */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 sm:gap-4">
        <div className="tf-card p-4">
          <div className="flex items-center justify-between text-xs text-slate-400"><span>{t("totalLabel")}</span><Cpu className="h-4 w-4 text-indigo-300" /></div>
          <div className="mt-1.5 text-2xl font-extrabold text-white sm:text-3xl">{total}</div>
        </div>
        <div className="tf-card p-4">
          <div className="flex items-center justify-between text-xs text-indigo-200"><span>{t("okLabel")}</span><CheckCircle2 className="h-4 w-4 text-indigo-300" /></div>
          <div className="mt-1.5 text-2xl font-extrabold text-indigo-200 sm:text-3xl">{ok}</div>
        </div>
        <button type="button" onClick={() => setOnlyProblems(true)} className="tf-card border-orange-400/50 bg-orange-500/10 p-4 text-left transition hover:bg-orange-500/20">
          <div className="flex items-center justify-between text-xs font-bold text-orange-200"><span>{t("problemLabel")}</span><AlertTriangle className="h-4 w-4 text-orange-300" /></div>
          <div className="mt-1.5 text-2xl font-extrabold text-orange-200 sm:text-3xl">{problem}</div>
        </button>
        <div className="tf-card p-4">
          <div className="flex items-center justify-between text-xs text-slate-300"><span>{t("offLabel")}</span><PowerOff className="h-4 w-4 text-slate-400" /></div>
          <div className="mt-1.5 text-2xl font-extrabold text-slate-200 sm:text-3xl">{off}</div>
        </div>
      </div>

      {/* All 500 Interlinked Machines 3D Map */}
      <FactoryMap3D config={config} lang={lang} onlyProblems={onlyProblems} />

      {/* 3 Quick Things to Check */}
      <div className="tf-card p-4 sm:p-5">
        <div className="mb-3 flex items-center justify-between">
          <h3 className="text-base font-bold text-white">{t("topIssues")}</h3>
          <Link to="/investigation" className="inline-flex items-center gap-1 text-xs font-semibold text-orange-300 hover:text-orange-200 sm:text-sm">
            {t("checkBtn")} <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
        <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
          {issues.map((i) => (
            <div key={i.id} className="rounded-xl border border-amber-200/10 bg-[#120f1a]/70 p-3.5">
              <div className="font-mono text-xs text-orange-300">{i.id}</div>
              <div className="mt-0.5 text-sm font-bold text-white">{i.title}</div>
              <div className="mt-1 text-xs text-slate-300">{i.note}</div>
              <div className="mt-2 inline-block rounded-lg bg-indigo-500/20 px-2.5 py-0.5 text-xs font-semibold text-indigo-200">
                Save {i.save}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
