import {
  boons,
  hammerUpgrades,
  keepsakeGods,
  setupOptions,
  weapons,
} from "../catalog/index.ts";
import { compareEntryNames } from "../catalog/names";
import type { Boon, OpeningRoute, Setup, Weapon } from "../domain";
import type { Language } from "../locales/catalogs";
import { blocked, byId } from "./eligibility";
import { rankHammers } from "./ranking";
import { shortestRoutes } from "./routes";

type RankedRoute = OpeningRoute & { freshPicks: number };
type RankedOpening = { opening: Boon; routes: RankedRoute[]; score: number };

export function recommendHammerSetup({
  collected,
  currentWeapon,
  currentAspect,
  allowedAspects,
  onlyWeapon,
  language,
}: {
  collected: ReadonlySet<string>;
  currentWeapon: Weapon | "";
  currentAspect: string;
  allowedAspects?: readonly string[];
  onlyWeapon?: Weapon;
  language?: Language;
}) {
  const choices = (
    Object.entries(weapons) as [
      Weapon,
      (typeof weapons)[Weapon],
    ][]
  )
    .filter(([weapon]) => !onlyWeapon || weapon === onlyWeapon)
    .flatMap(
      ([
        weapon,
        { aspects },
      ]) =>
        aspects
          .filter(
            (aspect) => !allowedAspects || allowedAspects.includes(aspect),
          )
          .map((aspect) => {
            const ranked = rankHammers({
              weapon,
              aspect,
              held: new Set(),
              collected,
              language,
            });
            const missing = ranked.filter((entry) => entry.fresh);
            return {
              weapon,
              aspect,
              missing,
              share: missing.length / ranked.length,
            };
          }),
    );
  function compare(a: (typeof choices)[number], b: (typeof choices)[number]) {
    return (
      b.share - a.share ||
      b.missing.length - a.missing.length ||
      Number(b.weapon === currentWeapon) - Number(a.weapon === currentWeapon) ||
      Number(b.aspect === currentAspect) - Number(a.aspect === currentAspect)
    );
  }
  const ranked = choices
    .filter((choice) => choice.missing.length)
    .sort(compare);
  const best = ranked[0];
  return best ? ranked.filter((choice) => compare(best, choice) === 0) : [];
}

export function planOpening({
  setup,
  collected,
  language,
}: {
  setup: ReadonlySet<string>;
  collected: ReadonlySet<string>;
  language?: Language;
}) {
  const starts = new Map<string, RankedOpening>();
  for (const target of boons) {
    if (collected.has(target.id) || blocked(target, setup).length) continue;

    const routesByStart = new Map<string, RankedRoute>();
    for (const steps of shortestRoutes(target, setup)) {
      const opening = steps[0]!;
      const freshPicks = steps.filter((boon) => !collected.has(boon.id)).length;
      const previous = routesByStart.get(opening.id);
      if (!previous || freshPicks > previous.freshPicks) {
        routesByStart.set(opening.id, { target, steps, freshPicks });
      }
    }

    for (const [
      id,
      route,
    ] of routesByStart) {
      const start = starts.get(id) ?? {
        opening: byId[id] as Boon,
        routes: [],
        score: 0,
      };
      start.routes.push(route);
      const weight = target.type === "normal" ? 1 : 3;
      start.score +=
        route.steps.length === 1
          ? weight === 1
            ? 3
            : 6
          : weight / route.steps.length;
      starts.set(id, start);
    }
  }

  for (const start of starts.values()) {
    start.routes.sort(
      (a, b) =>
        Number(b.target.type !== "normal") -
          Number(a.target.type !== "normal") ||
        a.steps.length - b.steps.length ||
        b.freshPicks - a.freshPicks ||
        compareEntryNames(a.target, b.target, language),
    );
  }

  return [...starts.values()].sort(
    (a, b) =>
      b.score - a.score || compareEntryNames(a.opening, b.opening, language),
  );
}

const prerequisiteItems = new Set(
  boons.flatMap((boon) => [
    ...boon.requires.flatMap((group) => group.choices),
    ...(boon.blocks ?? []),
  ]),
);

function keepsakeBenefit(keepsake: string, opening: Boon) {
  // A preference in the heuristic, not a probability or guaranteed boon.
  const owner = keepsakeGods[keepsake];
  if (owner && opening.gods.includes(owner)) return 1;
  if (keepsake === "Cosmic_Egg" && opening.gods.includes("Chaos")) return 1;
  return 0;
}

