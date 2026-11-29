import {
  boons,
  gods,
  hammerUpgrades,
  keepsakeGods,
  sigilOfTheDead,
} from "../catalog/index.ts";
import { compareEntryNames, compareRewardNames } from "../catalog/names";
import type { Forecast, God, Modifiers, Pick, Purge } from "../domain";
import type { Language } from "../locales/catalogs";
import {
  blockedBySigil,
  canAppear,
  distances,
  occupiedSlot,
  unmet,
  withBoon,
} from "./eligibility";
import {
  averageOlympianOffer,
  estimateOffer,
  isPriorityCore,
  targetChance,
} from "./forecast";
import { shortestRoutes } from "./routes";

type Collection = {
  held: ReadonlySet<string>;
  collected: ReadonlySet<string>;
  language?: Language;
};

function compareBoonPriority(a: Pick, b: Pick) {
  // Equal scores can differ slightly because their contributions are fractions.
  return (
    Math.round((b.score ?? 0) * 1e8) - Math.round((a.score ?? 0) * 1e8) ||
    (a.needsSwap?.length ?? 0) - (b.needsSwap?.length ?? 0) ||
    Number(b.fresh) - Number(a.fresh)
  );
}

function compareHammerPriority(a: Pick, b: Pick) {
  return Number(b.fresh) - Number(a.fresh) || a.loses.length - b.loses.length;
}

export function groupPicksByPriority(ranked: Pick[]) {
  const groups: Pick[][] = [];
  for (const pick of ranked) {
    const group = groups.at(-1);
    const compare =
      pick.boon.type === "hammer" ? compareHammerPriority : compareBoonPriority;
    if (group && compare(group[0]!, pick) === 0) group.push(pick);
    else groups.push([pick]);
  }
  return groups;
}

export function rankBoons({
  god,
  language,
  held,
  collected,
  offered,
  forecastGod,
  modifiers,
  target,
  automaticForecast,
  forecast = forecastGod &&
    estimateOffer(forecastGod, held, collected, modifiers),
}: Collection & {
  god?: God;
  offered: string[];
  forecastGod?: God;
  modifiers?: Modifiers;
  target?: string;
  automaticForecast?: boolean;
  forecast?: Forecast;
}) {
  const before = distances(held);
  const pending = boons.filter(
    (boon) => !collected.has(boon.id) && !held.has(boon.id),
  );
  const visible = offered.length ? new Set(offered) : null;
  const openRoutes = new Map<string, boolean>();
  const routeOptions = { preserveSlots: true, firstMatch: true };
  const baseline =
    automaticForecast && !forecastGod
      ? averageOlympianOffer(held, collected, modifiers)
      : undefined;

  return boons
    .filter(
      (boon) =>
        (!god || boon.gods.includes(god)) &&
        (visible
          ? visible.has(boon.id) && !blockedBySigil(boon, held)
          : !held.has(boon.id) &&
            canAppear(boon, held) &&
            (!occupiedSlot(boon, held) || isPriorityCore(boon))),
    )
    .map((boon) => {
      const next = withBoon(held, boon);
      const after = distances(next);
      const unlocks = [];
      const advances = [];
      const loses = [];
      const delays = [];
      const blockedPaths = [];
      const fresh = !collected.has(boon.id);
      const special = boon.type !== "normal";
      let score = fresh ? (special ? 8 : 3) : 0;

      for (const target of pending) {
        if (target.id === boon.id) continue;
        const from = before(target);
        const to = after(target);
        const weight = target.type === "normal" ? 1 : 3;
        if (to < from) {
          if (to === 0) unlocks.push(target);
          else advances.push(target);
          score += weight / (to + 1);
        } else if (to > from) {
          if (from === 0) loses.push(target);
          else if (Number.isFinite(to)) delays.push(target);
          else blockedPaths.push(target);
          score -= weight / (from + 1);
        }
      }
      const replaces = occupiedSlot(boon, held);
      const needsSwap =
        visible && boon.slot && !replaces && !held.has(boon.id)
          ? pending.filter((target) => {
              if (!target.requires.length || canAppear(target, next))
                return false;
              if (!openRoutes.has(target.id)) {
                openRoutes.set(
                  target.id,
                  shortestRoutes(target, held, routeOptions).length > 0,
                );
              }
              return (
                openRoutes.get(target.id) &&
                !shortestRoutes(target, next, routeOptions).length
              );
            })
          : [];
      let nextOffer;
      let futureOffer;
      if (forecastGod && forecast) {
        nextOffer = estimateOffer(
          forecastGod,
          next,
          new Set([
            ...collected,
            boon.id,
          ]),
          modifiers,
        );
        // A future offer is worth less than collecting an inédita on the current screen.
        const freshDelta = nextOffer.chance - forecast.chance;
        const coreDelta = nextOffer.coreChance - forecast.coreChance;
        score += target
          ? 1.25 * freshDelta +
            0.25 * coreDelta +
            targetChance(nextOffer, target) -
            targetChance(forecast, target)
          : 2 * freshDelta + 0.5 * coreDelta;
      } else if (baseline) {
        futureOffer = averageOlympianOffer(
          next,
          new Set([
            ...collected,
            boon.id,
          ]),
          modifiers,
        );
        score +=
          2 * (futureOffer.chance - baseline.chance) +
          2 * (futureOffer.specialChance - baseline.specialChance);
      }
      return {
        boon,
        score,
        fresh,
        unlocks,
        advances,
        loses,
        delays,
        blockedPaths,
        replaces,
        needsSwap,
        nextOffer,
        futureOffer,
      };
    })
    .sort(
      (a, b) =>
        compareBoonPriority(a, b) ||
        compareEntryNames(a.boon, b.boon, language),
    );
}

