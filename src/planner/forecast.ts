import { boons, gods, keepsakeGods } from "../catalog/index.ts";
import type { Boon, Forecast, God, Modifiers } from "../domain";
import { canAppear, occupiedSlot } from "./eligibility";

const regularOlympians = (Object.keys(gods) as God[]).filter(
  (god) => god !== "Chaos" && god !== "Hermes",
);

const standardOfferSize = 3;
const baseSwapChance = 0.1;
const darkForesightPointsPerRank = 2;
const priorityLinked = new Set([
  "Static_Discharge",
  "Hunters_Mark",
  "Blinding_Flash",
  "Razor_Shoals",
]);

export function godsLegacyBonus(rank: number) {
  return rank / 100;
}

export function darkForesightBonus(rank: number) {
  return (darkForesightPointsPerRank * rank) / 100;
}

export function goldLaurelTarget(rank = 0) {
  return (55 + darkForesightPointsPerRank * rank) / 100;
}

export function isPriorityCore(boon: Boon) {
  // Calls and these two Cast variants are WeaponUpgrades but absent from PriorityUpgrades.
  return (
    boon.slot &&
    boon.slot !== "Call" &&
    ![
      "Flood_Flare",
      "Trippy_Flare",
    ].includes(boon.id)
  );
}

// Probability of missing every target over uniform draws without replacement.
function missChance(total: number, targets: number, draws: number) {
  let chance = 1;
  for (let index = 0; index < Math.min(total, draws); index++) {
    if (total - targets <= index) return 0;
    chance *= (total - targets - index) / (total - index);
  }
  return chance;
}

function change(counts: number[], group: number, amount: number) {
  const next = counts.slice();
  next[group] = (next[group] ?? 0) + amount;
  return next;
}

// Each outcome records how many options were drawn from each group. Boons in
// the same group are interchangeable until we count missing entries or a target.
function offerOutcomes(
  totals: number[],
  reserved: number,
  specialRoll: number,
  visibleOptions: number,
) {
  const outcomes = new Map<string, { counts: number[]; weight: number }>();
  const [
    core,
    common,
    special,
    linked,
    swaps,
  ] = [
    0,
    1,
    2,
    3,
    4,
  ] as const;

  function show(counts: number[], slots: number, weight: number): void {
    if (slots > visibleOptions) {
      counts.forEach((count, group) => {
        if (count)
          show(change(counts, group, -1), slots - 1, (weight * count) / slots);
      });
      return;
    }
    const key = counts.join(",");
    const previous = outcomes.get(key)?.weight ?? 0;
    outcomes.set(key, { counts, weight: previous + weight });
  }

  function fill(counts: number[], slots: number, weight: number): void {
    if (slots === standardOfferSize) return show(counts, slots, weight);
    const remaining = totals.map(
      (total, group) => total - (counts[group] ?? 0),
    );
    const ordinary =
      (remaining[core] ?? 0) +
      (remaining[common] ?? 0) +
      (remaining[linked] ?? 0);
    if (!ordinary && !remaining[special]) return show(counts, slots, weight);

    const roll = remaining[special] ? (ordinary ? specialRoll : 1) : 0;
    if (roll) fill(change(counts, special, 1), slots + 1, weight * roll);
    if (roll < 1) {
      for (const group of [
        core,
        common,
        linked,
      ]) {
        if (remaining[group]) {
          fill(
            change(counts, group, 1),
            slots + 1,
            (weight * (1 - roll) * remaining[group]) / ordinary,
          );
        }
      }
    }
  }

  function reserveLinked(
    counts: number[],
    slots: number,
    weight: number,
  ): void {
    if (totals[linked] && slots < standardOfferSize) {
      fill(change(counts, linked, 1), slots + 1, weight / 2);
      fill(counts, slots, weight / 2);
    } else fill(counts, slots, weight);
  }

  const swapChance = totals[swaps] ? baseSwapChance : 0;
  reserveLinked(
    [
      reserved,
      0,
      0,
      0,
      0,
    ],
    reserved,
    1 - swapChance,
  );
  if (swapChance)
    reserveLinked(
      [
        0,
        0,
        0,
        0,
        1,
      ],
      1,
      swapChance,
    );
  return [...outcomes.values()];
}

