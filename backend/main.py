import asyncio
import hashlib
import hmac
import json
import os
import sqlite3
from contextlib import asynccontextmanager
from datetime import datetime, timedelta, timezone
from pathlib import Path
from typing import AsyncGenerator

from fastapi import FastAPI, HTTPException, Query, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse

from schemas import (
    BatchLineagePayload, BreakGlassRequest, QuarantineSubmit, RevokeRequest,
    RoleLens,
)
from seed_data import seed_database, now_iso
from correlation import analyze_batch, batch_list

BASE_DIR = Path(__file__).resolve().parent
DB_PATH = BASE_DIR / "traceforge.db"
QR_SECRET = os.getenv("TRACEFORGE_QR_SECRET", "traceforge-demo-secret-change-before-production").encode()
DEMO_MODE = os.getenv("DEMO_MODE", "true").lower() == "true"
listeners: dict[str, set[asyncio.Queue]] = {r.value: set() for r in RoleLens}
listeners_lock = asyncio.Lock()


def db():
    conn = sqlite3.connect(DB_PATH, check_same_thread=False)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys=ON")
    return conn


def audit(conn, actor: str, action: str, payload: dict):
    previous = conn.execute("SELECT payload_hash FROM audit_ledger ORDER BY id DESC LIMIT 1").fetchone()
    prev_hash = previous["payload_hash"] if previous else "GENESIS"
    created = now_iso()
    payload_json = json.dumps(payload, sort_keys=True, separators=(",", ":"))
    digest = hashlib.sha256(f"{prev_hash}|{created}|{actor}|{action}|{payload_json}".encode()).hexdigest()
    conn.execute("""INSERT INTO audit_ledger
      (created_at,actor_role,action,payload_json,prev_hash,payload_hash)
      VALUES (?,?,?,?,?,?)""", (created, actor, action, payload_json, prev_hash, digest))


async def broadcast(role: str, event: dict):
    async with listeners_lock:
        targets = list(listeners.get(role, set()))
    for queue in targets:
        try:
            queue.put_nowait(event)
        except asyncio.QueueFull:
            pass


def check_role(role: RoleLens):
    with db() as conn:
        revoked = conn.execute("SELECT 1 FROM revoked_roles WHERE role=?", (role.value,)).fetchone()
        override = conn.execute(
            "SELECT expires_at FROM break_glass WHERE role=? AND active=1 ORDER BY id DESC LIMIT 1",
            (role.value,)
        ).fetchone()
        override_active = False
        if override:
            override_active = datetime.fromisoformat(override["expires_at"]) > datetime.now(timezone.utc)
        if revoked and not override_active:
            raise HTTPException(403, "ROLE_ACCESS_REVOKED")


def breakglass_state(role: RoleLens):
    if role == RoleLens.OWNER:
        return False, None
    with db() as conn:
        row = conn.execute("""SELECT expires_at FROM break_glass
          WHERE role=? AND active=1 ORDER BY id DESC LIMIT 1""", (role.value,)).fetchone()
        if not row:
            return False, None
        expiry = datetime.fromisoformat(row["expires_at"])
        if expiry <= datetime.now(timezone.utc):
            return False, None
        return True, row["expires_at"]


