import { boons, conditions, gods, hammerUpgrades, keepsakeGods, setupOptions, sigilOfTheDead, weapons } from "./src/catalog/index.ts";

export const byId = Object.fromEntries([...boons, ...hammerUpgrades].map(entry => [entry.id, entry]));
export const nameOf = id => byId[id]?.name ?? conditions[id];
const olympianCalls = boons.filter(boon => boon.slot === "Call");
const regularOlympians = Object.keys(gods).filter(god => god !== "Chaos" && god !== "Hermes");

export function olympianCall(active) {
  return olympianCalls.find(boon => active.has(boon.id));
}

export function blockedBySigil(boon, held) {
  return held.has(sigilOfTheDead) && (boon.slot === "Call" || Boolean(boon.blocks?.includes(sigilOfTheDead)));
}

function compareBoonPriority(a, b) {
  // Equal scores can differ slightly because their contributions are fractions.
  return Math.round(b.score * 1e8) - Math.round(a.score * 1e8) ||
    a.needsSwap.length - b.needsSwap.length || Number(b.fresh) - Number(a.fresh);
}

function compareHammerPriority(a, b) {
  return Number(b.fresh) - Number(a.fresh) || a.loses.length - b.loses.length;
}

export function groupPicksByPriority(ranked) {
  const groups = [];
  for (const pick of ranked) {
    const group = groups.at(-1);
    const compare = pick.boon.type === "hammer" ? compareHammerPriority : compareBoonPriority;
    if (group && compare(group[0], pick) === 0) group.push(pick);
    else groups.push([pick]);
  }
  return groups;
}

function occupiedSlot(boon, held) {
  if (!boon.slot) return undefined;
  for (const id of held) {
    const active = byId[id];
    if (id !== boon.id && active?.slot === boon.slot) return active;
  }
}

export function withBoon(held, boon) {
  const next = new Set(held);
  if (boon.slot) {
    for (const id of held) {
      if (byId[id]?.slot === boon.slot) next.delete(id);
    }
  }
  next.add(boon.id);
  return next;
}

export function unmet(boon, held) {
  return boon.requires.map(group => ({
    ...group,
    missing: Math.max(0, group.count - group.choices.filter(id => held.has(id)).length)
  }));
}

export function blocked(boon, held) {
  const conflicts = (boon.blocks ?? []).filter(id => held.has(id));
  if (blockedBySigil(boon, held) && !conflicts.includes(sigilOfTheDead)) conflicts.push(sigilOfTheDead);
  return conflicts;
}

export function canAppear(boon, held) {
  return !blocked(boon, held).length && unmet(boon, held).every(group => !group.missing);
}

// Distance is an estimate in additional picks. Mutually exclusive conditions
// such as a different aspect are fixed for the current attempt.
function distances(held) {
  const cache = new Map();

  function distance(boon) {
    if (cache.has(boon.id)) return cache.get(boon.id);
    cache.set(boon.id, Infinity);
    if (blocked(boon, held).length) return Infinity;

    let total = 0;
    for (const group of unmet(boon, held)) {
      if (!group.missing) continue;
      const costs = group.choices
        .filter(id => !held.has(id))
        .map(id => byId[id] ? 1 + distance(byId[id]) : Infinity)
        .sort((a, b) => a - b);
      if (costs.length < group.missing) return Infinity;
      total += costs.slice(0, group.missing).reduce((sum, cost) => sum + cost, 0);
    }

    cache.set(boon.id, total);
    return total;
  }

  return distance;
}

const standardOfferSize = 3;
const baseSwapChance = 0.10;
const priorityLinked = new Set(["Static_Discharge", "Hunters_Mark", "Blinding_Flash", "Razor_Shoals"]);

export function goldLaurelTarget(rank = 0) {
  return (55 + 2 * rank) / 100;
}

function isPriorityCore(boon) {
  // Calls and these two Cast variants are WeaponUpgrades but absent from PriorityUpgrades.
  return boon.slot && boon.slot !== "Call" &&
    !["Flood_Flare", "Trippy_Flare"].includes(boon.id);
}

// Probability of missing every target over uniform draws without replacement.
function missChance(total, targets, draws) {
  let chance = 1;
  for (let index = 0; index < Math.min(total, draws); index++) {
    if (total - targets <= index) return 0;
    chance *= (total - targets - index) / (total - index);
  }
  return chance;
}