export function estimateOffer(
  god: God,
  held: ReadonlySet<string>,
  collected: ReadonlySet<string>,
  {
    godsLegacy = 0,
    approvalProcess = 0,
    rarityBonus = 0,
    trial = false,
  }: Modifiers = {},
) {
  const eligible = boons.filter(
    (boon) =>
      boon.gods.includes(god) &&
      (!trial || boon.type !== "duo") &&
      canAppear(boon, held),
  );
  const pool = eligible.filter(
    (boon) => !held.has(boon.id) && !occupiedSlot(boon, held),
  );
  const core = pool.filter(isPriorityCore);
  const priorityOccupied = eligible.some(
    (boon) =>
      isPriorityCore(boon) && (held.has(boon.id) || occupiedSlot(boon, held)),
  );
  const reserved = Math.min(
    core.length,
    priorityOccupied ? 1 : standardOfferSize,
  );
  const swaps = eligible.filter(
    (boon) =>
      isPriorityCore(boon) && !held.has(boon.id) && occupiedSlot(boon, held),
  );
  const isSpecial = (boon: Boon) =>
    boon.type === "duo" || boon.type === "legendary";
  const linked = pool.filter((boon) => priorityLinked.has(boon.id));
  const special = god === "Chaos" ? [] : pool.filter(isSpecial);
  const ordinary = pool.filter(
    (boon) =>
      !core.includes(boon) && !special.includes(boon) && !linked.includes(boon),
  );
  const groups = [
    core,
    ordinary,
    special,
    linked,
    swaps,
  ];
  const totals = groups.map((group) => group.length);
  const keepsakeBonus = Object.entries(keepsakeGods).some(
    ([
      id,
      owner,
    ]) => owner === god && held.has(id),
  )
    ? 0.1
    : 0;
  const specialRoll = Math.min(
    1,
    (god === "Hermes" ? 0.01 : 0.12) +
      godsLegacyBonus(godsLegacy) +
      rarityBonus / 100 +
      keepsakeBonus,
  );
  const options = standardOfferSize - approvalProcess;
  const outcomes = offerOutcomes(totals, reserved, specialRoll, options);

  const fresh = (boon: Boon) => !collected.has(boon.id);
  function appearanceChance(matches: (boon: Boon) => boolean) {
    const hits = groups.map((group) => group.filter(matches).length);
    const chance = outcomes.reduce(
      (sum, { counts, weight }) =>
        sum +
        weight *
          (1 -
            counts.reduce(
              (miss, count, group) =>
                miss * missChance(totals[group] ?? 0, hits[group] ?? 0, count),
              1,
            )),
      0,
    );
    return Math.min(chance, 1);
  }

  return {
    options,
    eligible: pool.length,
    fresh: pool.filter(fresh).length,
    chance: appearanceChance(fresh),
    coreChance: appearanceChance((boon) => Boolean(boon.slot) && fresh(boon)),
    specialChance: appearanceChance((boon) => isSpecial(boon) && fresh(boon)),
    targets: groups.flatMap((boonsInGroup, group) => {
      const size = boonsInGroup.length;
      if (!size) return [];
      const chance = outcomes.reduce(
        (sum, { counts, weight }) =>
          sum + (weight * (counts[group] ?? 0)) / size,
        0,
      );
      return boonsInGroup.filter(fresh).map((boon) => ({ boon, chance }));
    }),
  };
}

export function targetChance(forecast: Forecast, target: string) {
  return forecast.targets.find(({ boon }) => boon.id === target)?.chance ?? 0;
}

export function averageOlympianOffer(
  held: ReadonlySet<string>,
  collected: ReadonlySet<string>,
  { godsLegacy, approvalProcess }: Modifiers = {},
) {
  let chance = 0;
  let specialChance = 0;
  for (const god of regularOlympians) {
    const offer = estimateOffer(god, held, collected, {
      godsLegacy,
      approvalProcess,
    });
    chance += offer.chance;
    specialChance += offer.specialChance;
  }
  return {
    chance: chance / regularOlympians.length,
    specialChance: specialChance / regularOlympians.length,
  };
}
