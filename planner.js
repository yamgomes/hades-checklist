import { boons, conditions, gods, hammerUpgrades, keepsakeGods, setupOptions, weapons } from "./data.js";

export const byId = Object.fromEntries([...boons, ...hammerUpgrades].map(entry => [entry.id, entry]));
export const nameOf = id => byId[id]?.name ?? conditions[id];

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
  const id = [...held].find(id => id !== boon.id && byId[id]?.slot === boon.slot);
  return byId[id];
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
  if (boon.slot === "Call" && held.has("Sigil_of_the_Dead")) conflicts.push("Sigil_of_the_Dead");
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

export function estimateOffer(god, held, collected) {
  const eligible = boons.filter(boon => boon.gods.includes(god) && canAppear(boon, held));
  const pool = eligible.filter(boon => !held.has(boon.id) && !occupiedSlot(boon, held));
  const core = pool.filter(isPriorityCore);
  const priorityOccupied = eligible.some(boon =>
    isPriorityCore(boon) && (held.has(boon.id) || occupiedSlot(boon, held)));
  const reserved = Math.min(core.length, priorityOccupied ? 1 : standardOfferSize);
  const swaps = eligible.filter(boon =>
    isPriorityCore(boon) && !held.has(boon.id) && occupiedSlot(boon, held));
  const swapChance = swaps.length ? baseSwapChance : 0;

  const fresh = boon => !collected.has(boon.id);
  function appearanceChance(matches) {
    const hits = pool.filter(matches).length;
    const priorityHits = core.filter(matches).length;
    // If the priority draws missed, all matching regular candidates are still in the pool.
    const regularMiss = missChance(core.length, priorityHits, reserved) *
      missChance(pool.length - reserved, hits, standardOfferSize - reserved);
    const swapMiss = missChance(swaps.length, swaps.filter(matches).length, 1) *
      missChance(pool.length, hits, standardOfferSize - 1);
    return 1 - ((1 - swapChance) * regularMiss + swapChance * swapMiss);
  }

  return {
    eligible: pool.length,
    fresh: pool.filter(fresh).length,
    chance: appearanceChance(fresh),
    coreChance: appearanceChance(boon => boon.slot && fresh(boon)),
    targets: [...pool, ...swaps].filter(boon => boon.slot && fresh(boon))
      .map(boon => ({ boon, chance: appearanceChance(candidate => candidate === boon) }))
  };
}

export function rankBoons({ god, held, collected, offered, forecastGod,
  forecast = forecastGod && estimateOffer(forecastGod, held, collected) }) {
  const before = distances(held);
  const pending = boons.filter(boon => !collected.has(boon.id) && !held.has(boon.id));
  const visible = offered.length ? new Set(offered) : null;
  const openRoutes = new Map();

  return boons.filter(boon => (!god || boon.gods.includes(god)) &&
    (visible ? visible.has(boon.id) : !held.has(boon.id) && canAppear(boon, held) &&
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
            openRoutes.set(target.id, shortestRoutes(target, held, { preserveSlots: true }).length > 0);
          }
          return openRoutes.get(target.id) &&
            !shortestRoutes(target, next, { preserveSlots: true }).length;
        }) : [];
      let nextOffer;
      if (forecastGod) {
        nextOffer = estimateOffer(forecastGod, next, new Set([...collected, boon.id]));
        // A future offer is worth less than collecting an inédita on the current screen.
        score += 2 * (nextOffer.chance - forecast.chance) + 0.5 * (nextOffer.coreChance - forecast.coreChance);
      }
      return { boon, score, fresh, unlocks, advances, loses, delays, blockedPaths, replaces, needsSwap, nextOffer };
    })
    .sort((a, b) => compareBoonPriority(a, b) || a.boon.name.localeCompare(b.boon.name, "en"));
}

export function rankRooms({ choices, held, collected }) {
  const available = choices.length ? choices : Object.keys(gods);
  const ranked = rankBoons({ held, collected, offered: [] });
  return available.map(god => {
    const eligible = ranked.filter(({ boon }) => boon.gods.includes(god));
    const [best, ...other] = eligible;
    const forecast = estimateOffer(god, held, collected);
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

export function recommendHammerSetup({ collected, currentWeapon, currentAspect }) {
  const choices = Object.entries(weapons).flatMap(([weapon, { aspects }]) => aspects.map(aspect => {
    const ranked = rankHammers({ weapon, aspect, held: new Set(), collected });
    const missing = ranked.filter(entry => entry.fresh);
    return { weapon, aspect, missing, share: missing.length / ranked.length };
  }));
  return choices.filter(choice => choice.missing.length).sort((a, b) => b.share - a.share ||
    b.missing.length - a.missing.length ||
    Number(b.weapon === currentWeapon) - Number(a.weapon === currentWeapon) ||
    Number(b.aspect === currentAspect) - Number(a.aspect === currentAspect))[0];
}

export function rankKeepsakeSwaps({ held, collected, current, spent }) {
  const withoutCurrent = new Set(held);
  withoutCurrent.delete(current);
  const available = Object.entries(keepsakeGods).filter(([id]) => id !== current && !spent.has(id));
  const base = rankRooms({ choices: [], held: withoutCurrent, collected });
  return available.map(([id, god]) => {
    // Conch Shell is both a way to attract Poseidon and a boon prerequisite.
    const room = id === "Conch_Shell"
      ? rankRooms({ choices: [god], held: new Set([...withoutCurrent, id]), collected })[0]
      : base.find(room => room.god === god);
    return { ...room, keepsake: id };
  }).filter(room => room.score > 0)
    .sort((a, b) => b.score - a.score || b.freshCount - a.freshCount);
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

function shortestRoutes(target, setup, { preserveSlots = false } = {}) {
  const prerequisites = prerequisitesFor(target);
  const visited = new Set();
  let frontier = [{ held: setup, steps: [] }];

  while (frontier.length) {
    const complete = frontier.filter(node => canAppear(target, node.held) &&
      (!preserveSlots || !occupiedSlot(target, node.held)));
    if (complete.length) return complete.map(node => [...node.steps, target]);

    const nextFrontier = [];
    for (const node of frontier) {
      for (const boon of prerequisites) {
        if (node.held.has(boon.id) || !canAppear(boon, node.held) ||
          (preserveSlots && occupiedSlot(boon, node.held))) continue;
        const held = withBoon(node.held, boon);
        const steps = [...node.steps, boon];
        // Keep equivalent loadouts separate when they start with different picks.
        const key = `${steps[0].id}:${[...held].sort().join(",")}`;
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

export function recommendSetup({ collected, current }) {
  let best;
  for (const presence of setupOptions.presence) {
    for (const cast of setupOptions.cast) {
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

          if (!best || score > best.score ||
            (score === best.score && (coverage > best.coverage ||
              (coverage === best.coverage && changes < best.changes)))) {
            best = { config, ranked, score, coverage, changes };
          }
        }
      }
    }
  }
  return best;
}