// Each outcome records how many options were drawn from each group. Boons in
// the same group are interchangeable until we count missing entries or a target.
function offerOutcomes(totals, reserved, specialRoll, visibleOptions) {
  const outcomes = new Map();
  const [core, common, special, linked, swaps] = [0, 1, 2, 3, 4];

  function change(counts, group, amount) {
    const next = counts.slice();
    next[group] += amount;
    return next;
  }

  function show(counts, slots, weight) {
    if (slots > visibleOptions) {
      counts.forEach((count, group) => {
        if (count) show(change(counts, group, -1), slots - 1, weight * count / slots);
      });
      return;
    }
    const key = counts.join(",");
    const previous = outcomes.get(key)?.weight ?? 0;
    outcomes.set(key, { counts, weight: previous + weight });
  }

  function fill(counts, slots, weight) {
    if (slots === standardOfferSize) return show(counts, slots, weight);
    const remaining = totals.map((total, group) => total - counts[group]);
    const ordinary = remaining[core] + remaining[common] + remaining[linked];
    if (!ordinary && !remaining[special]) return show(counts, slots, weight);

    const roll = remaining[special] ? ordinary ? specialRoll : 1 : 0;
    if (roll) fill(change(counts, special, 1), slots + 1, weight * roll);
    if (roll < 1) {
      for (const group of [core, common, linked]) {
        if (remaining[group]) {
          fill(change(counts, group, 1), slots + 1, weight * (1 - roll) * remaining[group] / ordinary);
        }
      }
    }
  }

  function reserveLinked(counts, slots, weight) {
    if (totals[linked] && slots < standardOfferSize) {
      fill(change(counts, linked, 1), slots + 1, weight / 2);
      fill(counts, slots, weight / 2);
    } else fill(counts, slots, weight);
  }

  const swapChance = totals[swaps] ? baseSwapChance : 0;
  reserveLinked([reserved, 0, 0, 0, 0], reserved, 1 - swapChance);
  if (swapChance) reserveLinked([0, 0, 0, 0, 1], 1, swapChance);
  return [...outcomes.values()];
}

export function estimateOffer(god, held, collected, {
  godsLegacy = 0, approvalProcess = 0, rarityBonus = 0, trial = false
} = {}) {
  const eligible = boons.filter(boon => boon.gods.includes(god) &&
    (!trial || boon.type !== "duo") && canAppear(boon, held));
  const pool = eligible.filter(boon => !held.has(boon.id) && !occupiedSlot(boon, held));
  const core = pool.filter(isPriorityCore);
  const priorityOccupied = eligible.some(boon =>
    isPriorityCore(boon) && (held.has(boon.id) || occupiedSlot(boon, held)));
  const reserved = Math.min(core.length, priorityOccupied ? 1 : standardOfferSize);
  const swaps = eligible.filter(boon =>
    isPriorityCore(boon) && !held.has(boon.id) && occupiedSlot(boon, held));
  const isSpecial = boon => boon.type === "duo" || boon.type === "legendary";
  const linked = pool.filter(boon => priorityLinked.has(boon.id));
  const special = god === "Chaos" ? [] : pool.filter(isSpecial);
  const ordinary = pool.filter(boon => !core.includes(boon) && !special.includes(boon) && !linked.includes(boon));
  const groups = [core, ordinary, special, linked, swaps];
  const totals = groups.map(group => group.length);
  const keepsakeBonus = Object.entries(keepsakeGods).some(([id, owner]) => owner === god && held.has(id)) ? 0.10 : 0;
  const specialRoll = Math.min(1, (god === "Hermes" ? 0.01 : 0.12) + godsLegacy / 100 + rarityBonus / 100 + keepsakeBonus);
  const options = standardOfferSize - approvalProcess;
  const outcomes = offerOutcomes(totals, reserved, specialRoll, options);

  const fresh = boon => !collected.has(boon.id);
  function appearanceChance(matches) {
    const hits = groups.map(group => group.filter(matches).length);
    const chance = outcomes.reduce((sum, { counts, weight }) => sum + weight *
      (1 - counts.reduce((miss, count, group) => miss * missChance(totals[group], hits[group], count), 1)), 0);
    return Math.min(chance, 1);
  }

  return {
    options,
    eligible: pool.length,
    fresh: pool.filter(fresh).length,
    chance: appearanceChance(fresh),
    coreChance: appearanceChance(boon => boon.slot && fresh(boon)),
    specialChance: appearanceChance(boon => isSpecial(boon) && fresh(boon)),
    targets: groups.flatMap((boonsInGroup, group) => {
      if (!totals[group]) return [];
      const chance = outcomes.reduce((sum, { counts, weight }) => sum + weight * counts[group] / totals[group], 0);
      return boonsInGroup.filter(fresh).map(boon => ({ boon, chance }));
    })
  };
}