export function rankRooms({
  choices,
  language,
  held,
  collected,
  modifiers,
}: Collection & { choices: God[]; modifiers?: Modifiers }) {
  const available = choices.length ? choices : (Object.keys(gods) as God[]);
  const ranked = rankBoons({
    god: available.length === 1 ? available[0] : undefined,
    held,
    collected,
    offered: [],
    language,
  });
  return available
    .map((god) => {
      const eligible = ranked.filter(({ boon }) => boon.gods.includes(god));
      const [
        best,
        ...other
      ] = eligible;
      const forecast = estimateOffer(god, held, collected, modifiers);
      const freshCount = forecast.fresh;
      // Give an advantage to doors with multiple useful offers if the best pick is absent.
      const alternatives = other
        .slice(0, 2)
        .reduce((sum, pick) => sum + Math.max(0, pick.score), 0);
      const score =
        (best?.score ?? 0) + alternatives * 0.35 + 3 * forecast.chance;
      return { god, best, freshCount, score, forecast };
    })
    .sort(
      (a, b) =>
        b.score - a.score ||
        b.freshCount - a.freshCount ||
        compareRewardNames(a.god, b.god, language),
    );
}

export function comparePurgePriority(a: Purge, b: Purge) {
  return (
    Math.round(a.cost * 1e8) - Math.round(b.cost * 1e8) ||
    a.activeDependencies.length - b.activeDependencies.length
  );
}

export function rankPurges({ held, collected, language }: Collection) {
  const active = boons.filter((boon) => held.has(boon.id));
  const pending = boons.filter(
    (boon) => !held.has(boon.id) && !collected.has(boon.id),
  );
  const before = distances(held);

  return active
    .filter(
      (boon) =>
        !boon.consumable &&
        boon.sellable !== false &&
        !boon.gods.includes("Chaos"),
    )
    .map((boon) => {
      const next = new Set(held);
      next.delete(boon.id);
      const after = distances(next);
      const affected = [];
      let cost = 0;

      for (const target of pending) {
        const from = before(target);
        if (after(target) <= from) continue;
        affected.push(target);
        cost += (target.type === "normal" ? 1 : 3) / (from + 1);
      }

      const activeDependencies = active.filter(
        (target) =>
          target !== boon &&
          canAppear(target, held) &&
          unmet(target, next).some((group) => group.missing),
      );
      return { boon, affected, activeDependencies, cost };
    })
    .sort(
      (a, b) =>
        comparePurgePriority(a, b) ||
        compareEntryNames(a.boon, b.boon, language),
    );
}

export function rankHammers({
  weapon,
  aspect,
  held,
  collected,
  language,
  offered = [],
}: Collection & { weapon: string; aspect: string; offered?: string[] }) {
  const current = new Set([
    ...held,
    aspect,
  ]);
  const upgrades = hammerUpgrades.filter(
    (upgrade) => upgrade.weapon === weapon,
  );
  const possible = upgrades.filter(
    (upgrade) => !held.has(upgrade.id) && canAppear(upgrade, current),
  );
  const missing = possible.filter((upgrade) => !collected.has(upgrade.id));
  const candidates = offered.length
    ? upgrades.filter((upgrade) => offered.includes(upgrade.id))
    : possible;
  return candidates
    .map((boon) => {
      const next = withBoon(current, boon);
      const loses = missing.filter(
        (target) => target !== boon && !canAppear(target, next),
      );
      return { boon, fresh: !collected.has(boon.id), loses };
    })
    .sort(
      (a, b) =>
        compareHammerPriority(a, b) ||
        compareEntryNames(a.boon, b.boon, language),
    );
}

export function rankKeepsakeSwaps({
  held,
  collected,
  current,
  spent,
  modifiers,
  language,
}: Collection & {
  current: string;
  spent: ReadonlySet<string>;
  modifiers?: Modifiers;
}) {
  const withoutCurrent = new Set(held);
  withoutCurrent.delete(current);
  const available = Object.entries(keepsakeGods).filter(
    ([id]) => id !== current && !spent.has(id),
  );
  if (!available.length) return [];
  return available
    .map(
      ([
        id,
        god,
      ]) => {
        const room = rankRooms({
          choices: [god!],
          held: new Set([
            ...withoutCurrent,
            id,
          ]),
          collected,
          modifiers,
          language,
        })[0]!;
        return { ...room, keepsake: id };
      },
    )
    .filter((room) => room.score > 0)
    .sort(
      (a, b) =>
        b.score - a.score ||
        b.freshCount - a.freshCount ||
        compareRewardNames(a.god, b.god, language),
    );
}

export function compareSigil({
  held,
  collected,
  current,
}: Collection & { current: string }) {
  const withSigil = new Set(held);
  withSigil.delete(current);
  withSigil.add(sigilOfTheDead);
  const before = distances(held);
  const after = distances(withSigil);
  const unlocks = [];
  const blocked = [];

  for (const boon of boons) {
    if (held.has(boon.id) || collected.has(boon.id)) continue;
    const from = before(boon);
    const to = after(boon);
    if (to === 0 && from > 0) unlocks.push(boon);
    if (!Number.isFinite(to) && Number.isFinite(from)) blocked.push(boon);
  }
  return { unlocks, blocked };
}
