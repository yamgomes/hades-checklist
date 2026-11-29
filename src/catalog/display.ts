import type { Collectible, Reward, RewardInfo } from "../domain";
import { t, type MessageKey } from "../i18n";
import { boons, conditions, gods, hammerUpgrades, weapons } from "./index";
import { isWeapon } from "./options";

export const totalEntries = boons.length + hammerUpgrades.length;
const slots: Readonly<Record<string, MessageKey>> = {
  Attack: "slot.attack",
  Special: "slot.special",
  Cast: "slot.cast",
  Dash: "slot.dash",
  Call: "slot.call",
};

export function slotName(slot: string) {
  const key = slots[slot];
  return key ? t(key) : slot;
}

const godKeys = {
  Aphrodite: "god.aphrodite",
  Ares: "god.ares",
  Artemis: "god.artemis",
  Athena: "god.athena",
  Demeter: "god.demeter",
  Dionysus: "god.dionysus",
  Hermes: "god.hermes",
  Poseidon: "god.poseidon",
  Zeus: "god.zeus",
  Chaos: "god.chaos",
} as const;

export function reward(id: Reward): RewardInfo {
  if (id === "Hammer")
    return [
      t("equipment.hammer"),
      "Hammer",
      "#f2ca8c",
    ];
  const [
    ,
    icon,
    accent,
  ] = gods[id];
  return [
    t(godKeys[id]),
    icon,
    accent,
  ];
}

export function equipmentName(id: string) {
  if (isWeapon(id)) return weapons[id].name;
  if (id === "Other_Aspect") return t("equipment.otherAspect");
  return conditions[id] ?? t("equipment.otherOrNone");
}

export function godNames(entry: Collectible) {
  return entry.type === "hammer"
    ? weapons[entry.weapon].name
    : entry.gods.map((god) => reward(god)[0]).join(" - ");
}

function searchable(text: string) {
  return text
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .replaceAll("’", "'")
    .trim()
    .toLowerCase();
}

export function matches(entry: Collectible, query: string) {
  return searchable(
    entry.name +
      " " +
      godNames(entry) +
      " " +
      (entry.type === "hammer" ? "" : entry.gods.join(" ")),
  ).includes(searchable(query));
}

export function byName(a: Collectible, b: Collectible) {
  return a.name.localeCompare(b.name, "en");
}

export function summarize(entries: Collectible[]) {
  const visible = entries
    .slice()
    .sort((a, b) => Number(a.type === "normal") - Number(b.type === "normal"))
    .slice(0, 3)
    .map((entry) => entry.name);
  const remaining = entries.length - visible.length;
  return t("display.summary", { names: visible.join(", "), remaining });
}