export function targetChance(forecast, target) {
  return forecast.targets.find(({ boon }) => boon.id === target)?.chance ?? 0;
}

function averageOlympianOffer(held, collected, { godsLegacy, approvalProcess } = {}) {
  let chance = 0;
  let specialChance = 0;
  for (const god of regularOlympians) {
    const offer = estimateOffer(god, held, collected, { godsLegacy, approvalProcess });
    chance += offer.chance;
    specialChance += offer.specialChance;
  }
  return {
    chance: chance / regularOlympians.length,
    specialChance: specialChance / regularOlympians.length,
  };
}

export function rankBoons({ god, held, collected, offered, forecastGod, modifiers, target, automaticForecast,
  forecast = forecastGod && estimateOffer(forecastGod, held, collected, modifiers) }) {
  const before = distances(held);
  const pending = boons.filter(boon => !collected.has(boon.id) && !held.has(boon.id));
  const visible = offered.length ? new Set(offered) : null;
  const openRoutes = new Map();
  const routeOptions = { preserveSlots: true, firstMatch: true };
  const baseline = automaticForecast && !forecastGod ? averageOlympianOffer(held, collected, modifiers) : undefined;

  return boons.filter(boon => (!god || boon.gods.includes(god)) &&
    (visible ? visible.has(boon.id) && !blockedBySigil(boon, held) : !held.has(boon.id) && canAppear(boon, held) &&
      (!occupiedSlot(boon, held) || isPriorityCore(boon))))
    .map(boon => {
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
      const needsSwap = visible && boon.slot && !replaces && !held.has(boon.id)
        ? pending.filter(target => {
          if (!target.requires.length || canAppear(target, next)) return false;
          if (!openRoutes.has(target.id)) {
            openRoutes.set(target.id, shortestRoutes(target, held, routeOptions).length > 0);
          }
          return openRoutes.get(target.id) &&
            !shortestRoutes(target, next, routeOptions).length;
        }) : [];
      let nextOffer;
      let futureOffer;
      if (forecastGod) {
        nextOffer = estimateOffer(forecastGod, next, new Set([...collected, boon.id]), modifiers);
        // A future offer is worth less than collecting an inédita on the current screen.
        const freshDelta = nextOffer.chance - forecast.chance;
        const coreDelta = nextOffer.coreChance - forecast.coreChance;
        score += target
          ? 1.25 * freshDelta + 0.25 * coreDelta + targetChance(nextOffer, target) - targetChance(forecast, target)
          : 2 * freshDelta + 0.5 * coreDelta;
      } else if (baseline) {
        futureOffer = averageOlympianOffer(next, new Set([...collected, boon.id]), modifiers);
        score += 2 * (futureOffer.chance - baseline.chance) +
          2 * (futureOffer.specialChance - baseline.specialChance);
      }
      return { boon, score, fresh, unlocks, advances, loses, delays, blockedPaths, replaces, needsSwap, nextOffer, futureOffer };
    })
    .sort((a, b) => compareBoonPriority(a, b) || a.boon.name.localeCompare(b.boon.name, "en"));
}

export function rankRooms({ choices, held, collected, modifiers }) {
  const available = choices.length ? choices : Object.keys(gods);
  const ranked = rankBoons({ god: available.length === 1 ? available[0] : undefined, held, collected, offered: [] });
  return available.map(god => {
    const eligible = ranked.filter(({ boon }) => boon.gods.includes(god));
    const [best, ...other] = eligible;
    const forecast = estimateOffer(god, held, collected, modifiers);
    const freshCount = forecast.fresh;
    // Give an advantage to doors with multiple useful offers if the best pick is absent.
    const alternatives = other.slice(0, 2).reduce((sum, pick) => sum + Math.max(0, pick.score), 0);
    const score = (best?.score ?? 0) + alternatives * 0.35 + 3 * forecast.chance;
    return { god, best, freshCount, score, forecast };
  }).sort((a, b) => b.score - a.score || b.freshCount - a.freshCount ||
    gods[a.god][0].localeCompare(gods[b.god][0], "pt-BR"));
}

export function comparePurgePriority(a, b) {
  return Math.round(a.cost * 1e8) - Math.round(b.cost * 1e8) ||
    a.activeDependencies.length - b.activeDependencies.length;
}