def redact_lineage(payload: dict, role: RoleLens):
    # Every role receives a separately shaped server response.
    if role == RoleLens.OWNER or payload.get("breakGlassActive"):
        return payload
    if role == RoleLens.RAW_SUPPLIER:
        payload["lineageNodes"] = [n for n in payload["lineageNodes"] if n["stage"] == "RAW_MATERIAL"]
        payload["lineageEdges"] = []
        payload["rankedCauses"] = [{
            "causeId": c["causeId"], "stage": "REDACTED_UPSTREAM_CORRELATION",
            "confidenceScore": c["confidenceScore"],
            "summaryEn": "A quality correlation was detected; process details are restricted.",
            "summaryHi": "गुणवत्ता संबंध मिला; प्रक्रिया विवरण प्रतिबंधित हैं।",
            "summaryTa": "தரத் தொடர்பு கண்டறியப்பட்டது; செயல்முறை விவரங்கள் மறைக்கப்பட்டுள்ளன.",
            "citations": [x for x in c["citations"] if x["sourceSystem"] == "ERP_RAW"],
            "estimatedSavingsInr": 0, "estimatedHoursSaved": 0, "co2AvoidedKg": 0
        } for c in payload["rankedCauses"]]
        payload["totalSavingsInr"] = payload["totalHoursSaved"] = payload["totalCo2AvoidedKg"] = 0
    elif role == RoleLens.FURNACE_OP:
        payload["lineageNodes"] = [n for n in payload["lineageNodes"] if n["stage"] in ("FURNACE", "ASSEMBLY")]
        for node in payload["lineageNodes"]:
            if node["stage"] == "ASSEMBLY":
                node["metrics"] = {"defectFlag": node["metrics"].get("defectFlag", False)}
        payload["lineageEdges"] = []
        payload["rankedCauses"] = [c for c in payload["rankedCauses"] if c["stage"] == "FURNACE"]
        for c in payload["rankedCauses"]:
            c["estimatedSavingsInr"] = c["estimatedHoursSaved"] = c["co2AvoidedKg"] = 0
        payload["totalSavingsInr"] = payload["totalHoursSaved"] = payload["totalCo2AvoidedKg"] = 0
    elif role == RoleLens.ASSEMBLY_LEAD:
        payload["lineageNodes"] = [n for n in payload["lineageNodes"] if n["stage"] == "ASSEMBLY"]
        payload["lineageEdges"] = []
        payload["rankedCauses"] = [{
            "causeId": c["causeId"], "stage": "UPSTREAM_FLAG_SUMMARY" if c["stage"] != "ASSEMBLY" else "ASSEMBLY",
            "confidenceScore": c["confidenceScore"],
            "summaryEn": "Upstream quality flag exists; source process details are restricted." if c["stage"] != "ASSEMBLY" else c["summaryEn"],
            "summaryHi": "अपस्ट्रीम गुणवत्ता संकेत मौजूद है; स्रोत विवरण प्रतिबंधित हैं।",
            "summaryTa": "முந்தைய கட்டத் தரக் குறியீடு உள்ளது; மூல விவரங்கள் மறைக்கப்பட்டுள்ளன.",
            "citations": [x for x in c["citations"] if x["sourceSystem"] == "MES_ASSEMBLY"],
            "estimatedSavingsInr": 0, "estimatedHoursSaved": 0, "co2AvoidedKg": 0
        } for c in payload["rankedCauses"]]
        payload["totalSavingsInr"] = payload["totalHoursSaved"] = payload["totalCo2AvoidedKg"] = 0
    return payload


@asynccontextmanager
async def lifespan(app: FastAPI):
    with db() as conn:
        seed_database(conn)
        conn.commit()
    yield


app = FastAPI(title="TraceForge IND06 Backend", version="1.0.0", lifespan=lifespan)
from fastapi.middleware.gzip import GZipMiddleware
app.add_middleware(GZipMiddleware, minimum_size=1000)
app.add_middleware(
    CORSMiddleware, allow_origins=["http://localhost:5173", "*"],
    allow_credentials=True, allow_methods=["*"], allow_headers=["*"]
)


@app.get("/api/health")
def health():
    with db() as conn:
        count = conn.execute("SELECT COUNT(*) FROM batches").fetchone()[0]
    return {"status": "ok", "service": "TraceForge", "database": "sqlite", "batches": count}


@app.get("/api/batches")
def get_batches(role: RoleLens = Query(RoleLens.OWNER)):
    check_role(role)
    with db() as conn:
        rows = batch_list(conn)
    active, _ = breakglass_state(role)
    if active:
        return rows
    if role == RoleLens.RAW_SUPPLIER:
        return [{"batchId": r["batchId"], "status": r["status"], "rawLotId": r["rawLotId"]} for r in rows]
    if role == RoleLens.FURNACE_OP:
        return [{"batchId": r["batchId"], "status": r["status"], "furnaceRunId": r["furnaceRunId"]} for r in rows]
    if role == RoleLens.ASSEMBLY_LEAD:
        return [{"batchId": r["batchId"], "status": r["status"], "assemblyRunId": r["assemblyRunId"]} for r in rows]
    return rows


