import assert from "node:assert/strict";
import { test } from "node:test";
import { runPlanningTask } from "./planner-tasks.ts";
import {
  byId,
  canAppear,
  compareSigil,
  estimateOffer,
  goldLaurelTarget,
  olympianCall,
  isWeaponComplete,
  recommendEquipment,
  targetChance,
} from "./planner.ts";
import { boons, hammerUpgrades, sigilOfTheDead } from "./src/catalog/index.ts";

import type { Forecast, Modifiers, TaskOptions } from "./src/domain";
import { knownDoors, knownStock } from "./src/planner/rewards";

const defaults = {
  weapon: "",
  aspect: "Other_Aspect",
  modifiers: {},
  target: "",
} as const;
const held = new Set([
  "Frost_Strike",
  "Static_Discharge",
  "Infernal_Soul",
  "Shadow_Presence",
]);
const collected = new Set(
  boons
    .map(({ id }) => id)
    .filter(
      (id) =>
        ![
          "Cold_Fusion",
          "Electric_Shot",
        ].includes(id),
    ),
);
const forecast = (modifiers: Modifiers = {}, active = held) =>
  estimateOffer("Zeus", active, collected, modifiers);
const duoChance = (offer: Forecast) => targetChance(offer, "Cold_Fusion");
const close = (actual: number, expected: number) =>
  assert.ok(Math.abs(actual - expected) < 1e-9, `${actual} != ${expected}`);

test("Gods’ Legacy and rarity bonuses favor eligible special boons", () => {
  const base = forecast();
  const legacy = forecast({ godsLegacy: 10 });
  close(duoChance(base), 1 - 0.88 ** 2);
  close(duoChance(legacy), 1 - 0.78 ** 2);
  assert.ok(
    targetChance(legacy, "Electric_Shot") < targetChance(base, "Electric_Shot"),
  );
  const boosted = forecast(
    { godsLegacy: 10, rarityBonus: 10 },
    new Set([
      ...held,
      "Thunder_Signet",
    ]),
  );
  close(duoChance(boosted), 1 - 0.58 ** 2);
  assert.equal(duoChance(forecast({ godsLegacy: 10, trial: true })), 0);
});

test("Approval Process hides options after the draw", () => {
  const base = forecast({ godsLegacy: 10 });
  for (const approvalProcess of [
    1,
    2,
  ]) {
    const limited = forecast({ godsLegacy: 10, approvalProcess });
    assert.equal(limited.options, 3 - approvalProcess);
    close(duoChance(limited), (duoChance(base) * limited.options) / 3);
    assert.ok(limited.chance < base.chance);
  }
});

test("encounter recommendations automatically account for future offers", () => {
  const offer = runPlanningTask("encounter", {
    ...defaults,
    god: "Zeus",
    held,
    collected,
    offered: ["Thunder_Flourish"],
  });
  assert.equal(offer.forecast, undefined);
  assert.deepEqual(
    offer.ranked.map(({ boon }) => boon.id),
    ["Thunder_Flourish"],
  );
  assert.ok(offer.ranked[0]?.futureOffer);
  assert.equal(offer.ranked[0].nextOffer, undefined);
  assert.ok(offer.ranked[0].futureOffer.chance > 0);

  const missingSeaStorm = new Set(
    boons.map(({ id }) => id).filter((id) => id !== "Sea_Storm"),
  );
  const seaStormSetup: TaskOptions<"encounter"> = {
    ...defaults,
    god: "Zeus",
    held: new Set(["Tempest_Strike"]),
    collected: missingSeaStorm,
    offered: [
      "Thunder_Flourish",
      "Lightning_Reflexes",
    ],
  };
  const automatic = runPlanningTask("encounter", seaStormSetup).ranked;
  const boosted = runPlanningTask("encounter", {
    ...seaStormSetup,
    modifiers: { godsLegacy: 10 },
  }).ranked;
  assert.ok(
    automatic[0]?.futureOffer &&
      automatic[1]?.futureOffer &&
      boosted[0]?.futureOffer,
  );
  assert.ok(boosted[0].score !== undefined && automatic[0].score !== undefined);
  assert.equal(automatic[0].boon.id, "Thunder_Flourish");
  assert.ok(automatic[0].futureOffer.specialChance > 0);
  assert.equal(automatic[1].futureOffer.specialChance, 0);
  assert.ok(
    boosted[0].futureOffer.specialChance >
      automatic[0].futureOffer.specialChance,
  );
  assert.ok(boosted[0].score > automatic[0].score);
});

