import { tick } from "svelte";
import { SvelteSet } from "svelte/reactivity";
import {
  blockedBySigil,
  byId,
  nameOf,
  olympianCall,
  withBoon,
} from "../planner.js";
import { sigilOfTheDead } from "./catalog/index.ts";
import type {
  Collectible,
  Door,
  Progress,
  Reward,
  Setting,
  Setup,
  Shop,
  ShopOffer,
  Weapon,
} from "./domain";
import { Planner } from "./planning";
import {
  isWeapon,
  loadProgress,
  storeProgress,
  trackedKeepsakes,
} from "./progress";

import { routes, runPanes, type Pane } from "./navigation";

export type DialogContent =
  | { kind: "detail"; entry: Collectible }
  | { kind: "offers" | "plan" | "forecast" | "settings" };

export type AttemptSetup = Setup & Pick<Progress, "weapon">;

interface AttemptSnapshot {
  saved: AttemptSetup &
    Pick<Progress, "run" | "spentKeepsakes" | "shop" | "hammerEncounter">;
  pane: Pane;
  comparing: boolean;
  offered: string[];
  doors: Door[];
  search: string;
  purgeOffers: string[];
}

export async function focus(id: string, preventScroll = false) {
  await tick();
  document.getElementById(id)?.focus({ preventScroll });
}

export class Checklist {
  private readonly initial = loadProgress();
  progress = $state<Progress>(this.initial.progress);
  storageAvailable = $state(this.initial.available);
  hash = $state(location.hash);
  pane = $state<Pane>(runPanes.rewards.id);
  dialog = $state<DialogContent | null>(null);
  doors = $state<Door[]>([]);
  offered = $state<string[]>([]);
  comparing = $state(false);
  resetNotice = $state(false);
  previous = $state<AttemptSnapshot>();
  runSearch = $state("");
  purgeOffers = $state<string[]>([]);
  notice = $state("");
  private noticeTimer: ReturnType<typeof setTimeout> | undefined;
  readonly planner = new Planner();

  inRun = $derived(this.hash === routes.run);
  inRoomPane = $derived(this.inRun && this.pane === runPanes.rewards.id);
  inShop = $derived(this.inRun && this.progress.shop !== null);
  selectedReward = $derived<Reward>(
    this.progress.hammerEncounter ? "Hammer" : this.progress.god,
  );
  encounter = $derived.by(() => {
    if (!this.inShop) return this.selectedReward;
    const shop = this.progress.shop;
    if (shop?.pending === "Random") return shop.revealed;
    return shop?.pending || "";
  });
  collected = $derived(new SvelteSet(this.progress.collected));
  held = $derived(
    new SvelteSet(
      [
        ...this.progress.run,
        this.progress.presence,
        this.progress.cast,
        this.progress.aspect,
        this.progress.keepsake,
        this.progress.weapon,
      ].filter(Boolean),
    ),
  );
  activeCall = $derived(olympianCall(this.held));
  hasSigil = $derived(this.progress.keepsake === sigilOfTheDead);
  sigilUnavailable = $derived(
    this.activeCall
      ? "Chamado ocupado por " + this.activeCall.name + "."
      : !this.hasSigil && this.progress.spentKeepsakes.includes(sigilOfTheDead)
        ? "Sigil of the Dead já foi retirado nesta tentativa."
        : "",
  );
  modifiers = $derived({
    godsLegacy: Number(this.progress.godsLegacy),
    approvalProcess: Number(this.progress.approvalProcess),
  });
  context = $derived({
    weapon: this.progress.weapon,
    aspect: this.progress.aspect,
    collected: this.collected,
    held: this.held,
    modifiers: this.modifiers,
  });

  save(keepResetNotice = false) {
    if (!keepResetNotice) {
      this.previous = undefined;
      this.resetNotice = false;
    }
    this.storageAvailable = storeProgress(this.progress);
  }

  importProgress(progress: Progress) {
    this.storageAvailable = storeProgress(progress);
    if (!this.storageAvailable) return false;
    this.progress = progress;
    this.previous = undefined;
    this.resetNotice = false;
    this.clearRoom();
    this.clearBuildInputs();
    this.notify("Progresso importado.");
    return true;
  }