export function rankPurges({ held, collected }) {
  const active = boons.filter(boon => held.has(boon.id));
  const pending = boons.filter(boon => !held.has(boon.id) && !collected.has(boon.id));
  const before = distances(held);

  return active.filter(boon => !boon.consumable && boon.sellable !== false && !boon.gods.includes("Chaos"))
    .map(boon => {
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

      const activeDependencies = active.filter(target => target !== boon &&
        canAppear(target, held) && unmet(target, next).some(group => group.missing));
      return { boon, affected, activeDependencies, cost };
    })
    .sort((a, b) => comparePurgePriority(a, b) || a.boon.name.localeCompare(b.boon.name, "en"));
}

export function rankHammers({ weapon, aspect, held, collected, offered = [] }) {
  const current = new Set([...held, aspect]);
  const upgrades = hammerUpgrades.filter(upgrade => upgrade.weapon === weapon);
  const possible = upgrades.filter(upgrade => !held.has(upgrade.id) && canAppear(upgrade, current));
  const missing = possible.filter(upgrade => !collected.has(upgrade.id));
  const candidates = offered.length ? upgrades.filter(upgrade => offered.includes(upgrade.id)) : possible;
  return candidates.map(boon => {
    const next = withBoon(current, boon);
    const loses = missing.filter(target => target !== boon && !canAppear(target, next));
    return { boon, fresh: !collected.has(boon.id), loses };
  }).sort((a, b) => compareHammerPriority(a, b) || a.boon.name.localeCompare(b.boon.name, "en"));
}

export function recommendHammerSetup({ collected, currentWeapon, currentAspect, allowedAspects }) {
  const choices = Object.entries(weapons).flatMap(([weapon, { aspects }]) => aspects
    .filter(aspect => !allowedAspects || allowedAspects.includes(aspect)).map(aspect => {
      const ranked = rankHammers({ weapon, aspect, held: new Set(), collected });
      const missing = ranked.filter(entry => entry.fresh);
      return { weapon, aspect, missing, share: missing.length / ranked.length };
    }));
  return choices.filter(choice => choice.missing.length).sort((a, b) => b.share - a.share ||
    b.missing.length - a.missing.length ||
    Number(b.weapon === currentWeapon) - Number(a.weapon === currentWeapon) ||
    Number(b.aspect === currentAspect) - Number(a.aspect === currentAspect))[0];
}

export function rankKeepsakeSwaps({ held, collected, current, spent, modifiers }) {
  const withoutCurrent = new Set(held);
  withoutCurrent.delete(current);
  const available = Object.entries(keepsakeGods).filter(([id]) => id !== current && !spent.has(id));
  if (!available.length) return [];
  return available.map(([id, god]) => {
    const room = rankRooms({ choices: [god], held: new Set([...withoutCurrent, id]), collected, modifiers })[0];
    return { ...room, keepsake: id };
  }).filter(room => room.score > 0)
    .sort((a, b) => b.score - a.score || b.freshCount - a.freshCount);
}

