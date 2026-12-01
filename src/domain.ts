import type { Language } from "./locales/catalogs";

export type God =
  | "Aphrodite"
  | "Ares"
  | "Artemis"
  | "Athena"
  | "Demeter"
  | "Dionysus"
  | "Hermes"
  | "Poseidon"
  | "Zeus"
  | "Chaos";
export type Weapon = "Sword" | "Spear" | "Shield" | "Bow" | "Fists" | "Rail";
export type Reward = God | "Hammer";
export type CatalogSelection = Reward | "All";
export type ShopOffer = Reward | "Random";
export type Door = Reward | "Charon";
export type Slot = "Attack" | "Special" | "Cast" | "Dash" | "Call";
export type RewardInfo = readonly [
  name: string,
  icon: string,
  accent: string,
];

export interface Requirement {
  count: number;
  choices: string[];
}

interface Entry {
  id: string;
  name: string;
  requires: Requirement[];
  blocks?: string[];
  note?: "boonNotes.hugeCatch" | "boonNotes.defiance";
  slot?: Slot;
}

export interface Boon extends Entry {
  sellable?: boolean;
  consumable?: boolean;
  type: "normal" | "legendary" | "duo";
  gods: God[];
}

export interface HammerUpgrade extends Entry {
  type: "hammer";
  weapon: Weapon;
  blocks: string[];
}

export type Collectible = Boon | HammerUpgrade;

export interface Setup {
  presence: string;
  cast: string;
  aspect: string;
  keepsake: string;
}

export interface Shop {
  stock: ShopOffer[];
  pending: ShopOffer | "";
  revealed: God | "";
}

export interface Progress extends Setup {
  god: God;
  collected: string[];
  collectedAt: Partial<Record<string, number>>;
  run: string[];
  spentKeepsakes: string[];
  shop: Shop | null;
  sortOffers: boolean;
  weapon: Weapon | "";
  hammerEncounter: boolean;
  catalogGod: CatalogSelection;
  godsLegacy: string;
  darkForesight: string;
  approvalProcess: string;
}

export type Setting =
  keyof Setup | "weapon" | "godsLegacy" | "darkForesight" | "approvalProcess";

export interface Modifiers {
  godsLegacy?: number;
  approvalProcess?: number;
  rarityBonus?: number;
  trial?: boolean;
}

export interface Forecast {
  options: number;
  eligible: number;
  fresh: number;
  chance: number;
  coreChance: number;
  specialChance: number;
  targets: { boon: Boon; chance: number }[];
}

export interface Pick {
  boon: Collectible;
  fresh: boolean;
  loses: Collectible[];
  score?: number;
  unlocks?: Boon[];
  advances?: Boon[];
  delays?: Boon[];
  blockedPaths?: Boon[];
  replaces?: Collectible;
  needsSwap?: Boon[];
  nextOffer?: Forecast;
  futureOffer?: { chance: number; specialChance: number };
}

export interface RankedRoom {
  god: Reward;
  best?: Pick;
  freshCount: number;
  score: number;
  forecast?: Forecast;
}

export interface RankedKeepsake extends RankedRoom {
  god: God;
  keepsake: string;
}

export interface Purge {
  boon: Boon;
  affected: Boon[];
  activeDependencies: Boon[];
  cost: number;
}

export interface OpeningRoute {
  target: Boon;
  steps: Collectible[];
}

export interface Opening {
  opening: Boon;
  routes: OpeningRoute[];
}

export interface PlanningContext {
  language?: Language;
  weapon: Progress["weapon"];
  aspect: string;
  held: ReadonlySet<string>;
  collected: ReadonlySet<string>;
  modifiers: Modifiers;
}

interface Tasks {
  encounter: {
    options: {
      god: Reward;
      forecastGod?: God;
      offered: string[];
      target: string;
    };
    result: { ranked: Pick[]; forecast?: Forecast };
  };
  rewards: { options: { choices: Reward[] }; result: RankedRoom[] };
  keepsakes: {
    options: { current: string; spent: ReadonlySet<string> };
    result: RankedKeepsake[];
  };
}

export type Task = keyof Tasks;
export type TaskOptions<K extends Task> = PlanningContext & Tasks[K]["options"];
export type TaskResult<K extends Task> = Tasks[K]["result"];
export type PlanningJob = {
  [K in Task]: { task: K; options: TaskOptions<K> };
}[Task];
export type WorkerRequest = PlanningJob & { id: number };
export type WorkerReply = { id: number } & (
  { result: TaskResult<Task> } | { error: string }
);