  private clearRoom() {
    this.offered = [];
    this.comparing = false;
    this.doors = [];
  }

  private clearBuildInputs() {
    this.runSearch = "";
    this.purgeOffers = [];
  }

  notify(message: string) {
    this.notice = message;
    clearTimeout(this.noticeTimer);
    this.noticeTimer = setTimeout(() => {
      this.notice = "";
    }, 4100);
  }

  onHashChange(moveFocus: boolean) {
    this.hash = location.hash;
    if (this.hash === "#martelo") this.selectCatalog("Hammer", false);
    if (this.hash === "#bencaos" && this.progress.catalogGod === "Hammer")
      this.selectCatalog(this.progress.god, false);
    if (!moveFocus) return;
    if (this.inRun) void focus("open-run", true);
    else if (["#martelo", "#bencaos", "#catalog-heading"].includes(this.hash))
      void focus("catalog-heading");
    else void focus("back-home", true);
  }

  selectCatalog(id: Reward, adjustHash = true) {
    if (this.progress.catalogGod === id) return;
    this.progress.catalogGod = id;
    if (
      adjustHash &&
      ((this.hash === "#martelo" && id !== "Hammer") ||
        (this.hash === "#bencaos" && id === "Hammer"))
    ) {
      history.replaceState(null, "", routes.catalog);
      this.hash = location.hash;
    }
    this.storageAvailable = storeProgress(this.progress);
  }

  setCollected(id: string, checked: boolean) {
    this.progress.collected = checked
      ? [...this.progress.collected, id]
      : this.progress.collected.filter((item) => item !== id);
    this.save();
  }

  setEquipment(weapon: Weapon | "", aspect: string) {
    if (weapon !== this.progress.weapon) {
      this.progress.run = this.progress.run.filter((id) => {
        const entry = byId[id];
        return entry?.type !== "hammer" || entry.weapon === weapon;
      });
      this.offered = [];
    }
    this.progress.weapon = weapon;
    this.progress.aspect = aspect;
  }

  setSetting(key: Setting, value: string) {
    if (key === "weapon") {
      const weapon = isWeapon(value) ? value : "";
      this.setEquipment(weapon, weapon ? "Zagreus" : "Other_Aspect");
    } else if (key === "keepsake") {
      if (!this.setKeepsake(value)) return;
    } else this.progress[key] = value;
    this.save();
  }

  setDoor(id: Door, checked: boolean) {
    this.doors = checked
      ? [...this.doors, id]
      : this.doors.filter((door) => door !== id);
  }

  enterEncounter(reward: Reward) {
    this.comparing = true;
    this.offered = [];
    this.progress.hammerEncounter = reward === "Hammer";
    if (reward !== "Hammer") this.progress.god = reward;
    this.save();
  }

  enterRoom(reward: Reward) {
    this.doors = [];
    this.enterEncounter(reward);
    void focus(
      reward === "Hammer" && !this.progress.weapon
        ? "hammer-weapon"
        : "encounter-heading",
    );
  }

  enterShop() {
    this.clearRoom();
    this.progress.hammerEncounter = false;
    this.updateShop({ stock: [], pending: "", revealed: "" }, "shop-heading");
  }

  updateShop(shop: Shop | null, focusId: string) {
    this.progress.shop = shop;
    this.offered = [];
    this.save();
    void focus(focusId);
  }

  setStock(id: ShopOffer, checked: boolean) {
    const shop = this.progress.shop;
    if (!shop) return;
    shop.stock = checked
      ? [...shop.stock, id]
      : shop.stock.filter((item) => item !== id);
    this.save();
  }

  buy(id: ShopOffer) {
    const shop = this.progress.shop;
    if (shop)
      this.updateShop(
        { ...shop, pending: id, revealed: "" },
        id === "Random" ? "shop-reveal" : "encounter-heading",
      );
  }

  backToRoom() {
    const shop = this.progress.shop;
    if (this.inShop && shop) {
      this.updateShop({ ...shop, pending: "", revealed: "" }, "shop-heading");
    } else {
      this.comparing = false;
      void focus("doors-heading");
    }
  }

