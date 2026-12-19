"""Deterministic baseline z-score correlation and evidence generation."""
import math
import sqlite3
from typing import Any


# Demo economics: transparent constants, deliberately conservative.
SCRAP_COST_INR = 12500.0
TRIAGE_HOURS = 2.5
CO2_PER_SCRAP_KG = 18.0


def _stats(values: list[float]) -> tuple[float, float]:
    if not values:
        return 0.0, 0.0
    mean = sum(values) / len(values)
    variance = sum((x - mean) ** 2 for x in values) / max(1, len(values) - 1)
    return mean, math.sqrt(variance)


def _z(value: float, mean: float, sd: float) -> float:
    return 0.0 if sd < 1e-9 else (value - mean) / sd


def _cause(stage: str, cause_id: str, score: float, summary: tuple[str, str, str],
           citation: dict[str, Any]) -> dict[str, Any]:
    confidence = round(max(0.0, min(1.0, score)), 3)
    return {
        "causeId": cause_id, "stage": stage, "confidenceScore": confidence,
        "summaryEn": summary[0], "summaryHi": summary[1], "summaryTa": summary[2],
        "citations": [citation],
        "estimatedSavingsInr": round(SCRAP_COST_INR * confidence, 2),
        "estimatedHoursSaved": round(TRIAGE_HOURS * confidence, 2),
        "co2AvoidedKg": round(CO2_PER_SCRAP_KG * confidence, 2),
    }