export function recommendSetup({
  collected,
  current,
  equipmentOnly = false,
  onlyWeapon,
  language,
}: {
  collected: ReadonlySet<string>;
  current: Setup;
  equipmentOnly?: boolean;
  onlyWeapon?: Weapon;
  language?: Language;
}) {
  const aspects = onlyWeapon
    ? setupOptions.aspect.filter(
        (aspect) =>
          aspect === "Other_Aspect" ||
          weapons[onlyWeapon].aspects.includes(aspect),
      )
    : setupOptions.aspect;
  let best:
    | {
        config: Setup;
        ranked: RankedOpening[];
        score: number;
        coverage: number;
        changes: number;
      }
    | undefined;
  for (const presence of equipmentOnly
    ? [current.presence]
    : setupOptions.presence) {
    for (const cast of equipmentOnly ? [current.cast] : setupOptions.cast) {
      for (const aspect of aspects) {
        const openingsByRequirement = new Map<string, RankedOpening[]>();
        for (const keepsake of setupOptions.keepsake) {
          // Keepsakes that only steer encounters share the same eligible routes.
          const requirement = prerequisiteItems.has(keepsake) ? keepsake : "";
          if (!openingsByRequirement.has(requirement)) {
            const setup = new Set(
              [
                presence,
                cast,
                aspect,
                requirement,
              ].filter(Boolean),
            );
            openingsByRequirement.set(
              requirement,
              planOpening({ setup, collected, language }),
            );
          }
          const starts = openingsByRequirement.get(requirement)!;
          if (!starts.length) continue;
          const ranked = starts
            .map((start) => ({
              ...start,
              score: start.score + keepsakeBenefit(keepsake, start.opening),
            }))
            .sort((a, b) => b.score - a.score);
          const config = { presence, cast, aspect, keepsake };
          const score = ranked[0]!.score;
          const coverage = new Set(
            ranked.flatMap((start) =>
              start.routes.map((route) => route.target.id),
            ),
          ).size;
          const changes = (Object.keys(config) as (keyof Setup)[]).filter(
            (key) => config[key] !== current[key],
          ).length;

          const order = !best
            ? 1
            : equipmentOnly
              ? coverage - best.coverage || score - best.score
              : score - best.score || coverage - best.coverage;
          if (!best || order > 0 || (order === 0 && changes < best.changes)) {
            best = { config, ranked, score, coverage, changes };
          }
        }
      }
    }
  }
  return best;
}

export function recommendEquipment({
  collected,
  current,
  onlyWeapon,
  language,
}: {
  collected: ReadonlySet<string>;
  current: Setup & { weapon: Weapon | "" };
  onlyWeapon?: Weapon;
  language?: Language;
}) {
  const boonSetup = recommendSetup({
    collected,
    current,
    equipmentOnly: true,
    onlyWeapon,
    language,
  })?.config;
  const weaponEntries = Object.entries(weapons) as [
    Weapon,
    (typeof weapons)[Weapon],
  ][];
  const requiredAspect =
    boonSetup && boonSetup.aspect !== "Other_Aspect"
      ? boonSetup.aspect
      : undefined;
  const specialAspects = new Set(
    setupOptions.aspect.filter((aspect) => aspect !== "Other_Aspect"),
  );
  const allowedAspects = requiredAspect
    ? [requiredAspect]
    : boonSetup
      ? weaponEntries.flatMap(
          ([
            ,
            { aspects },
          ]) => aspects.filter((aspect) => !specialAspects.has(aspect)),
        )
      : undefined;
  const hammerSetups = recommendHammerSetup({
    collected,
    currentWeapon: current.weapon,
    currentAspect: current.aspect,
    allowedAspects,
    onlyWeapon,
    language,
  });
  const hammerSetup = hammerSetups[0];
  if (!boonSetup && !hammerSetup) return undefined;

  const requiredWeapon =
    requiredAspect &&
    weaponEntries.find(
      ([
        ,
        { aspects },
      ]) => aspects.includes(requiredAspect),
    )?.[0];
  const weapon =
    hammerSetup?.weapon ??
    (requiredWeapon ||
      (weaponEntries.every(([id]) => isWeaponComplete(id, collected))
        ? ""
        : onlyWeapon || current.weapon));
  const aspect =
    hammerSetup?.aspect ??
    (requiredAspect &&
    hammerUpgrades.some(
      (upgrade) => upgrade.weapon === weapon && !collected.has(upgrade.id),
    )
      ? requiredAspect
      : undefined);
  return {
    weapon,
    aspect,
    tiedSetups: hammerSetups
      .slice(1)
      .map(({ weapon, aspect }) => ({ weapon, aspect })),
    keepsake: boonSetup?.keepsake ?? current.keepsake,
  };
}

export function isWeaponComplete(
  weapon: Weapon,
  collected: ReadonlySet<string>,
) {
  const { aspects } = weapons[weapon];
  return (
    hammerUpgrades.every(
      (upgrade) => upgrade.weapon !== weapon || collected.has(upgrade.id),
    ) &&
    boons.every(
      (boon) =>
        collected.has(boon.id) ||
        !boon.requires.some((group) =>
          group.choices.some((choice) => aspects.includes(choice)),
        ),
    )
  );
}
