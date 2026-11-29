import type { Door, RankedRoom, ShopOffer, TaskOptions } from "../domain";
import { rankHammers, rankRooms } from "./ranking";

export function rankRewards({
  choices,
  weapon,
  aspect,
  held,
  collected,
  modifiers,
}: TaskOptions<"rewards">): RankedRoom[] {
  const deityChoices = choices.filter((id) => id !== "Hammer");
  const ranked =
    deityChoices.length || !choices.length
      ? rankRooms({ choices: deityChoices, held, collected, modifiers })
      : [];
  if (!choices.includes("Hammer")) return ranked;

  const picks = rankHammers({ weapon, aspect, held, collected });
  const freshCount = picks.filter((pick) => pick.fresh).length;
  const best = picks[0];
  const score = freshCount ? 3 + (2 * freshCount) / picks.length : 0;
  return [
    ...ranked,
    {
      god: "Hammer" as const,
      best: best && { ...best, score, unlocks: [], advances: [] },
      freshCount,
      score,
    },
  ].sort((a, b) => b.score - a.score || b.freshCount - a.freshCount);
}

export function knownDoors(doors: Door[]) {
  const rewards = doors.filter((door) => door !== "Charon");
  // An unmarked room asks for general advice. A lone shop has no known reward.
  return doors.length && !rewards.length ? null : rewards;
}

export function knownStock(stock: ShopOffer[]) {
  const rewards = stock.filter((offer) => offer !== "Random");
  return rewards.length ? rewards : null;
}