test("a tracked target enters the pick score with its own probability", () => {
  const args: TaskOptions<"encounter"> = {
    ...defaults,
    god: "Zeus",
    forecastGod: "Zeus",
    held,
    collected,
    offered: ["Thunder_Flourish"],
    modifiers: { godsLegacy: 10 },
  };
  const general = runPlanningTask("encounter", args);
  const tracked = runPlanningTask("encounter", {
    ...args,
    target: "Cold_Fusion",
  });
  const [pick] = tracked.ranked;
  const [generalPick] = general.ranked;
  assert.ok(pick?.nextOffer && generalPick && tracked.forecast);
  assert.ok(pick.score !== undefined && generalPick.score !== undefined);
  assert.deepEqual(pick.nextOffer, generalPick.nextOffer);
  const generalAdjustment =
    2 * (pick.nextOffer.chance - tracked.forecast.chance) +
    0.5 * (pick.nextOffer.coreChance - tracked.forecast.coreChance);
  const targetAdjustment =
    1.25 * (pick.nextOffer.chance - tracked.forecast.chance) +
    0.25 * (pick.nextOffer.coreChance - tracked.forecast.coreChance) +
    duoChance(pick.nextOffer) -
    duoChance(tracked.forecast);
  close(pick.score - generalPick.score, targetAdjustment - generalAdjustment);
});

test("Dark Foresight adjusts the room reward target", () => {
  close(goldLaurelTarget(), 0.55);
  close(goldLaurelTarget(10), 0.75);
});

test("Hades’ Aid replaces the Call pool and redistributes the other offer probabilities", () => {
  const core = new Set([
    "Lightning_Strike",
    "Thunder_Flourish",
    "Electric_Shot",
    "Thunder_Dash",
  ]);
  const withSigil = new Set([
    ...core,
    sigilOfTheDead,
  ]);
  const uncollected = new Set<string>();
  const plain = estimateOffer("Zeus", core, uncollected);
  const equipped = estimateOffer("Zeus", withSigil, uncollected);

  assert.equal(equipped.eligible, plain.eligible + 1);
  assert.equal(targetChance(equipped, "Zeus_Aid"), 0);
  assert.ok(targetChance(plain, "Zeus_Aid") > 0);
  assert.ok(targetChance(equipped, "Billowing_Strength") > 0);
  assert.ok(targetChance(equipped, "Clouded_Judgment") > 0);
  assert.ok(
    targetChance(equipped, "Heavens_Vengeance") <
      targetChance(plain, "Heavens_Vengeance"),
  );
  assert.equal(olympianCall(withSigil), undefined);
  assert.equal(olympianCall(new Set(["Zeus_Aid"])), byId.Zeus_Aid);
});

test("Hades’ Aid filters incompatible options even when they were entered manually", () => {
  const active = new Set([
    "Heartbreak_Flourish",
    "Lightning_Strike",
  ]);
  const withSigil = new Set([
    ...active,
    sigilOfTheDead,
  ]);
  const offered = [
    "Zeus_Aid",
    "Smoldering_Air",
    "Billowing_Strength",
  ];
  const result = runPlanningTask("encounter", {
    ...defaults,
    god: "Zeus",
    held: withSigil,
    collected: new Set<string>(),
    offered,
  });
  const impact = compareSigil({
    held: active,
    collected: new Set<string>(),
    current: "",
  });

  assert.deepEqual(
    result.ranked.map(({ boon }) => boon.id),
    ["Billowing_Strength"],
  );
  assert.ok(byId.Smoldering_Air);
  assert.ok(canAppear(byId.Smoldering_Air, active));
  assert.ok(!canAppear(byId.Smoldering_Air, withSigil));
  assert.ok(impact.unlocks.some((boon) => boon.id === "Billowing_Strength"));
  assert.ok(impact.blocked.some((boon) => boon.id === "Zeus_Aid"));
  assert.ok(impact.blocked.some((boon) => boon.id === "Smoldering_Air"));
});

test("switching away from Hades’ Aid reopens the Call pool without giving Hades a god guarantee", () => {
  const completed = new Set(
    boons.filter(({ id }) => id !== "Zeus_Aid").map(({ id }) => id),
  );
  const swaps = runPlanningTask("keepsakes", {
    ...defaults,
    held: new Set([
      sigilOfTheDead,
      "Lightning_Strike",
    ]),
    collected: completed,
    current: sigilOfTheDead,
    spent: new Set<string>(),
  });
  assert.ok(swaps.every(({ keepsake }) => keepsake !== sigilOfTheDead));
  const zeus = swaps.find(({ keepsake }) => keepsake === "Thunder_Signet");
  assert.ok(zeus?.forecast);
  assert.ok(targetChance(zeus.forecast, "Zeus_Aid") > 0);
});

test("opening equipment can recommend Hades’ Aid without recommending a completed weapon", () => {
  const current = {
    weapon: "Rail" as const,
    aspect: "Lucifer",
    keepsake: "",
    presence: "Shadow_Presence",
    cast: "Infernal_Soul",
  };
  const completed = new Set(
    [
      ...boons,
      ...hammerUpgrades,
    ]
      .filter(({ id }) => id !== "Billowing_Strength")
      .map(({ id }) => id),
  );
  assert.deepEqual(recommendEquipment({ collected: completed, current }), {
    weapon: "",
    aspect: undefined,
    tiedSetups: [],
    keepsake: sigilOfTheDead,
  });
});

