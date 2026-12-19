"""Deterministic fictional ISA-95-style demo data. No real industrial data."""
import json
import random
import sqlite3
from datetime import datetime, timezone


def now_iso():
    return datetime.now(timezone.utc).isoformat()


def seed_database(conn: sqlite3.Connection) -> None:
    conn.executescript("""
    CREATE TABLE IF NOT EXISTS batches (
        batch_id TEXT PRIMARY KEY, raw_lot_id TEXT NOT NULL,
        furnace_run_id TEXT NOT NULL, assembly_run_id TEXT NOT NULL,
        status TEXT NOT NULL DEFAULT 'PASS', created_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS raw_material_lots (
        lot_id TEXT PRIMARY KEY, supplier_id TEXT NOT NULL,
        impurity_pct REAL NOT NULL, alloy_recipe TEXT NOT NULL,
        unit_price_inr REAL NOT NULL, document_id TEXT NOT NULL,
        line_no INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS furnace_runs (
        run_id TEXT PRIMARY KEY, equipment_asset TEXT NOT NULL,
        peak_temp_c REAL NOT NULL, soak_mins REAL NOT NULL,
        spec_temp_c REAL NOT NULL, spec_soak_mins REAL NOT NULL,
        document_id TEXT NOT NULL, line_no INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS assembly_runs (
        run_id TEXT PRIMARY KEY, station_id TEXT NOT NULL,
        torque_nm REAL NOT NULL, target_torque_nm REAL NOT NULL,
        defect_flag INTEGER NOT NULL, throughput_units_hr REAL NOT NULL,
        document_id TEXT NOT NULL, line_no INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS audit_ledger (
        id INTEGER PRIMARY KEY AUTOINCREMENT, created_at TEXT NOT NULL,
        actor_role TEXT NOT NULL, action TEXT NOT NULL, payload_json TEXT NOT NULL,
        prev_hash TEXT NOT NULL, payload_hash TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS quarantine_queue (
        id INTEGER PRIMARY KEY AUTOINCREMENT, source_system TEXT NOT NULL,
        document_id TEXT NOT NULL, batch_id TEXT NOT NULL, record_json TEXT NOT NULL,
        status TEXT NOT NULL DEFAULT 'PENDING', submitted_at TEXT NOT NULL,
        reviewed_at TEXT, reviewed_by TEXT
    );
    CREATE TABLE IF NOT EXISTS break_glass (
        id INTEGER PRIMARY KEY AUTOINCREMENT, role TEXT NOT NULL,
        justification_code TEXT NOT NULL, note TEXT NOT NULL,
        expires_at TEXT NOT NULL, active INTEGER NOT NULL DEFAULT 1
    );
    CREATE TABLE IF NOT EXISTS revoked_roles (
        role TEXT PRIMARY KEY, revoked_at TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_batches_raw ON batches(raw_lot_id);
    CREATE INDEX IF NOT EXISTS idx_batches_furnace ON batches(furnace_run_id);
    CREATE INDEX IF NOT EXISTS idx_batches_assembly ON batches(assembly_run_id);
    CREATE TRIGGER IF NOT EXISTS audit_no_update
    BEFORE UPDATE ON audit_ledger BEGIN
      SELECT RAISE(ABORT, 'audit_ledger is append-only');
    END;
    CREATE TRIGGER IF NOT EXISTS audit_no_delete
    BEFORE DELETE ON audit_ledger BEGIN
      SELECT RAISE(ABORT, 'audit_ledger is append-only');
    END;
    """)
    count = conn.execute("SELECT COUNT(*) FROM batches").fetchone()[0]
    if count:
        return

    rng = random.Random(40903)
    stamp = now_iso()
    for i in range(1, 101):
        batch = f"BATCH-{i:04d}"
        lot = "Lot RM-409" if i == 9 else f"Lot RM-{400 + i:03d}"
        furnace = f"FR-{i:04d}"
        assembly = f"AR-{i:04d}"
        impurity = round(rng.uniform(0.08, 0.28), 3)
        peak = round(rng.normalvariate(850, 4.0), 1)
        soak = round(rng.normalvariate(42, 2.0), 1)
        torque = round(rng.normalvariate(32, 0.7), 2)
        defect = 0

        if i == 9:                 # Planted raw-material impurity spike
            impurity = 1.18
            defect = 1
        if i == 31:                # Planted furnace drift: +18.4 C
            peak = 868.4
            soak = 51.5
            defect = 1
        if i == 57:                # Planted assembly torque variance
            torque = 38.6
            defect = 1

        conn.execute(
            "INSERT INTO raw_material_lots VALUES (?,?,?,?,?,?,?)",
            (lot, f"SUP-{(i % 5) + 1:02d}", impurity,
             "Al-Si-Mg fictional recipe A" if i % 2 else "Al-Mg fictional recipe B",
             round(rng.uniform(180, 240), 2), f"ERP-RAW-{i:04d}", i + 1)
        )
        conn.execute(
            "INSERT INTO furnace_runs VALUES (?,?,?,?,?,?,?,?)",
            (furnace, f"F-{(i % 4) + 1:02d}", peak, soak, 850.0, 42.0,
             f"MES-FURNACE-{i:04d}", i + 1)
        )
        conn.execute(
            "INSERT INTO assembly_runs VALUES (?,?,?,?,?,?,?,?)",
            (assembly, f"ASM-{(i % 6) + 1:02d}", torque, 32.0, defect,
             round(rng.uniform(70, 110), 1), f"MES-ASSEMBLY-{i:04d}", i + 1)
        )
        conn.execute(
            "INSERT INTO batches VALUES (?,?,?,?,?,?)",
            (batch, lot, furnace, assembly, "DEFECT" if defect else "PASS", stamp)
        )
    conn.commit()