  private register(entry: Collectible, collect: boolean) {
    if (blockedBySigil(entry, this.held)) {
      this.notify(entry.name + " está indisponível com Hades’ Aid equipado.");
      return false;
    }
    if (entry.type === "hammer" && entry.weapon !== this.progress.weapon)
      this.setEquipment(entry.weapon, "Other_Aspect");
    const previous = this.progress.run;
    this.progress.run = [...withBoon(previous, entry)];
    if (collect && !this.collected.has(entry.id))
      this.progress.collected.push(entry.id);
    const removed = previous.find((id) => !this.progress.run.includes(id));
    this.notify(
      removed
        ? entry.name +
            " substituiu " +
            (nameOf(removed) ?? removed) +
            " nesta tentativa."
        : entry.name + " registrada na tentativa.",
    );
    return true;
  }

  pick(entry: Collectible) {
    if (!this.register(entry, true)) return;
    const shop = this.progress.shop;
    if (this.inShop && shop) {
      const stock = shop.stock.filter((id) => id !== shop.pending);
      this.updateShop({ stock, pending: "", revealed: "" }, "shop-heading");
    } else {
      this.clearRoom();
      this.save();
      void focus("doors-heading");
    }
  }

  toggleActive(entry: Collectible, focusSearch = true) {
    if (this.progress.run.includes(entry.id)) {
      this.progress.run = this.progress.run.filter((id) => id !== entry.id);
      this.notify(entry.name + " retirada da tentativa.");
    } else {
      if (!this.register(entry, false)) return;
      if (focusSearch) this.runSearch = "";
    }
    this.save();
    if (focusSearch) void focus("run-search");
  }

  markKeepsake(id: string, checked: boolean) {
    this.progress.spentKeepsakes = checked
      ? [...this.progress.spentKeepsakes, id]
      : this.progress.spentKeepsakes.filter((item) => item !== id);
    this.save();
  }

  private setKeepsake(id: string) {
    if (id === sigilOfTheDead && this.sigilUnavailable) {
      this.notify(this.sigilUnavailable);
      return false;
    }
    this.progress.keepsake = id;
    if (id === sigilOfTheDead) {
      this.offered = this.offered.filter((id) => {
        const boon = byId[id];
        return boon && !blockedBySigil(boon, this.held);
      });
    }
    return true;
  }

  swapKeepsake(id: string) {
    const current = this.progress.keepsake;
    const spent = this.progress.spentKeepsakes;
    if (current === id || spent.includes(id) || !this.setKeepsake(id)) return;
    if (Object.hasOwn(trackedKeepsakes, current) && !spent.includes(current))
      spent.push(current);
    this.save();
    void focus("keepsake-current");
  }

  newRun(setup: AttemptSetup) {
    const {
      run,
      spentKeepsakes,
      shop,
      hammerEncounter,
      weapon,
      aspect,
      presence,
      cast,
      keepsake,
    } = $state.snapshot(this.progress);
    this.previous = {
      saved: {
        run,
        spentKeepsakes,
        shop,
        hammerEncounter,
        weapon,
        aspect,
        presence,
        cast,
        keepsake,
      },
      pane: this.pane,
      comparing: this.comparing,
      offered: [...this.offered],
      doors: [...this.doors],
      search: this.runSearch,
      purgeOffers: [...this.purgeOffers],
    };
    this.clearRoom();
    this.clearBuildInputs();
    Object.assign(this.progress, setup, {
      run: [],
      spentKeepsakes: [],
      shop: null,
      hammerEncounter: false,
    });
    this.save(true);
    this.pane = runPanes.rewards.id;
    this.resetNotice = true;
    void focus("reset-status");
  }

  undoRun() {
    if (!this.previous) return;
    const { saved, pane, comparing, offered, doors, search, purgeOffers } =
      this.previous;
    Object.assign(this.progress, saved);
    this.pane = pane;
    this.offered = offered;
    this.comparing = comparing;
    this.doors = doors;
    this.runSearch = search;
    this.purgeOffers = purgeOffers;
    this.save();
    this.notify("Tentativa anterior restaurada.");
    void focus("new-run");
  }

  dispose() {
    clearTimeout(this.noticeTimer);
    this.planner.dispose();
  }
}