def analyze_batch(conn: sqlite3.Connection, batch_id: str) -> dict[str, Any]:
    row = conn.execute("""
      SELECT b.*, r.impurity_pct, r.supplier_id, r.alloy_recipe, r.unit_price_inr, r.document_id AS raw_doc, r.line_no AS raw_line,
             f.equipment_asset, f.peak_temp_c, f.soak_mins, f.spec_temp_c, f.spec_soak_mins,
             f.document_id AS furnace_doc, f.line_no AS furnace_line,
             a.station_id, a.torque_nm, a.target_torque_nm, a.defect_flag, a.throughput_units_hr,
             a.document_id AS assembly_doc, a.line_no AS assembly_line
      FROM batches b
      JOIN raw_material_lots r ON r.lot_id=b.raw_lot_id
      JOIN furnace_runs f ON f.run_id=b.furnace_run_id
      JOIN assembly_runs a ON a.run_id=b.assembly_run_id
      WHERE b.batch_id=?
    """, (batch_id,)).fetchone()
    if not row:
        return {}

    raw_base = [x[0] for x in conn.execute(
        "SELECT impurity_pct FROM raw_material_lots WHERE lot_id != ?", (row["raw_lot_id"],))]
    temp_base = [x[0] for x in conn.execute(
        "SELECT peak_temp_c FROM furnace_runs WHERE run_id != ?", (row["furnace_run_id"],))]
    soak_base = [x[0] for x in conn.execute(
        "SELECT soak_mins FROM furnace_runs WHERE run_id != ?", (row["furnace_run_id"],))]
    torque_base = [x[0] for x in conn.execute(
        "SELECT torque_nm FROM assembly_runs WHERE run_id != ?", (row["assembly_run_id"],))]

    candidates = []
    rm_mean, rm_sd = _stats(raw_base)
    rm_delta = row["impurity_pct"] - rm_mean
    rm_z = abs(_z(row["impurity_pct"], rm_mean, rm_sd))
    if rm_z >= 2.0:
        candidates.append(_cause("RAW_MATERIAL", "CAUSE-RAW-IMPURITY",
            min(0.99, 0.50 + rm_z / 10),
            ("Raw-material impurity is elevated against the synthetic baseline.",
             "सिंथेटिक आधार-रेखा की तुलना में कच्चे माल की अशुद्धता अधिक है।",
             "செயற்கை அடிப்படை அளவுடன் ஒப்பிடும்போது மூலப்பொருள் மாசு அதிகம்."),
            {"sourceSystem": "ERP_RAW", "documentId": row["raw_doc"],
             "lineOrRow": row["raw_line"],
             "rawExcerpt": f"MaterialLot {row['raw_lot_id']}: impurityPct={row['impurity_pct']}",
             "deltaFromBaseline": round(rm_delta, 3)}))

    t_mean, t_sd = _stats(temp_base)
    s_mean, s_sd = _stats(soak_base)
    temp_delta = row["peak_temp_c"] - row["spec_temp_c"]
    soak_delta = row["soak_mins"] - row["spec_soak_mins"]
    furnace_z = max(abs(_z(row["peak_temp_c"], t_mean, t_sd)),
                    abs(_z(row["soak_mins"], s_mean, s_sd)))
    if abs(temp_delta) >= 8 or abs(soak_delta) >= 5 or furnace_z >= 2.0:
        score = min(0.99, 0.52 + max(abs(temp_delta) / 40, abs(soak_delta) / 20, furnace_z / 12))
        candidates.append(_cause("FURNACE", "CAUSE-FURNACE-DRIFT", score,
            ("Furnace thermal profile deviates from the configured process specification.",
             "फर्नेस का तापीय प्रोफ़ाइल निर्धारित प्रक्रिया मानक से अलग है।",
             "உலை வெப்பச் செயல்முறை நிர்ணயிக்கப்பட்ட தரத்திலிருந்து மாறியுள்ளது."),
            {"sourceSystem": "MES_FURNACE", "documentId": row["furnace_doc"],
             "lineOrRow": row["furnace_line"],
             "rawExcerpt": f"ProcessSegment {row['furnace_doc']}: peakTempC={row['peak_temp_c']}, soakMins={row['soak_mins']}",
             "deltaFromBaseline": round(temp_delta, 2)}))

    tq_mean, tq_sd = _stats(torque_base)
    torque_delta = row["torque_nm"] - row["target_torque_nm"]
    torque_z = abs(_z(row["torque_nm"], tq_mean, tq_sd))
    if abs(torque_delta) >= 2.0 or torque_z >= 2.0 or row["defect_flag"]:
        score = min(0.99, 0.50 + max(abs(torque_delta) / 15, torque_z / 12))
        candidates.append(_cause("ASSEMBLY", "CAUSE-TORQUE-VARIANCE", score,
            ("Assembly torque differs materially from its target value.",
             "असेंबली टॉर्क अपने निर्धारित लक्ष्य से उल्लेखनीय रूप से अलग है।",
             "அசெம்ப்ளி இறுக்க விசை இலக்கு மதிப்பிலிருந்து குறிப்பிடத்தக்க அளவு மாறியுள்ளது."),
            {"sourceSystem": "MES_ASSEMBLY", "documentId": row["assembly_doc"],
             "lineOrRow": row["assembly_line"],
             "rawExcerpt": f"ProcessSegment {row['assembly_doc']}: torqueNm={row['torque_nm']}, targetNm={row['target_torque_nm']}, defectFlag={row['defect_flag']}",
             "deltaFromBaseline": round(torque_delta, 2)}))

    candidates.sort(key=lambda c: (-c["confidenceScore"], c["causeId"]))
    sufficient = bool(candidates) and len(candidates[0]["citations"]) > 0
    status = "DEFECT" if row["defect_flag"] else "PASS"
    if not sufficient and status == "DEFECT":
        candidates = [{
            "causeId": "INSUFFICIENT_DATA", "stage": "MANUAL_REVIEW",
            "confidenceScore": 0.0,
            "summaryEn": "INSUFFICIENT_DATA — Manual Metallurgical Check Required",
            "summaryHi": "डेटा अपर्याप्त — धातुकर्मीय मैन्युअल जाँच आवश्यक",
            "summaryTa": "தரவு போதவில்லை — உலோகவியல் கைமுறைச் சோதனை தேவை",
            "citations": [], "estimatedSavingsInr": 0.0,
            "estimatedHoursSaved": 0.0, "co2AvoidedKg": 0.0
        }]
    return {"row": dict(row), "rankedCauses": candidates, "status": status}


def batch_list(conn: sqlite3.Connection) -> list[dict[str, Any]]:
    rows = conn.execute("""
      SELECT b.batch_id AS batchId, b.status, b.raw_lot_id AS rawLotId,
             b.furnace_run_id AS furnaceRunId, b.assembly_run_id AS assemblyRunId
      FROM batches b ORDER BY b.batch_id
    """).fetchall()
    return [dict(r) for r in rows]
