import { boons, conditions, gods, hammerUpgrades, keepsakeGods, setupOptions, sigilOfTheDead, weapons } from "./catalog/index.ts";
import { byId, olympianCall } from "../planner.js";
import type { Collectible, God, Progress, Reward, RewardInfo, Setting, ShopOffer, Weapon } from "./domain";

export const storageKey = "hades-checklist-v1";
const backupFormat = "hades-checklist";
const backupVersion = 1;

export const godIds = Object.keys(gods) as God[];
export const rewardIds: Reward[] = [...godIds, "Hammer"];
export const shopGods = godIds.filter(god => god !== "Chaos");
export const shopOffers: ShopOffer[] = [...shopGods, "Hammer", "Random"];
export const weaponIds = Object.keys(weapons) as Weapon[];
export const trackedKeepsakes = { ...keepsakeGods, [sigilOfTheDead]: true };
export const totalEntries = boons.length + hammerUpgrades.length;
export const percent = new Intl.NumberFormat("pt-BR", { style: "percent", maximumFractionDigits: 1 });

export function reward(id: Reward): RewardInfo {
  return id === "Hammer" ? ["Daedalus Hammer", "Hammer", "#f2ca8c"] : gods[id];
}

export function isGod(id: unknown): id is God {
  return typeof id === "string" && Object.hasOwn(gods, id);
}

export function isWeapon(id: unknown): id is Weapon {
  return typeof id === "string" && Object.hasOwn(weapons, id);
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

interface Field {
  key: Setting;
  label: string;
  options: readonly string[];
  help: string;
  control?: "radio" | "slider";
}

interface SettingsGroup {
  heading: string;
  place: string;
  instructions?: string;
  fields: Field[];
}

const ranks = (max: number) => Array.from({ length: max + 1 }, (_, rank) => String(rank));
export const settings: SettingsGroup[] = [
  {
    heading: "Mirror of Night",
    place: "No quarto de Zagreus",
    instructions: "Selecione aqui o talento que aparece em cada linha do Espelho. Para trocar de lado no jogo, use o botão à esquerda da linha após desbloquear os talentos alternativos com Nyx.",
    fields: [
      { key: "presence", label: "1ª linha do Espelho", options: setupOptions.presence, control: "radio",
        help: "Shadow Presence aumenta o dano pelas costas. Fiery Presence aumenta o dano contra inimigos que ainda estão com a vida cheia." },
      { key: "cast", label: "6ª linha do Espelho · Cast", options: setupOptions.cast, control: "radio",
        help: "Infernal Soul aumenta a quantidade de Bloodstones. Com Stygian Soul, a munição do Cast se regenera com o tempo." }
    ]
  },
  {
    heading: "Courtyard", place: "No pátio de treino, onde fica Skelly",
    fields: [
      { key: "weapon", label: "Arma equipada", options: ["", ...weaponIds], control: "radio",
        help: "Selecione a arma para ver as melhorias do Daedalus Hammer disponíveis para ela." },
      { key: "aspect", label: "Weapon Aspect", options: ["Other_Aspect", ...new Set(Object.values(weapons).flatMap(weapon => weapon.aspects))], control: "radio",
        help: "Interaja de novo com a arma equipada para ver seus aspectos. Beowulf é do escudo e Hera é do arco." },
      { key: "keepsake", label: "Keepsake", options: setupOptions.keepsake,
        help: "Sigil of the Dead ocupa o espaço de Chamado com Hades’ Aid. Para uma lembrança fora da lista, selecione Outra ou nenhuma." }
    ]
  },
  {
    heading: "Probabilidades", place: "Espelho da Noite e Pacto de Punição",
    fields: [
      { key: "godsLegacy", label: "Gods’ Legacy", options: ranks(10), control: "slider",
        help: "Cada nível soma 1 ponto percentual à rolagem de Lendárias e Duplas elegíveis." },
      { key: "darkForesight", label: "Dark Foresight", options: ranks(10), control: "slider",
        help: "Cada nível soma 2 pontos percentuais ao alvo de recompensas de louro dourado." },
      { key: "approvalProcess", label: "Approval Process", options: ranks(2), control: "slider",
        help: "Cada nível bloqueia uma das três opções sorteadas." }
    ]
  }
];

export function aspectOptions(weapon: Progress["weapon"]) {
  return ["Other_Aspect", ...(weapon ? weapons[weapon].aspects : [])];
}

const defaults: Progress = {
  god: "Zeus", collected: [], run: [], spentKeepsakes: [], shop: null, sortOffers: false,
  aspect: "Other_Aspect", cast: "Infernal_Soul", presence: "Shadow_Presence", keepsake: "",
  weapon: "", hammerEncounter: false, catalogGod: "Zeus", godsLegacy: "0", darkForesight: "0", approvalProcess: "0"
};

function record(value: unknown): Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value)
    ? value as Record<string, unknown> : {};
}

