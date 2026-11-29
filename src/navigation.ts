export const routes = { catalog: "#checklist", run: "#tentativa" } as const;

export const runPanes = {
  rewards: { id: "run-rewards", label: "run.roomAndRewards", icon: "DoorOpen" },
  regionBreak: { id: "run-break", label: "run.betweenRegions", icon: "MapPin" },
} as const;

export type Pane = (typeof runPanes)[keyof typeof runPanes]["id"];
