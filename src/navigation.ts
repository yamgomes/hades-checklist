export const routes = { catalog: "#checklist", run: "#tentativa" } as const;

export const runPanes = {
  rewards: { id: "run-rewards", label: "Sala e recompensas", icon: "DoorOpen" },
  regionBreak: { id: "run-break", label: "Entre regiões", icon: "MapPin" },
} as const;

export type Pane = (typeof runPanes)[keyof typeof runPanes]["id"];
