import type { Collectible, God, Reward, RewardInfo } from "../domain";
import { getLanguage, t, type MessageKey } from "../i18n";
import { translatedCatalogName } from "../locales/catalogs";
import { nameOf } from "../planner/eligibility";
import {
  boons,
  gods,
  hammerUpgrades,
  keepsakeGods,
  sigilOfTheDead,
  weapons,
} from "./index";
import { compareEntryNames, rewardNameKey } from "./names";
import { isWeapon } from "./options";

export const allUnlocks: Collectible[] = [
  ...boons,
  ...hammerUpgrades,
];
export const totalEntries = allUnlocks.length;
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

export function reward(id: Reward): RewardInfo {
  if (id === "Hammer")
    return [
      t(rewardNameKey(id)),
      "Hammer",
      themedRewardColor("#f2ca8c"),
    ];
  const [
    ,
    icon,
    accent,
  ] = gods[id];
  return [
    t(rewardNameKey(id)),
    icon,
    themedRewardColor(accent),
  ];
}

function themedRewardColor(accent: string) {
  return `color-mix(in oklab, ${accent} var(--god-color-strength), var(--god-ink))`;
}

const keepsakePatrons: Readonly<Record<string, God | undefined>> = {
  ...keepsakeGods,
  Cosmic_Egg: "Chaos",
  Lambent_Plume: "Hermes",
};

export function keepsakeColor(id: string) {
  if (id === sigilOfTheDead) return themedRewardColor("#f47779");
  const patron = keepsakePatrons[id];
  return patron ? themedRewardColor(gods[patron][2]) : undefined;
}

export function localizedNameOf(id: string) {
  return (
    translatedCatalogName(getLanguage(), id) ??
    (isWeapon(id) ? weapons[id].name : nameOf(id))
  );
}

export function entryName(entry: Collectible) {
  return localizedNameOf(entry.id) ?? entry.name;
}

export function equipmentName(id: string) {
  if (id === "Other_Aspect") return t("equipment.otherAspect");
  return localizedNameOf(id) ?? t("equipment.otherOrNone");
}

export function shortAspectName(id: string) {
  return (
    translatedCatalogName(getLanguage(), `aspect.short.${id}`) ??
    equipmentName(id)
  );
}

export function godNames(entry: Collectible) {
  return entry.type === "hammer"
    ? equipmentName(entry.weapon)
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
    entryName(entry) +
      " " +
      entry.name +
      " " +
      godNames(entry) +
      " " +
      (entry.type === "hammer" ? "" : entry.gods.join(" ")),
  ).includes(searchable(query));
}

export function byName(a: Collectible, b: Collectible) {
  return compareEntryNames(a, b, getLanguage());
}

export function summarize(entries: Collectible[]) {
  const visible = entries
    .slice()
    .sort((a, b) => Number(a.type === "normal") - Number(b.type === "normal"))
    .slice(0, 3)
    .map(entryName);
  const remaining = entries.length - visible.length;
  return t("display.summary", { names: visible.join(", "), remaining });
}
