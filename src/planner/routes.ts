import type { Boon, Collectible } from "../domain";
import { byId, canAppear, occupiedSlot, withBoon } from "./eligibility";

function prerequisitesFor(target: Boon) {
  const prerequisites = new Set<Collectible>();
  function visit(boon: Collectible) {
    for (const group of boon.requires) {
      for (const id of group.choices) {
        const entry = byId[id];
        if (!entry || prerequisites.has(entry)) continue;
        prerequisites.add(entry);
        visit(entry);
      }
    }
  }
  visit(target);
  return [...prerequisites];
}

export function shortestRoutes(
  target: Boon,
  setup: ReadonlySet<string>,
  { preserveSlots = false, firstMatch = false } = {},
) {
  const prerequisites = prerequisitesFor(target);
  const visited = new Set<string>();
  type RouteNode = { held: ReadonlySet<string>; steps: Collectible[] };
  const isComplete = (node: RouteNode) =>
    canAppear(target, node.held) &&
    (!preserveSlots || !occupiedSlot(target, node.held));
  let frontier: RouteNode[] = [{ held: setup, steps: [] }];

  while (frontier.length) {
    if (firstMatch) {
      const found = frontier.find(isComplete);
      if (found)
        return [
          [
            ...found.steps,
            target,
          ],
        ];
    } else {
      const complete = frontier.filter(isComplete);
      if (complete.length)
        return complete.map((node) => [
          ...node.steps,
          target,
        ]);
    }

    const nextFrontier = [];
    for (const node of frontier) {
      for (const boon of prerequisites) {
        if (
          node.held.has(boon.id) ||
          !canAppear(boon, node.held) ||
          (preserveSlots && occupiedSlot(boon, node.held))
        )
          continue;
        const held = withBoon(node.held, boon);
        const steps = [
          ...node.steps,
          boon,
        ];
        // Opening recommendations need a route per starting pick.
        const loadout = [...held].sort().join(",");
        const key = firstMatch ? loadout : `${steps[0]!.id}:${loadout}`;
        if (visited.has(key)) continue;
        visited.add(key);
        nextFrontier.push({ held, steps });
      }
    }
    frontier = nextFrontier;
  }
  return [];
}
