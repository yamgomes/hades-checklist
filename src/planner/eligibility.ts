import {
  boons,
  conditions,
  hammerUpgrades,
  sigilOfTheDead,
} from "../catalog/index.ts";
import type { Collectible } from "../domain";

export const byId: Readonly<Record<string, Collectible | undefined>> =
  Object.fromEntries(
    [
      ...boons,
      ...hammerUpgrades,
    ].map((entry) => [
      entry.id,
      entry,
    ]),
  );
export const nameOf = (id: string) => byId[id]?.name ?? conditions[id];
const olympianCalls = boons.filter((boon) => boon.slot === "Call");
export function olympianCall(active: ReadonlySet<string>) {
  return olympianCalls.find((boon) => active.has(boon.id));
}

export function blockedBySigil(boon: Collectible, held: ReadonlySet<string>) {
  return (
    held.has(sigilOfTheDead) &&
    (boon.slot === "Call" || Boolean(boon.blocks?.includes(sigilOfTheDead)))
  );
}

export function occupiedSlot(boon: Collectible, held: ReadonlySet<string>) {
  if (!boon.slot) return undefined;
  for (const id of held) {
    const active = byId[id];
    if (id !== boon.id && active?.slot === boon.slot) return active;
  }
}

export function withBoon(held: Iterable<string>, boon: Collectible) {
  const next = new Set(held);
  if (boon.slot) {
    for (const id of held) {
      if (byId[id]?.slot === boon.slot) next.delete(id);
    }
  }
  next.add(boon.id);
  return next;
}

export function unmet(boon: Collectible, held: ReadonlySet<string>) {
  return boon.requires.map((group) => ({
    ...group,
    missing: Math.max(
      0,
      group.count - group.choices.filter((id) => held.has(id)).length,
    ),
  }));
}

export function blocked(boon: Collectible, held: ReadonlySet<string>) {
  const conflicts = (boon.blocks ?? []).filter((id) => held.has(id));
  if (blockedBySigil(boon, held) && !conflicts.includes(sigilOfTheDead))
    conflicts.push(sigilOfTheDead);
  return conflicts;
}

export function canAppear(boon: Collectible, held: ReadonlySet<string>) {
  return (
    !blocked(boon, held).length &&
    unmet(boon, held).every((group) => !group.missing)
  );
}

// Distance is an estimate in additional picks. Mutually exclusive conditions
// such as a different aspect are fixed for the current attempt.
export function distances(held: ReadonlySet<string>) {
  const cache = new Map<string, number>();

  function distance(boon: Collectible): number {
    const cached = cache.get(boon.id);
    if (cached !== undefined) return cached;
    cache.set(boon.id, Infinity);
    if (blocked(boon, held).length) return Infinity;

    let total = 0;
    for (const group of unmet(boon, held)) {
      if (!group.missing) continue;
      const costs = group.choices
        .filter((id) => !held.has(id))
        .map((id) => (byId[id] ? 1 + distance(byId[id]) : Infinity))
        .sort((a, b) => a - b);
      if (costs.length < group.missing) return Infinity;
      total += costs
        .slice(0, group.missing)
        .reduce((sum, cost) => sum + cost, 0);
    }

    cache.set(boon.id, total);
    return total;
  }

  return distance;
}
