import type { Boon, God, HammerUpgrade, RewardInfo, Weapon } from "./src/domain";

export const gods: Record<God, RewardInfo>;
export const conditions: Readonly<Record<string, string | undefined>>;
export const keepsakeGods: Readonly<Record<string, God | undefined>>;
export const setupOptions: Readonly<Record<"presence" | "cast" | "aspect" | "keepsake", readonly string[]>>;
export const weapons: Record<Weapon, { name: string; aspects: readonly string[] }>;
export const hammerUpgrades: HammerUpgrade[];
export const boons: Boon[];
