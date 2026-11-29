import { gods, keepsakeGods, sigilOfTheDead, weapons } from "./equipment";
import type { God, Progress, Reward, ShopOffer, Weapon } from "../domain";

export const godIds = Object.keys(gods) as God[];
export const rewardIds: Reward[] = [
  ...godIds,
  "Hammer",
];
export const shopGods = godIds.filter((god) => god !== "Chaos");
export const shopOffers: ShopOffer[] = [
  ...shopGods,
  "Hammer",
  "Random",
];
export const weaponIds = Object.keys(weapons) as Weapon[];
export const trackedKeepsakes = { ...keepsakeGods, [sigilOfTheDead]: true };

export function isGod(id: unknown): id is God {
  return typeof id === "string" && Object.hasOwn(gods, id);
}

export function isWeapon(id: unknown): id is Weapon {
  return typeof id === "string" && Object.hasOwn(weapons, id);
}

export function aspectOptions(weapon: Progress["weapon"]) {
  return [
    "Other_Aspect",
    ...(weapon ? weapons[weapon].aspects : []),
  ];
}
