import type { PlantConfig } from "../types";

function esc(value: string): string {
  return value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

export function exportMachineSummaryPdf(config: PlantConfig): void {
  const total = config.machines.length;
  const defective = config.machines.filter((m) => m.status === "ANOMALOUS");
  const offline = config.machines.filter((m) => m.status === "OFFLINE");
  const maint = config.machines.filter((m) => m.status === "MAINTENANCE");
  const normal = config.machines.filter((m) => m.status === "NORMAL");

  const defectRows = defective.map((m) => {
    const detail = m.parameters
      .filter((p) => (p.current_value ?? p.baseline) < p.min_value || (p.current_value ?? p.baseline) > p.max_value)
      .map((p) => `${esc(p.name)}: <strong>${p.current_value ?? p.baseline} ${esc(p.unit)}</strong> (safe ${p.min_value}–${p.max_value})`)
      .join("<br/>");
    return `<tr class="defect"><td><b>${esc(m.id)}</b></td><td>${esc(m.name)}</td><td>${m.stage.replace(/_/g, " ")}</td><td>${esc(m.line ?? "—")}</td><td>FLAGGED</td><td>${detail || "Check manually"}</td></tr>`;
  }).join("");

  const allRows = config.machines.map((m) => {
    const p = m.parameters[0];
    return `<tr class="${m.status === "ANOMALOUS" ? "defect" : ""}"><td>${esc(m.id)}</td><td>${esc(m.name)}</td><td>${m.stage.replace(/_/g, " ")}</td><td>${esc(m.line ?? "—")}</td><td>${m.status === "ANOMALOUS" ? "⚠ FLAGGED" : m.status}</td><td>${p ? `${esc(p.name)}: ${p.current_value ?? p.baseline} ${esc(p.unit)}` : "—"}</td></tr>`;
  }).join("");

  const html = `<!doctype html><html><head><meta charset="UTF-8"/><title>TraceForge PDF Report</title>
<style>
  body{font-family:Inter,system-ui,sans-serif;margin:24px;color:#0f172a;font-size:11px}
  h1{margin:0;font-size:20px} h2{margin:18px 0 8px;font-size:13px;border-bottom:1px solid #cbd5e1;padding-bottom:4px}
  .kpis{display:grid;grid-template-columns:repeat(5,1fr);gap:8px;margin:14px 0}
  .kpi{border:1px solid #cbd5e1;border-radius:8px;padding:8px;background:#f8fafc}
  .kpi-warn{border-color:#d97706;background:#fffbeb;color:#92400e}
  table{width:100%;border-collapse:collapse;font-size:10px}
  th,td{border:1px solid #cbd5e1;padding:5px;text-align:left}
  th{background:#0f172a;color:#fff}
  tr.defect{background:#fffbeb}
  button{background:#0d9488;color:#fff;border:none;padding:8px 14px;border-radius:6px;font-weight:600;cursor:pointer;margin-bottom:12px}
  @media print{button{display:none}}
</style></head><body>
<button onclick="window.print()">Print / Save as PDF</button>
<h1>TRACEFORGE — Machine Summary &amp; Defect Report</h1>
<p>${esc(config.plant_name)} • Generated ${esc(new Date().toLocaleString())}</p>
<div class="kpis">
  <div class="kpi">Total<br/><b>${total}</b></div>
  <div class="kpi">Running OK<br/><b>${normal.length}</b></div>
  <div class="kpi kpi-warn">Flagged / Defected<br/><b>${defective.length}</b></div>
  <div class="kpi">Offline<br/><b>${offline.length}</b></div>
  <div class="kpi">Repair<br/><b>${maint.length}</b></div>
</div>
<h2>Flagged / Defected Machines (${defective.length})</h2>
<table><thead><tr><th>ID</th><th>Name</th><th>Stage</th><th>Line</th><th>Status</th><th>Problem</th></tr></thead><tbody>${defectRows}</tbody></table>
<h2>All Machines (${total})</h2>
<table><thead><tr><th>ID</th><th>Name</th><th>Stage</th><th>Line</th><th>Status</th><th>Reading</th></tr></thead><tbody>${allRows}</tbody></table>
</body></html>`;

  const win = window.open("", "_blank", "width=1100,height=800");
  if (!win) { alert("Please allow popups to print or save the PDF report."); return; }
  win.document.open(); win.document.write(html); win.document.close(); win.focus();
}
