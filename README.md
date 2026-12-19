# TraceForge

**Industrial Intelligence for Multi-Stage Production Root-Cause Analysis**  
*Built for DECODEP Hackday 2.0 — Track **IND06***

TraceForge connects siloed raw-material (`ERP_RAW`), furnace (`MES_FURNACE`), and assembly (`MES_ASSEMBLY`) logs into a deterministic, zero-hallucination root-cause lineage engine—wrapped in a mobile-friendly, multilingual shop-floor interface.

---

## Live Links

- **Live Frontend (Vercel):** https://traceforge-vkb5.vercel.app/
- **Backend API & Swagger Docs (Render):** https://traceforge-ygno.onrender.com/docs
- **Health Check:** https://traceforge-ygno.onrender.com/api/health
- **Repository:** https://github.com/BahulSB/TraceForge.git

*(Note: Render's free tier may take ~30–60 seconds to wake up after inactivity. Opening `/api/health` beforehand warms the service.)*

---

## Key Features

- **500-Machine 3D Isometric Factory Map:** Interactive, color-coded visual topology tracking status across `Raw Material`, `Furnace`, `CNC Cutting`, `Assembly`, and `Quality Check` with instant fault filtering.
- **Deterministic Z-Score Correlation Engine:** Ranks root causes with confidence scores, baseline deltas, and exact source citations (`documentId`, `lineOrRow`, raw excerpt). When evidence is insufficient, it explicitly flags `INSUFFICIENT_DATA — Manual Metallurgical Check Required`.
- **Multilingual Floor UX:** Instant switching between **English, Hindi, Telugu, and Tamil** across desktop and mobile summaries.
- **Zero-App Worker Summary QR (`/report`):** Scanning the HMAC-SHA256-signed QR card on any role's home screen opens a mobile-friendly summary report with one-tap PDF export.
- **Real-Time Revocable RBAC (SSE):** Server-Sent Events (`/api/events/stream`) push `SESSION_REVOKED` and `BREAK_GLASS_ALERT` updates across 4 role lenses (`OWNER`, 
