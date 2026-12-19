import { useCallback, useEffect, useState } from "react";
import {
  addParameter, createMachine, deleteMachine, deleteParameter,
  getPlantConfig, resetLocalPlantConfig, savePlantConfig, updateMachine, updateParameter,
} from "../services/plantService";
import type { Machine, MachineParameter, PlantConfig } from "../types";

export function usePlantConfig() {
  const [config, setConfig] = useState<PlantConfig | null>(null);
  const [loading, setLoading] = useState(true);

  const reload = useCallback(async () => {
    setLoading(true);
    try { setConfig(await getPlantConfig()); } finally { setLoading(false); }
  }, []);

  useEffect(() => { void reload(); }, [reload]);

  return {
    config, loading, reload,
    saveConfig: async (next: PlantConfig) => { const u = await savePlantConfig(next); setConfig(u); return u; },
    addMachine: async (m: Machine) => { const u = await createMachine(m); setConfig(u); return u; },
    updateMachine: async (id: string, p: Partial<Machine>) => { const u = await updateMachine(id, p); setConfig(u); return u; },
    deleteMachine: async (id: string) => { const u = await deleteMachine(id); setConfig(u); return u; },
    addParameter: async (id: string, p: MachineParameter) => { const u = await addParameter(id, p); setConfig(u); return u; },
    updateParameter: async (id: string, pid: string, p: Partial<MachineParameter>) => { const u = await updateParameter(id, pid, p); setConfig(u); return u; },
    deleteParameter: async (id: string, pid: string) => { const u = await deleteParameter(id, pid); setConfig(u); return u; },
    resetDemo: () => { const u = resetLocalPlantConfig(); setConfig(u); return u; },
  };
}
