import React, { useEffect, useState } from "react";
import { BrowserRouter, NavLink, Route, Routes } from "react-router-dom";
import { FileClock, Globe, Home, Search, Settings, ShieldAlert } from "lucide-react";
import { TraceForgeLogo } from "./components/TraceForgeLogo";
import { HoloBackground } from "./components/HoloBackground";
import { checkHealth } from "./services/api";
import { usePlantConfig } from "./hooks/usePlantConfig";
import { useBatches } from "./hooks/useBatches";
import { LANGUAGES, useT } from "./i18n/translations";
import { DashboardPage } from "./pages/DashboardPage";
import { InvestigationPage } from "./pages/InvestigationPage";
import { PlantConfigPage } from "./pages/PlantConfigPage";
import { QuarantinePage } from "./pages/QuarantinePage";
import { AuditLedgerPage } from "./pages/AuditLedgerPage";
import { MobileSummaryPage } from "./pages/MobileSummaryPage";
import type { LanguageCode, RoleLens } from "./types";

const LANG_KEY = "traceforge_lang_v5";

export function App() {
  const [role, setRole] = useState<RoleLens>("OWNER");
  const [lang, setLang] = useState<LanguageCode>(() => {
    const saved = localStorage.getItem(LANG_KEY) as LanguageCode | null;
    return saved && ["en", "hi", "te", "ta"].includes(saved) ? saved : "en";
  });
  const [online, setOnline] = useState(false);

  const t = useT(lang);
  const plant = usePlantConfig();
  const batchesState = useBatches();

  useEffect(() => { localStorage.setItem(LANG_KEY, lang); }, [lang]);
  useEffect(() => { checkHealth().then(() => setOnline(true)).catch(() => setOnline(false)); }, []);

  const navItems = [
    { to: "/", label: t("navHome"), icon: Home },
    { to: "/investigation", label: t("navProblems"), icon: Search },
    { to: "/plant-config", label: t("navMachines"), icon: Settings },
    { to: "/quarantine", label: t("navApprovals"), icon: ShieldAlert },
    { to: "/audit-ledger", label: t("navHistory"), icon: FileClock },
  ];

  return (
    <BrowserRouter>
      <div className="tf-bg min-h-screen pb-20 text-slate-100 md:pb-0">
        {/* Holographic floating nuts, bolts, gears & washers */}
        <HoloBackground />

        <div className="relative z-10">
          {/* TOP HEADER */}
          <header className="sticky top-0 z-40 border-b border-amber-200/15 bg-[#120f19]/90 px-4 py-3 backdrop-blur-md">
            <div className="mx-auto flex max-w-7xl flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <TraceForgeLogo size={34} />
                  <div>
                    <div className="text-sm font-extrabold tracking-wide text-white">TRACEFORGE</div>
                    <div className="text-[11px] text-orange-300">{t("brandSub")}</div>
                  </div>
                </div>
                <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold sm:hidden ${online ? "bg-indigo-500/25 text-indigo-200" : "bg-orange-500/20 text-orange-200"}`}>
                  <span className={`h-2 w-2 rounded-full ${online ? "bg-indigo-400" : "bg-orange-400"}`} />
                  {online ? t("online") : t("offline")}
                </span>
              </div>

              {/* ONE-TAP LANGUAGE PILL BUTTONS */}
              <div className="flex flex-wrap items-center gap-1.5 rounded-2xl border border-orange-400/40 bg-[#0d0a12]/80 p-1">
                <Globe className="ml-1.5 h-4 w-4 text-orange-300" />
                <span className="hidden pr-1 text-[11px] text-slate-300 lg:inline">{t("chooseLang")}</span>
                {LANGUAGES.map((l) => (
                  <button
                    key={l.code}
                    type="button"
                    onClick={() => setLang(l.code)}
                    className={`rounded-xl px-2.5 py-1 text-xs font-bold transition ${
                      lang === l.code
                        ? "bg-gradient-to-r from-orange-500 to-amber-400 text-slate-950 shadow"
                        : "text-slate-200 hover:bg-white/10"
                    }`}
                  >
                    {l.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Desktop Navigation */}
            <nav className="mx-auto mt-2.5 hidden max-w-7xl items-center justify-between md:flex">
              <div className="flex items-center gap-1.5">
                {navItems.map(({ to, label, icon: Icon }) => (
                  <NavLink
                    key={to}
                    to={to}
                    end={to === "/"}
                    className={({ isActive }) =>
                      `inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
                        isActive ? "border border-orange-400/45 bg-orange-500/20 text-orange-200" : "text-slate-300 hover:bg-white/10"
                      }`
                    }
                  >
                    <Icon className="h-4 w-4" /> {label}
                  </NavLink>
                ))}
              </div>
              <div className="flex items-center gap-2 text-xs">
                <select className="tf-input w-40 py-1.5 text-xs" value={role} onChange={(e) => setRole(e.target.value as RoleLens)}>
                  <option value="OWNER">Owner</option>
                  <option value="RAW_SUPPLIER">Raw Supplier</option>
                  <option value="FURNACE_OP">Furnace Op</option>
                  <option value="ASSEMBLY_LEAD">Assembly Lead</option>
                </select>
                <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 font-semibold ${online ? "bg-indigo-500/25 text-indigo-200" : "bg-orange-500/20 text-orange-200"}`}>
                  <span className={`h-2 w-2 rounded-full ${online ? "bg-indigo-400" : "bg-orange-400"}`} />
                  {online ? t("online") : t("offline")}
                </span>
              </div>
            </nav>
          </header>

          {/* Main Content */}
          <main className="mx-auto max-w-7xl p-4 sm:p-5">
            {plant.loading || !plant.config ? (
              <div className="tf-card p-6 text-center text-sm text-slate-300">Loading 500 interlinked machines...</div>
            ) : (
              <Routes>
                <Route path="/" element={<DashboardPage lang={lang} role={role} config={plant.config} />} />
                <Route path="/investigation" element={<InvestigationPage role={role} lang={lang} batches={batchesState.batches} onRefreshBatches={() => void batchesState.reload()} />} />
                <Route path="/plant-config" element={<PlantConfigPage lang={lang} config={plant.config} onSaveConfig={plant.saveConfig} onAddMachine={plant.addMachine} onUpdateMachine={plant.updateMachine} onDeleteMachine={plant.deleteMachine} onAddParameter={plant.addParameter} onUpdateParameter={plant.updateParameter} onDeleteParameter={plant.deleteParameter} onResetDemo={plant.resetDemo} />} />
                <Route path="/quarantine" element={<QuarantinePage role={role} />} />
                <Route path="/audit-ledger" element={<AuditLedgerPage role={role} />} />
                <Route path="/report" element={<MobileSummaryPage config={plant.config} lang={lang} />} />
              </Routes>
            )}
          </main>

          {/* Mobile Bottom Navigation */}
          <nav className="fixed bottom-0 left-0 right-0 z-40 grid grid-cols-5 border-t border-amber-200/15 bg-[#120f19]/95 px-1 py-2 backdrop-blur-md md:hidden">
            {navItems.map(({ to, label, icon: Icon }) => (
              <NavLink
                key={to}
                to={to}
                end={to === "/"}
                className={({ isActive }) =>
                  `flex flex-col items-center gap-0.5 rounded-xl py-1 text-[10px] font-semibold transition ${
                    isActive ? "text-orange-300" : "text-slate-400"
                  }`
                }
              >
                <Icon className="h-5 w-5" />
                <span className="truncate">{label}</span>
              </NavLink>
            ))}
          </nav>
        </div>
      </div>
    </BrowserRouter>
  );
}

export default App;
