export type RoleLens =
  | "OWNER"
  | "RAW_SUPPLIER"
  | "FURNACE_OP"
  | "ASSEMBLY_LEAD";

export type LanguageCode = "en" | "hi" | "te" | "ta";

export type MachineStatus = "NORMAL" | "ANOMALOUS" | "OFFLINE" | "MAINTENANCE";

export type ManufacturingStage =
  | "RAW_MATERIAL"
  | "FURNACE"
  | "MACHINING"
  | "ASSEMBLY"
  | "QUALITY_INSPECTION";

export type JustificationCode =
  | "ACTIVE_LINE_STOPPAGE"
  | "SAFETY_RISK"
  | "QUALITY_AUDIT";

export interface MachineParameter {
  id: string;
  name: string;
  unit: string;
  baseline: number;
  min_value: number;
  max_value: number;
  current_value?: number;
  enabled: boolean;
}

export interface MachinePosition {
  x: number;
  y: number;
  z?: number;
}

export interface Machine {
  id: string;
  name: string;
  type: string;
  stage: ManufacturingStage;
  status: MachineStatus;
  position: MachinePosition;
  parameters: MachineParameter[];
  line?: string;
  notes?: string;
}

export interface MachineConnection {
  from: string;
  to: string;
  label?: string;
}

export interface PlantConfig {
  company_id: string;
  plant_name: string;
  updated_at: string;
  machines: Machine[];
  connections: MachineConnection[];
  is_local_fallback?: boolean;
}

export interface RootCauseItem {
  id: string;
  stage: ManufacturingStage;
  machine_id: string;
  parameter: string;
  title: string;
  confidence: number;
  z_score: number;
  delta_from_baseline: string;
  evidence_citation: string;
  estimated_savings_inr: number;
  estimated_hours_saved: number;
  estimated_co2_avoided_kg: number;
  summary_by_lang?: Partial<Record<LanguageCode, string>>;
}

export interface BatchSummary {
  batch_id: string;
  lot_id?: string;
  status: "PASS" | "DEFECT_FLAGGED" | "QUARANTINED" | "INSUFFICIENT_DATA";
  created_at: string;
  defect_count?: number;
  primary_stage?: ManufacturingStage;
  scenario_tag?: string;
}

export interface BatchLineagePayload {
  batch_id: string;
  role: RoleLens;
  status: "CORRELATED" | "INSUFFICIENT_DATA";
  message?: string;
  stages: Record<string, Record<string, string | number | boolean | null>>;
  root_causes: RootCauseItem[];
  redacted_fields?: string[];
}

export interface QrPayloadResponse {
  batch_id: string;
  payload: string;
  signature_hmac_sha256: string;
  issued_at: string;
}

export interface QuarantineSubmission {
  id: string;
  supplier_name: string;
  lot_id: string;
  material_composition?: string;
  impurity_pct?: number;
  status: "PENDING" | "APPROVED" | "REJECTED";
  submitted_at: string;
  approved_by?: string;
  approved_at?: string;
}

export interface AuditLedgerEntry {
  id: string;
  timestamp: string;
  actor_role: RoleLens;
  action: string;
  resource: string;
  details?: string;
  justification_code?: JustificationCode;
}

export interface AccessEventPayload {
  event: string;
  role?: RoleLens;
  message?: string;
  timestamp?: string;
}