test("equipment suggestions only name an aspect for weapons with missing hammers", () => {
  const current = {
    weapon: "Rail" as const,
    aspect: "Lucifer",
    keepsake: "",
    presence: "Shadow_Presence",
    cast: "Infernal_Soul",
  };
  const completed = new Set(
    [
      ...boons.filter((boon) => boon.id !== "Passion_Flare"),
      ...hammerUpgrades.filter((boon) => boon.weapon !== "Rail"),
    ].map((boon) => boon.id),
  );
  assert.deepEqual(recommendEquipment({ collected: completed, current }), {
    weapon: "Shield",
    aspect: undefined,
    tiedSetups: [],
    keepsake: "Eternal_Rose",
  });
  const rail = recommendEquipment({
    collected: completed,
    current,
    onlyWeapon: "Rail",
  });
  assert.equal(rail?.weapon, "Rail");
  assert.equal(rail?.aspect, "Lucifer");
  assert.equal(isWeaponComplete("Rail", completed), false);
  assert.equal(isWeaponComplete("Shield", completed), false);
  assert.equal(isWeaponComplete("Sword", completed), true);
  assert.equal(
    recommendEquipment({ collected: completed, current, onlyWeapon: "Sword" }),
    undefined,
  );
});

test("equipment suggestions retain aspects still tied after current equipment preferences", () => {
  const current = {
    weapon: "" as const,
    aspect: "Other_Aspect",
    keepsake: "",
    presence: "Shadow_Presence",
    cast: "Infernal_Soul",
  };
  const completed = new Set(
    [
      ...boons,
      ...hammerUpgrades,
    ]
      .filter(({ id }) => id !== "Hammer_Cruel_Thrust")
      .map(({ id }) => id),
  );
  const suggestion = recommendEquipment({ collected: completed, current });
  assert.equal(suggestion?.aspect, "Zagreus");
  assert.deepEqual(suggestion?.tiedSetups, [
    { weapon: "Sword", aspect: "Nemesis" },
    { weapon: "Sword", aspect: "Poseidon" },
  ]);

  const preferred = recommendEquipment({
    collected: completed,
    current: { ...current, weapon: "Sword", aspect: "Nemesis" },
  });
  assert.equal(preferred?.aspect, "Nemesis");
  assert.deepEqual(preferred?.tiedSetups, []);
});

test("equipment suggestions respect the selected Mirror talent", () => {
  const current = {
    weapon: "Rail" as const,
    aspect: "Lucifer",
    keepsake: "",
    presence: "Shadow_Presence",
    cast: "Infernal_Soul",
  };
  const completed = new Set(
    [
      ...boons.filter((boon) => boon.id !== "Auto_Reload"),
      ...hammerUpgrades,
    ].map((boon) => boon.id),
  );
  assert.equal(
    recommendEquipment({ collected: completed, current }),
    undefined,
  );
  assert.ok(
    recommendEquipment({
      collected: completed,
      current: { ...current, cast: "Stygian_Soul" },
    }),
  );
});

test("unmarked doors offer general advice, while unknown shop stock has no candidates", () => {
  assert.deepEqual(knownDoors([]), []);
  assert.equal(knownDoors(["Charon"]), null);
  assert.deepEqual(
    knownDoors([
      "Charon",
      "Hammer",
    ]),
    ["Hammer"],
  );
  assert.equal(knownStock([]), null);
  assert.equal(knownStock(["Random"]), null);
  assert.deepEqual(
    knownStock([
      "Random",
      "Zeus",
    ]),
    ["Zeus"],
  );
  const general = runPlanningTask("rewards", {
    ...defaults,
    held,
    collected,
    choices: [],
  });
  assert.ok(general.some((room) => room.god === "Zeus"));
});

test("adding a hammer door preserves the god scores and ranks the hammer by missing upgrades", () => {
  const context = { ...defaults, weapon: "Rail" as const, held, collected };
  const [zeus] = runPlanningTask("rewards", { ...context, choices: ["Zeus"] });
  const mixed = runPlanningTask("rewards", {
    ...context,
    choices: [
      "Hammer",
      "Zeus",
    ],
  });
  assert.deepEqual(
    mixed.find((room) => room.god === "Zeus"),
    zeus,
  );
  const hammer = mixed.find((room) => room.god === "Hammer");
  assert.ok(hammer && hammer.freshCount > 0);
  close(hammer.score, 5);
  assert.deepEqual(
    mixed.map((room) => room.score),
    mixed.map((room) => room.score).sort((a, b) => b - a),
  );
});
