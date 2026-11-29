import { boons, conditions, gods, hammerUpgrades, weapons } from "./index";
import { isWeapon } from "./options";
import type { Collectible, Reward, RewardInfo } from "../domain";

export const totalEntries = boons.length + hammerUpgrades.length;
export const percent = new Intl.NumberFormat("pt-BR", { style: "percent", maximumFractionDigits: 1 });

export function reward(id: Reward): RewardInfo {
  return id === "Hammer" ? ["Daedalus Hammer", "Hammer", "#f2ca8c"] : gods[id];
}

export function equipmentName(id: string) {
  return isWeapon(id) ? weapons[id].name : conditions[id] ?? "Outra ou nenhuma";
}

export function godNames(entry: Collectible) {
  return entry.type === "hammer"
    ? weapons[entry.weapon].name : entry.gods.map(god => gods[god][0]).join(" · ");
}

function searchable(text: string) {
  return text.normalize("NFD").replace(/\p{Diacritic}/gu, "").replaceAll("’", "'").trim().toLowerCase();
}

export function matches(entry: Collectible, query: string) {
  return searchable(entry.name + " " + godNames(entry)).includes(searchable(query));
}

export function byName(a: Collectible, b: Collectible) {
  return a.name.localeCompare(b.name, "en");
}

export function summarize(entries: Collectible[]) {
  const visible = entries.slice().sort((a, b) => Number(a.type === "normal") - Number(b.type === "normal"))
    .slice(0, 3).map(entry => entry.name);
  const remaining = entries.length - visible.length;
  return visible.join(", ") + (remaining ? " e mais " + remaining : "");
}

