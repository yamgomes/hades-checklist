import type {
  Boon,
  Collectible,
  Forecast,
  Opening,
  Pick,
  Purge,
  Requirement,
  Setup,
  Weapon,
} from "./src/domain";

export const byId: Readonly<Record<string, Collectible | undefined>>;
export function nameOf(id: string): string | undefined;
export function blocked(boon: Collectible, held: ReadonlySet<string>): string[];
export function blockedBySigil(
  boon: Collectible,
  held: ReadonlySet<string>,
): boolean;
export function olympianCall(active: ReadonlySet<string>): Boon | undefined;
export function compareSigil(options: {
  held: ReadonlySet<string>;
  collected: ReadonlySet<string>;
  current: string;
}): { unlocks: Boon[]; blocked: Boon[] };
export function unmet(
  boon: Collectible,
  held: ReadonlySet<string>,
): (Requirement & { missing: number })[];
export function withBoon(
  held: ReadonlySet<string> | readonly string[],
  boon: Collectible,
): Set<string>;
export function groupPicksByPriority(ranked: Pick[]): Pick[][];
export function goldLaurelTarget(rank?: number): number;
export function targetChance(forecast: Forecast, target: string): number;
export function comparePurgePriority(a: Purge, b: Purge): number;
export function rankPurges(context: {
  held: ReadonlySet<string>;
  collected: ReadonlySet<string>;
}): Purge[];
export function recommendSetup(options: {
  collected: ReadonlySet<string>;
  current: Setup;
  equipmentOnly?: boolean;
}): { config: Setup; ranked: Opening[] } | undefined;
export function recommendHammerSetup(options: {
  collected: ReadonlySet<string>;
  currentWeapon: Weapon | "";
  currentAspect: string;
  allowedAspects?: readonly string[];
}): { weapon: Weapon; aspect: string; missing: Pick[] } | undefined;
export function recommendEquipment(options: {
  collected: ReadonlySet<string>;
  current: Setup & { weapon: Weapon | "" };
}): (Pick<Setup, "aspect" | "keepsake"> & { weapon: Weapon | "" }) | undefined;
