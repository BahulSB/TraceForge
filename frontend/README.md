# TraceForge v4.0 — Pleasant, Mobile-Friendly & All 500 Interlinked Machines

## What's New in v4.0
- **All 500 Interlinked Machines on 3D Map:** Defaults to **All 500 Machines** in a clean 25×20 isometric grid with animated dashed flow lines connecting every machine across all 5 stages. Tap any machine to highlight its previous & next connected machines and jump between them.
- **Language Switcher Front & Center:** One-tap pill buttons (`English` | `हिंदी` | `తెలుగు` | `தமிழ்`) pinned right at the top of the screen on both desktop and phone.
- **Calmer, Pleasant Visual Vibe:** Soft midnight-blue & teal palette with rounded glass cards and fewer cluttered boxes.
- **Phone Compatible:** Responsive grids, touch-friendly buttons, and a fixed **bottom navigation bar** on mobile screens.

## Run Locally (Windows PowerShell)
```powershell
Expand-Archive -Path .\traceforge-frontend-v4.zip -DestinationPath .\traceforge-command-center -Force
cd .\traceforge-command-center
npm install
npm run build
npm run dev
```
