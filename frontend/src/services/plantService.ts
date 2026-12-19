import { apiRequest } from "./api";
import type {
  Machine,
  MachineConnection,
  MachineParameter,
  MachineStatus,
  ManufacturingStage,
  PlantConfig,
} from "../types";

const STORAGE_KEY = "traceforge_plant_config_500_v4";

const STAGE_TEMPLATES: Array<{
  stage: ManufacturingStage;
  prefix: string;
  label: string;
  type: string;
  paramName: string;
  unit: string;
  baseline: number;
  min: number;
  max: number;
  drift: number;
}> = [
  { stage: "RAW_MATERIAL", prefix: "RM-SCAN", label: "Raw Material Scanner", type: "Optical Scanner", paramName: "Impurity %", unit: "%", baseline: 0.4, min: 0, max: 0.8, drift: 0.72 },
  { stage: "FURNACE", prefix: "F-IND", label: "Induction Furnace", type: "Furnace", paramName: "Temperature", unit: "°C", baseline: 1180, min: 1165, max: 1195, drift: 18.4 },
  { stage: "MACHINING", prefix: "CNC-MILL", label: "CNC Cutting Machine", type: "5-Axis CNC", paramName: "Spindle Load", unit: "%", baseline: 68, min: 40, max: 85, drift: 22.5 },
  { stage: "ASSEMBLY", prefix: "ROB-TRQ", label: "Torque Robot", type: "Assembly Arm", paramName: "Torque Variance", unit: "Nm²", baseline: 1.2, min: 0, max: 2.5, drift: 2.9 },
  { stage: "QUALITY_INSPECTION", prefix: "QC-NDT", label: "Quality Scanner", type: "Final Check", paramName: "Pass Rate", unit: "%", baseline: 98.5, min: 95, max: 100, drift: -6.8 },
];

export function generateFleet500(): PlantConfig {
  const machines: Machine[] = [];
  const connections: MachineConnection[] = [];

  for (let i = 1; i <= 500; i++) {
    const tpl = STAGE_TEMPLATES[(i - 1) % STAGE_TEMPLATES.length];
    const lineIndex = Math.floor((i - 1) / 50) + 1;
    const lineName = `Line ${String(lineIndex).padStart(2, "0")}`;
    const slotInLine = (i - 1) % 50;

    let status: MachineStatus = "NORMAL";
    if (i % 13 === 0 || i === 1 || i === 3 || i === 19) status = "ANOMALOUS";
    else if (i % 31 === 0) status = "OFFLINE";
    else if (i % 29 === 0) status = "MAINTENANCE";

    const jitter = ((i * 7) % 10 - 5) * 0.02 * tpl.baseline;
    const currentValue =
      status === "ANOMALOUS"
        ? Number((tpl.baseline + tpl.drift).toFixed(2))
        : Number(Math.min(tpl.max, Math.max(tpl.min, tpl.baseline + jitter)).toFixed(2));

    const id = `${tpl.prefix}-${String(i).padStart(3, "0")}`;
    machines.push({
      id,
      name: `${tpl.label} #${String(i).padStart(3, "0")}`,
      type: tpl.type,
      stage: tpl.stage,
      status,
      line: lineName,
      position: { x: slotInLine % 10, y: Math.floor(slotInLine / 10), z: 0 },
      parameters: [
        { id: `p-${i}-1`, name: tpl.paramName, unit: tpl.unit, baseline: tpl.baseline, min_value: tpl.min, max_value: tpl.max, current_value: currentValue, enabled: true },
        { id: `p-${i}-2`, name: "Cycle Time", unit: "s", baseline: 52, min_value: 44, max_value: 62, current_value: Number((48 + (i % 12)).toFixed(1)), enabled: true },
      ],
    });

    // Interlink EVERY machine sequentially inside its production line (1 -> 2 -> 3 ... -> 50)
    if (slotInLine > 0) {
      connections.push({ from: machines[machines.length - 2].id, to: id });
    }
  }

  return {
    company_id: "tenant-demo-01",
    plant_name: "TraceForge Main Factory — 500 Machines",
    updated_at: new Date().toISOString(),
    machines,
    connections,
  };
}

export const DEFAULT_PLANT_CONFIG: PlantConfig = generateFleet500();

