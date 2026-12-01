import { sigilOfTheDead, weapons } from "./catalog/index";
import {
  isGod,
  isWeapon,
  shopGods,
  shopOffers,
  trackedKeepsakes,
  weaponIds,
} from "./catalog/options";
import { settingOptions } from "./catalog/setting-options";
import type { Progress, Setting, ShopOffer } from "./domain";
import { byId, olympianCall } from "./planner/eligibility";

export const storageKey = "hades-checklist-v1";
const backupFormat = "hades-checklist";
const backupVersion = 1;

const defaults: Progress = {
  god: "Zeus",
  collected: [],
  collectedAt: {},
  run: [],
  spentKeepsakes: [],
  shop: null,
  sortOffers: false,
  aspect: "Other_Aspect",
  cast: "Infernal_Soul",
  presence: "Shadow_Presence",
  keepsake: "",
  weapon: "",
  hammerEncounter: false,
  catalogGod: "Zeus",
  godsLegacy: "0",
  darkForesight: "0",
  approvalProcess: "0",
};

function record(value: unknown): Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};
}

function isKnown(id: unknown, index: object): id is string {
  return typeof id === "string" && Object.hasOwn(index, id);
}

function ids(value: unknown, index: object) {
  return Array.isArray(value)
    ? [...new Set(value.filter((id) => isKnown(id, index)))]
    : [];
}

function isShopOffer(id: unknown): id is ShopOffer {
  return shopOffers.some((offer) => offer === id);
}

export function normalizeProgress(value: unknown): Progress {
  const saved = record(value);
  const god = isGod(saved.god) ? saved.god : defaults.god;
  const hammerEncounter = saved.hammerEncounter === true;
  const clean: Progress = {
    ...defaults,
    god,
    hammerEncounter,
    catalogGod:
      isGod(saved.catalogGod) ||
      saved.catalogGod === "Hammer" ||
      saved.catalogGod === "All"
        ? saved.catalogGod
        : hammerEncounter
          ? "Hammer"
          : god,
    collected: ids(saved.collected, byId),
    run: ids(saved.run, byId),
    spentKeepsakes: ids(saved.spentKeepsakes, trackedKeepsakes),
    sortOffers: saved.sortOffers === true,
  };

  const collectedAt = record(saved.collectedAt);
  clean.collectedAt = Object.fromEntries(
    clean.collected.flatMap((id) => {
      const time = collectedAt[id];
      return typeof time === "number" &&
        Number.isInteger(time) &&
        time >= 0 &&
        time <= 8.64e15
        ? [[id, time]]
        : [];
    }),
  );

  for (const key of Object.keys(settingOptions) as Setting[]) {
    const value = saved[key];
    if (
      key !== "weapon" &&
      typeof value === "string" &&
      settingOptions[key].includes(value)
    ) {
      clean[key] = value;
    }
  }
  if (clean.keepsake === sigilOfTheDead && olympianCall(new Set(clean.run)))
    clean.keepsake = "";
  clean.weapon = isWeapon(saved.weapon) ? saved.weapon : "";
  if (!clean.weapon && clean.aspect !== "Zagreus") {
    clean.weapon =
      weaponIds.find((id) => weapons[id].aspects.includes(clean.aspect)) ?? "";
  }
  if (clean.weapon && !weapons[clean.weapon].aspects.includes(clean.aspect))
    clean.aspect = "Other_Aspect";

  const shop = record(saved.shop);
  if (Array.isArray(shop.stock)) {
    const stock = [...new Set(shop.stock.filter(isShopOffer))];
    clean.shop = {
      stock,
      pending:
        isShopOffer(shop.pending) && stock.includes(shop.pending)
          ? shop.pending
          : "",
      revealed:
        isGod(shop.revealed) && shopGods.some((god) => god === shop.revealed)
          ? shop.revealed
          : "",
    };
  }

  return clean;
}

export function loadProgress(): { progress: Progress; available: boolean } {
  let json: string | null;
  try {
    json = localStorage.getItem(storageKey);
  } catch {
    return { progress: normalizeProgress(null), available: false };
  }
  try {
    return {
      progress: normalizeProgress(JSON.parse(json ?? "null")),
      available: true,
    };
  } catch {
    return { progress: normalizeProgress(null), available: true };
  }
}

export function storeProgress(progress: Progress) {
  try {
    localStorage.setItem(storageKey, JSON.stringify(progress));
    return true;
  } catch {
    return false;
  }
}

export function parseBackup(json: string): Progress {
  const backup = record(JSON.parse(json));
  if (backup.format !== backupFormat || backup.version !== backupVersion)
    throw new Error("Formato inválido");
  const progress = record(backup.state);
  const valid = (ids: unknown, index: object) =>
    Array.isArray(ids) && ids.every((id) => isKnown(id, index));
  if (
    !valid(progress.collected, byId) ||
    !valid(progress.run, byId) ||
    !valid(progress.spentKeepsakes, trackedKeepsakes)
  ) {
    throw new Error("Progresso inválido");
  }
  return normalizeProgress(progress);
}

export function exportProgress(progress: Progress) {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  const json = JSON.stringify(
    { format: backupFormat, version: backupVersion, state: progress },
    null,
    2,
  );
  const url = URL.createObjectURL(
    new Blob([json], { type: "application/json" }),
  );
  const link = document.createElement("a");
  link.href = url;
  link.download = `hades-checklist-progresso-${year}-${month}-${day}.json`;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
