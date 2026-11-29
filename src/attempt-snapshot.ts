import type { Door, Progress, Setup } from "./domain";
import type { Pane } from "./navigation";

export type AttemptSetup = Setup & Pick<Progress, "weapon">;

interface AttemptView {
  pane: Pane;
  comparing: boolean;
  offered: string[];
  doors: Door[];
  runSearch: string;
  rarityBonus: number;
  purgeOffers: string[];
}

export function captureAttempt(progress: Progress, view: AttemptView) {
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
  } = progress;
  const {
    pane,
    comparing,
    offered,
    doors,
    runSearch,
    rarityBonus,
    purgeOffers,
  } = view;
  return {
    saved: {
      run: [...run],
      spentKeepsakes: [...spentKeepsakes],
      shop: shop && { ...shop, stock: [...shop.stock] },
      hammerEncounter,
      weapon,
      aspect,
      presence,
      cast,
      keepsake,
    },
    view: {
      pane,
      comparing,
      offered: [...offered],
      doors: [...doors],
      runSearch,
      rarityBonus,
      purgeOffers: [...purgeOffers],
    },
  };
}

export type AttemptSnapshot = ReturnType<typeof captureAttempt>;

export function restoreAttempt(
  progress: Progress,
  view: AttemptView,
  snapshot: AttemptSnapshot,
) {
  Object.assign(progress, snapshot.saved);
  Object.assign(view, snapshot.view);
}