function readLocal(): PlantConfig {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return { ...(JSON.parse(raw) as PlantConfig), is_local_fallback: true };
  } catch { /* ignore */ }
  return { ...DEFAULT_PLANT_CONFIG, is_local_fallback: true };
}

function writeLocal(config: PlantConfig): PlantConfig {
  const updated: PlantConfig = { ...config, updated_at: new Date().toISOString(), is_local_fallback: true };
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(updated)); } catch { /* ignore */ }
  return updated;
}

export async function getPlantConfig(): Promise<PlantConfig> {
  try {
    const data = await apiRequest<PlantConfig>("/api/plant/config");
    return { ...data, is_local_fallback: false };
  } catch {
    return readLocal();
  }
}

export async function savePlantConfig(config: PlantConfig): Promise<PlantConfig> {
  try {
    const data = await apiRequest<PlantConfig>("/api/plant/config", { method: "PUT", body: JSON.stringify(config) });
    return { ...data, is_local_fallback: false };
  } catch {
    return writeLocal(config);
  }
}

export async function createMachine(machine: Machine): Promise<PlantConfig> {
  try {
    await apiRequest<Machine>("/api/plant/machines", { method: "POST", body: JSON.stringify(machine) });
    return getPlantConfig();
  } catch {
    const current = readLocal();
    return writeLocal({ ...current, machines: [machine, ...current.machines] });
  }
}

export async function updateMachine(machineId: string, patch: Partial<Machine>): Promise<PlantConfig> {
  try {
    await apiRequest<Machine>(`/api/plant/machines/${encodeURIComponent(machineId)}`, { method: "PATCH", body: JSON.stringify(patch) });
    return getPlantConfig();
  } catch {
    const current = readLocal();
    return writeLocal({ ...current, machines: current.machines.map((m) => (m.id === machineId ? { ...m, ...patch } : m)) });
  }
}

export async function deleteMachine(machineId: string): Promise<PlantConfig> {
  try {
    await apiRequest<{ deleted: boolean }>(`/api/plant/machines/${encodeURIComponent(machineId)}`, { method: "DELETE" });
    return getPlantConfig();
  } catch {
    const current = readLocal();
    return writeLocal({
      ...current,
      machines: current.machines.filter((m) => m.id !== machineId),
      connections: current.connections.filter((c) => c.from !== machineId && c.to !== machineId),
    });
  }
}

export async function addParameter(machineId: string, param: MachineParameter): Promise<PlantConfig> {
  try {
    await apiRequest<MachineParameter>(`/api/plant/machines/${encodeURIComponent(machineId)}/parameters`, { method: "POST", body: JSON.stringify(param) });
    return getPlantConfig();
  } catch {
    const current = readLocal();
    return writeLocal({ ...current, machines: current.machines.map((m) => (m.id === machineId ? { ...m, parameters: [...m.parameters, param] } : m)) });
  }
}

export async function updateParameter(machineId: string, parameterId: string, patch: Partial<MachineParameter>): Promise<PlantConfig> {
  try {
    await apiRequest<MachineParameter>(`/api/plant/machines/${encodeURIComponent(machineId)}/parameters/${encodeURIComponent(parameterId)}`, { method: "PATCH", body: JSON.stringify(patch) });
    return getPlantConfig();
  } catch {
    const current = readLocal();
    return writeLocal({
      ...current,
      machines: current.machines.map((m) =>
        m.id === machineId ? { ...m, parameters: m.parameters.map((p) => (p.id === parameterId ? { ...p, ...patch } : p)) } : m
      ),
    });
  }
}

export async function deleteParameter(machineId: string, parameterId: string): Promise<PlantConfig> {
  try {
    await apiRequest<{ deleted: boolean }>(`/api/plant/machines/${encodeURIComponent(machineId)}/parameters/${encodeURIComponent(parameterId)}`, { method: "DELETE" });
    return getPlantConfig();
  } catch {
    const current = readLocal();
    return writeLocal({
      ...current,
      machines: current.machines.map((m) =>
        m.id === machineId ? { ...m, parameters: m.parameters.filter((p) => p.id !== parameterId) } : m
      ),
    });
  }
}

export function resetLocalPlantConfig(): PlantConfig {
  localStorage.removeItem(STORAGE_KEY);
  return writeLocal(generateFleet500());
}