@app.get("/api/batches/{batch_id}/lineage", response_model=BatchLineagePayload)
def get_lineage(batch_id: str, role: RoleLens = Query(RoleLens.OWNER)):
    check_role(role)
    with db() as conn:
        result = analyze_batch(conn, batch_id)
        if not result:
            raise HTTPException(404, "BATCH_NOT_FOUND")
        row, causes = result["row"], result["rankedCauses"]
        raw_anomaly = any(c["stage"] == "RAW_MATERIAL" for c in causes)
        furnace_anomaly = any(c["stage"] == "FURNACE" for c in causes)
        assembly_anomaly = any(c["stage"] == "ASSEMBLY" for c in causes)
        nodes = [
            {"id": row["raw_lot_id"], "stage": "RAW_MATERIAL", "label": row["raw_lot_id"],
             "status": "ANOMALY" if raw_anomaly else "NORMAL",
             "metrics": {"impurityPct": row["impurity_pct"], "supplierId": row["supplier_id"],
                         "documentId": row["raw_doc"], "lineOrRow": row["raw_line"],
                         "alloyRecipe": row["alloy_recipe"], "unitPriceInr": row["unit_price_inr"]}},
            {"id": row["furnace_run_id"], "stage": "FURNACE", "label": row["equipment_asset"],
             "status": "ANOMALY" if furnace_anomaly else "NORMAL",
             "metrics": {"peakTempC": row["peak_temp_c"], "soakMins": row["soak_mins"],
                         "specTempC": row["spec_temp_c"], "specSoakMins": row["spec_soak_mins"],
                         "documentId": row["furnace_doc"], "lineOrRow": row["furnace_line"]}},
            {"id": row["assembly_run_id"], "stage": "ASSEMBLY", "label": row["station_id"],
             "status": "DEFECT" if row["defect_flag"] else ("ANOMALY" if assembly_anomaly else "NORMAL"),
             "metrics": {"torqueNm": row["torque_nm"], "targetTorqueNm": row["target_torque_nm"],
                         "defectFlag": bool(row["defect_flag"]), "throughputUnitsHr": row["throughput_units_hr"],
                         "documentId": row["assembly_doc"], "lineOrRow": row["assembly_line"]}},
        ]
        edges = [
            {"from": row["raw_lot_id"], "to": row["furnace_run_id"], "anomalous": raw_anomaly},
            {"from": row["furnace_run_id"], "to": row["assembly_run_id"], "anomalous": furnace_anomaly or assembly_anomaly}
        ]
        savings = sum(c["estimatedSavingsInr"] for c in causes)
        hours = sum(c["estimatedHoursSaved"] for c in causes)
        co2 = sum(c["co2AvoidedKg"] for c in causes)
        payload = {"batchId": batch_id, "status": result["status"], "activeLens": role.value,
                   "breakGlassActive": False, "breakGlassExpiresAt": None,
                   "lineageNodes": nodes, "lineageEdges": edges, "rankedCauses": causes,
                   "totalSavingsInr": round(savings, 2), "totalHoursSaved": round(hours, 2),
                   "totalCo2AvoidedKg": round(co2, 2)}
    active, expires = breakglass_state(role)
    payload["breakGlassActive"], payload["breakGlassExpiresAt"] = active, expires
    payload = redact_lineage(payload, role)
    return payload