export function compareSigil({ held, collected, current }) {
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

function prerequisitesFor(target) {
  const prerequisites = new Set();
  function visit(boon) {
    for (const group of boon.requires) {
      for (const id of group.choices) {
        if (!Object.hasOwn(byId, id) || prerequisites.has(byId[id])) continue;
        prerequisites.add(byId[id]);
        visit(byId[id]);
      }
    }
  }
  visit(target);
  return [...prerequisites];
}

function shortestRoutes(target, setup, { preserveSlots = false, firstMatch = false } = {}) {
  const prerequisites = prerequisitesFor(target);
  const visited = new Set();
  const isComplete = node => canAppear(target, node.held) &&
    (!preserveSlots || !occupiedSlot(target, node.held));
  let frontier = [{ held: setup, steps: [] }];

  while (frontier.length) {
    if (firstMatch) {
      const found = frontier.find(isComplete);
      if (found) return [[...found.steps, target]];
    } else {
      const complete = frontier.filter(isComplete);
      if (complete.length) return complete.map(node => [...node.steps, target]);
    }

    const nextFrontier = [];
    for (const node of frontier) {
      for (const boon of prerequisites) {
        if (node.held.has(boon.id) || !canAppear(boon, node.held) ||
          (preserveSlots && occupiedSlot(boon, node.held))) continue;
        const held = withBoon(node.held, boon);
        const steps = [...node.steps, boon];
        // Opening recommendations need a route per starting pick.
        const loadout = [...held].sort().join(",");
        const key = firstMatch ? loadout : `${steps[0].id}:${loadout}`;
        if (visited.has(key)) continue;
        visited.add(key);
        nextFrontier.push({ held, steps });
      }
    }
    frontier = nextFrontier;
  }
  return [];
}

export function planOpening({ setup, collected }) {
  const starts = new Map();
  for (const target of boons) {
    if (collected.has(target.id) || blocked(target, setup).length) continue;

    const routesByStart = new Map();
    for (const steps of shortestRoutes(target, setup)) {
      const opening = steps[0];
      const freshPicks = steps.filter(boon => !collected.has(boon.id)).length;
      const previous = routesByStart.get(opening.id);
      if (!previous || freshPicks > previous.freshPicks) {
        routesByStart.set(opening.id, { target, steps, freshPicks });
      }
    }

    for (const [id, route] of routesByStart) {
      const start = starts.get(id) ?? { opening: byId[id], routes: [], score: 0 };
      start.routes.push(route);
      const weight = target.type === "normal" ? 1 : 3;
      start.score += route.steps.length === 1 ? (weight === 1 ? 3 : 6) : weight / route.steps.length;
      starts.set(id, start);
    }
  }

  for (const start of starts.values()) {
    start.routes.sort((a, b) => Number(b.target.type !== "normal") - Number(a.target.type !== "normal") ||
      a.steps.length - b.steps.length || b.freshPicks - a.freshPicks || a.target.name.localeCompare(b.target.name));
  }

  return [...starts.values()].sort((a, b) => b.score - a.score ||
    a.opening.name.localeCompare(b.opening.name));
}

const prerequisiteItems = new Set(boons.flatMap(boon => [
  ...boon.requires.flatMap(group => group.choices),
  ...(boon.blocks ?? [])
]));

function keepsakeBenefit(keepsake, opening) {
  // A preference in the heuristic, not a probability or guaranteed boon.
  if (opening.gods.includes(keepsakeGods[keepsake])) return 1;
  if (keepsake === "Cosmic_Egg" && opening.gods.includes("Chaos")) return 1;
  return 0;
}

export function recommendSetup({ collected, current, equipmentOnly = false }) {
  let best;
  for (const presence of equipmentOnly ? [current.presence] : setupOptions.presence) {
    for (const cast of equipmentOnly ? [current.cast] : setupOptions.cast) {
      for (const aspect of setupOptions.aspect) {
        const openingsByRequirement = new Map();
        for (const keepsake of setupOptions.keepsake) {
          // Keepsakes that only steer encounters share the same eligible routes.
          const requirement = prerequisiteItems.has(keepsake) ? keepsake : "";
          if (!openingsByRequirement.has(requirement)) {
            const setup = new Set([presence, cast, aspect, requirement].filter(Boolean));
            openingsByRequirement.set(requirement, planOpening({ setup, collected }));
          }
          const starts = openingsByRequirement.get(requirement);
          if (!starts.length) continue;
          const ranked = starts.map(start => ({
            ...start,
            score: start.score + keepsakeBenefit(keepsake, start.opening)
          })).sort((a, b) => b.score - a.score);
          const config = { presence, cast, aspect, keepsake };
          const score = ranked[0].score;
          const coverage = new Set(ranked.flatMap(start => start.routes.map(route => route.target.id))).size;
          const changes = Object.keys(config).filter(key => config[key] !== current[key]).length;

          const order = best && (equipmentOnly ? coverage - best.coverage || score - best.score
            : score - best.score || coverage - best.coverage);
          if (!best || order > 0 || (order === 0 && changes < best.changes)) {
            best = { config, ranked, score, coverage, changes };
          }
        }
      }
    }
  }
  return best;
}

export function recommendEquipment({ collected, current }) {
  const boonSetup = recommendSetup({ collected, current, equipmentOnly: true })?.config;
  const weaponEntries = Object.entries(weapons);
  const requiredAspect = boonSetup && boonSetup.aspect !== "Other_Aspect" ? boonSetup.aspect : undefined;
  const specialAspects = setupOptions.aspect.filter(aspect => aspect !== "Other_Aspect");
  const allowedAspects = requiredAspect ? [requiredAspect] : boonSetup
    ? weaponEntries.flatMap(([, { aspects }]) => aspects.filter(aspect => !specialAspects.includes(aspect)))
    : undefined;
  const hammerSetup = recommendHammerSetup({ collected, currentWeapon: current.weapon, currentAspect: current.aspect, allowedAspects });
  if (!boonSetup && !hammerSetup) return undefined;

  const requiredWeapon = requiredAspect && weaponEntries.find(([, { aspects }]) => aspects.includes(requiredAspect))?.[0];
  return {
    weapon: hammerSetup?.weapon ?? (requiredWeapon || current.weapon),
    aspect: hammerSetup?.aspect ?? (requiredAspect || (specialAspects.includes(current.aspect) ? "Other_Aspect" : current.aspect)),
    keepsake: boonSetup?.keepsake ?? current.keepsake
  };
}