function isKnown(id: unknown, index: object): id is string {
  return typeof id === "string" && Object.hasOwn(index, id);
}

function ids(value: unknown, index: object) {
  return Array.isArray(value) ? [...new Set(value.filter(id => isKnown(id, index)))] : [];
}

function isShopOffer(id: unknown): id is ShopOffer {
  return shopOffers.some(offer => offer === id);
}

export function normalizeProgress(value: unknown): Progress {
  const saved = record(value);
  const god = isGod(saved.god) ? saved.god : defaults.god;
  const hammerEncounter = saved.hammerEncounter === true;
  const clean: Progress = {
    ...defaults, god, hammerEncounter,
    catalogGod: isGod(saved.catalogGod) || saved.catalogGod === "Hammer" ? saved.catalogGod : hammerEncounter ? "Hammer" : god,
    collected: ids(saved.collected, byId),
    run: ids(saved.run, byId),
    spentKeepsakes: ids(saved.spentKeepsakes, trackedKeepsakes),
    sortOffers: saved.sortOffers === true
  };

  for (const { fields } of settings) {
    for (const { key, options } of fields) {
      const value = saved[key];
      if (key !== "weapon" && typeof value === "string" && options.includes(value)) clean[key] = value;
    }
  }
  if (clean.keepsake === sigilOfTheDead && olympianCall(new Set(clean.run))) clean.keepsake = "";
  clean.weapon = isWeapon(saved.weapon) ? saved.weapon : "";
  if (!clean.weapon && clean.aspect !== "Zagreus") {
    clean.weapon = weaponIds.find(id => weapons[id].aspects.includes(clean.aspect)) ?? "";
  }
  if (clean.weapon && !weapons[clean.weapon].aspects.includes(clean.aspect)) clean.aspect = "Other_Aspect";

  const shop = record(saved.shop);
  if (Array.isArray(shop.stock)) {
    const stock = [...new Set(shop.stock.filter(isShopOffer))];
    clean.shop = {
      stock,
      pending: isShopOffer(shop.pending) && stock.includes(shop.pending) ? shop.pending : "",
      revealed: isGod(shop.revealed) && shopGods.some(god => god === shop.revealed) ? shop.revealed : ""
    };
  }

  return clean;
}

export function loadProgress(): { progress: Progress; available: boolean } {
  let json: string | null;
  try { json = localStorage.getItem(storageKey); }
  catch { return { progress: normalizeProgress(null), available: false }; }
  try { return { progress: normalizeProgress(JSON.parse(json ?? "null")), available: true }; }
  catch { return { progress: normalizeProgress(null), available: true }; }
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
  if (backup.format !== backupFormat || backup.version !== backupVersion) throw new Error("Formato inválido");
  const progress = record(backup.state);
  const valid = (ids: unknown, index: object) => Array.isArray(ids) && ids.every(id => isKnown(id, index));
  if (!valid(progress.collected, byId) || !valid(progress.run, byId) || !valid(progress.spentKeepsakes, trackedKeepsakes)) {
    throw new Error("Progresso inválido");
  }
  return normalizeProgress(progress);
}

export function exportProgress(progress: Progress) {
  const json = JSON.stringify({ format: backupFormat, version: backupVersion, state: progress }, null, 2);
  const url = URL.createObjectURL(new Blob([json], { type: "application/json" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = "hades-checklist-progresso.json";
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