@app.get("/api/batches/{batch_id}/qr-payload")
def qr_payload(batch_id: str):
    with db() as conn:
        result = analyze_batch(conn, batch_id)
        if not result:
            raise HTTPException(404, "BATCH_NOT_FOUND")
        r = result["row"]
        digest = {"batchId": batch_id, "rawLotId": r["raw_lot_id"],
                  "furnaceRunId": r["furnace_run_id"], "peakTempC": r["peak_temp_c"],
                  "soakMins": r["soak_mins"], "status": result["status"]}
    canonical = json.dumps(digest, sort_keys=True, separators=(",", ":")).encode()
    digest["signature"] = hmac.new(QR_SECRET, canonical, hashlib.sha256).hexdigest()
    return digest


@app.get("/api/events/stream")
async def event_stream(request: Request, role: RoleLens = Query(RoleLens.OWNER)):
    check_role(role)
    queue: asyncio.Queue = asyncio.Queue(maxsize=50)
    async with listeners_lock:
        listeners[role.value].add(queue)

    async def events() -> AsyncGenerator[str, None]:
        try:
            yield "event: CONNECTED\ndata: " + json.dumps({"role": role.value}) + "\n\n"
            while True:
                if await request.is_disconnected():
                    break
                try:
                    item = await asyncio.wait_for(queue.get(), timeout=15)
                    yield f"event: {item.get('event','MESSAGE')}\ndata: {json.dumps(item)}\n\n"
                    if item.get("event") == "SESSION_REVOKED":
                        break
                except asyncio.TimeoutError:
                    yield ": keepalive\n\n"
        finally:
            async with listeners_lock:
                listeners[role.value].discard(queue)
    return StreamingResponse(events(), media_type="text/event-stream",
        headers={"Cache-Control": "no-cache", "X-Accel-Buffering": "no"})


@app.post("/api/access/revoke")
async def revoke_access(body: RevokeRequest, actor_role: RoleLens = Query(RoleLens.OWNER)):
    if actor_role != RoleLens.OWNER:
        raise HTTPException(403, "OWNER_ONLY")
    with db() as conn:
        conn.execute("INSERT OR REPLACE INTO revoked_roles VALUES (?,?)", (body.role.value, now_iso()))
        audit(conn, "OWNER", "ACCESS_REVOKED", {"role": body.role.value})
        conn.commit()
    await broadcast(body.role.value, {"event": "SESSION_REVOKED", "role": body.role.value})
    return {"ok": True, "event": "SESSION_REVOKED", "role": body.role.value}


@app.post("/api/break-glass")
async def break_glass(body: BreakGlassRequest):
    if body.role == RoleLens.OWNER:
        raise HTTPException(400, "OWNER_DOES_NOT_NEED_BREAK_GLASS")
    expires = (datetime.now(timezone.utc) + timedelta(hours=1)).isoformat()
    with db() as conn:
        conn.execute("INSERT INTO break_glass(role,justification_code,note,expires_at) VALUES (?,?,?,?)",
                     (body.role.value, body.justificationCode, body.note, expires))
        audit(conn, body.role.value, "BREAK_GLASS_GRANTED",
              {"role": body.role.value, "justificationCode": body.justificationCode, "note": body.note,
               "expiresAt": expires, "readOnly": True})
        conn.commit()
    await broadcast(RoleLens.OWNER.value, {"event": "BREAK_GLASS_ALERT", "role": body.role.value,
                                           "justificationCode": body.justificationCode, "expiresAt": expires})
    return {"ok": True, "role": body.role.value, "readOnly": True, "expiresAt": expires}


@app.get("/api/quarantine")
def get_quarantine(role: RoleLens = Query(RoleLens.OWNER)):
    check_role(role)
    if role != RoleLens.OWNER:
        raise HTTPException(403, "OWNER_ONLY")
    with db() as conn:
        rows = conn.execute("SELECT * FROM quarantine_queue ORDER BY id DESC").fetchall()
    return [{"id": r["id"], "sourceSystem": r["source_system"], "documentId": r["document_id"],
             "batchId": r["batch_id"], "record": json.loads(r["record_json"]),
             "status": r["status"], "submittedAt": r["submitted_at"]} for r in rows]


@app.post("/api/quarantine/submit")
def submit_quarantine(body: QuarantineSubmit):
    with db() as conn:
        cur = conn.execute("""INSERT INTO quarantine_queue
          (source_system,document_id,batch_id,record_json,submitted_at)
          VALUES (?,?,?,?,?)""", (body.sourceSystem, body.documentId, body.batchId,
          json.dumps(body.record, sort_keys=True), now_iso()))
        conn.commit()
        return {"id": cur.lastrowid, "status": "PENDING", "message": "Held in quarantine; live graph unchanged."}


@app.post("/api/quarantine/{item_id}/approve")
def approve_quarantine(item_id: int, role: RoleLens = Query(RoleLens.OWNER)):
    if role != RoleLens.OWNER:
        raise HTTPException(403, "OWNER_ONLY")
    with db() as conn:
        item = conn.execute("SELECT * FROM quarantine_queue WHERE id=?", (item_id,)).fetchone()
        if not item:
            raise HTTPException(404, "QUARANTINE_ITEM_NOT_FOUND")
        if item["status"] != "PENDING":
            raise HTTPException(409, "ITEM_ALREADY_REVIEWED")
        record = json.loads(item["record_json"])
        system, batch_id = item["source_system"], item["batch_id"]
        batch = conn.execute("SELECT * FROM batches WHERE batch_id=?", (batch_id,)).fetchone()
        if not batch:
            raise HTTPException(404, "TARGET_BATCH_NOT_FOUND")
        # Validate required columns and update only the selected system record.
        if system == "ERP_RAW":
            required = ("impurityPct",)
            if any(k not in record for k in required): raise HTTPException(422, "MISSING impurityPct")
            conn.execute("UPDATE raw_material_lots SET impurity_pct=?, document_id=?, line_no=? WHERE lot_id=?",
                         (float(record["impurityPct"]), item["document_id"], int(record.get("lineOrRow", 1)), batch["raw_lot_id"]))
        elif system == "MES_FURNACE":
            required = ("peakTempC", "soakMins")
            if any(k not in record for k in required): raise HTTPException(422, "MISSING furnace metric")
            conn.execute("UPDATE furnace_runs SET peak_temp_c=?, soak_mins=?, document_id=?, line_no=? WHERE run_id=?",
                         (float(record["peakTempC"]), float(record["soakMins"]), item["document_id"],
                          int(record.get("lineOrRow", 1)), batch["furnace_run_id"]))
        else:
            required = ("torqueNm",)
            if any(k not in record for k in required): raise HTTPException(422, "MISSING torqueNm")
            conn.execute("UPDATE assembly_runs SET torque_nm=?, document_id=?, line_no=? WHERE run_id=?",
                         (float(record["torqueNm"]), item["document_id"], int(record.get("lineOrRow", 1)), batch["assembly_run_id"]))
        result = analyze_batch(conn, batch_id)
        conn.execute("UPDATE batches SET status=? WHERE batch_id=?", (result["status"], batch_id))
        conn.execute("UPDATE quarantine_queue SET status='APPROVED',reviewed_at=?,reviewed_by='OWNER' WHERE id=?",
                     (now_iso(), item_id))
        audit(conn, "OWNER", "QUARANTINE_APPROVED",
              {"quarantineId": item_id, "batchId": batch_id, "sourceSystem": system,
               "recomputedCauseCount": len(result["rankedCauses"])})
        conn.commit()
    return {"ok": True, "quarantineId": item_id, "batchId": batch_id,
            "newStatus": result["status"], "rankedCauses": result["rankedCauses"]}


@app.get("/api/audit-ledger")
def audit_ledger(role: RoleLens = Query(RoleLens.OWNER)):
    if role != RoleLens.OWNER:
        raise HTTPException(403, "OWNER_ONLY")
    with db() as conn:
        rows = conn.execute("SELECT * FROM audit_ledger ORDER BY id").fetchall()
    return [{"id": r["id"], "createdAt": r["created_at"], "actorRole": r["actor_role"],
             "action": r["action"], "payload": json.loads(r["payload_json"]),
             "prevHash": r["prev_hash"], "payloadHash": r["payload_hash"]} for r in rows]
