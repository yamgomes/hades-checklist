import assert from "node:assert/strict";
import { test } from "node:test";
import { boons, hammerUpgrades, sigilOfTheDead } from "./src/catalog/index.ts";
import { byId, canAppear, compareSigil, estimateOffer, goldLaurelTarget, olympianCall, recommendEquipment, targetChance } from "./planner.js";
import { runPlanningTask } from "./planner-tasks.js";

const held = new Set(["Frost_Strike", "Static_Discharge", "Infernal_Soul", "Shadow_Presence"]);
const collected = new Set(boons.map(({ id }) => id).filter(id => !["Cold_Fusion", "Electric_Shot"].includes(id)));
const forecast = (modifiers, active = held) => estimateOffer("Zeus", active, collected, modifiers);
const duoChance = offer => targetChance(offer, "Cold_Fusion");
const close = (actual, expected) => assert.ok(Math.abs(actual - expected) < 1e-9, `${actual} != ${expected}`);

test("Gods’ Legacy and rarity bonuses favor eligible special boons", () => {
  const base = forecast();
  const legacy = forecast({ godsLegacy: 10 });
  close(duoChance(base), 1 - 0.88 ** 2);
  close(duoChance(legacy), 1 - 0.78 ** 2);
  assert.ok(targetChance(legacy, "Electric_Shot") < targetChance(base, "Electric_Shot"));
  const boosted = forecast({ godsLegacy: 10, rarityBonus: 10 }, new Set([...held, "Thunder_Signet"]));
  close(duoChance(boosted), 1 - 0.58 ** 2);
  assert.equal(duoChance(forecast({ godsLegacy: 10, trial: true })), 0);
});

test("Approval Process hides options after the draw", () => {
  const base = forecast({ godsLegacy: 10 });
  for (const approvalProcess of [1, 2]) {
    const limited = forecast({ godsLegacy: 10, approvalProcess });
    assert.equal(limited.options, 3 - approvalProcess);
    close(duoChance(limited), duoChance(base) * limited.options / 3);
    assert.ok(limited.chance < base.chance);
  }
});

test("encounter recommendations automatically account for future offers", () => {
  const offer = runPlanningTask("encounter", { god: "Zeus", held, collected, offered: ["Thunder_Flourish"] });
  assert.equal(offer.forecast, undefined);
  assert.deepEqual(offer.ranked.map(({ boon }) => boon.id), ["Thunder_Flourish"]);
  assert.equal(offer.ranked[0].nextOffer, undefined);
  assert.ok(offer.ranked[0].futureOffer.chance > 0);

  const missingSeaStorm = new Set(boons.map(({ id }) => id).filter(id => id !== "Sea_Storm"));
  const seaStormSetup = {
    god: "Zeus",
    held: new Set(["Tempest_Strike"]),
    collected: missingSeaStorm,
    offered: ["Thunder_Flourish", "Lightning_Reflexes"],
  };
  const automatic = runPlanningTask("encounter", seaStormSetup).ranked;
  const boosted = runPlanningTask("encounter", { ...seaStormSetup, modifiers: { godsLegacy: 10 } }).ranked;
  assert.equal(automatic[0].boon.id, "Thunder_Flourish");
  assert.ok(automatic[0].futureOffer.specialChance > 0);
  assert.equal(automatic[1].futureOffer.specialChance, 0);
  assert.ok(boosted[0].futureOffer.specialChance > automatic[0].futureOffer.specialChance);
  assert.ok(boosted[0].score > automatic[0].score);
});

test("a tracked target enters the pick score with its own probability", () => {
  const args = { god: "Zeus", forecastGod: "Zeus", held, collected,
    offered: ["Thunder_Flourish"], modifiers: { godsLegacy: 10 } };
  const general = runPlanningTask("encounter", args);
  const tracked = runPlanningTask("encounter", { ...args, target: "Cold_Fusion" });
  const [pick] = tracked.ranked;
  const [generalPick] = general.ranked;
  assert.deepEqual(pick.nextOffer, generalPick.nextOffer);
  const generalAdjustment = 2 * (pick.nextOffer.chance - tracked.forecast.chance) +
    0.5 * (pick.nextOffer.coreChance - tracked.forecast.coreChance);
  const targetAdjustment = 1.25 * (pick.nextOffer.chance - tracked.forecast.chance) +
    0.25 * (pick.nextOffer.coreChance - tracked.forecast.coreChance) + duoChance(pick.nextOffer) - duoChance(tracked.forecast);
  close(pick.score - generalPick.score, targetAdjustment - generalAdjustment);
});

test("Dark Foresight adjusts the room reward target", () => {
  close(goldLaurelTarget(), 0.55);
  close(goldLaurelTarget(10), 0.75);
});

test("Hades’ Aid replaces the Call pool and redistributes the other offer probabilities", () => {
  const core = new Set(["Lightning_Strike", "Thunder_Flourish", "Electric_Shot", "Thunder_Dash"]);
  const withSigil = new Set([...core, sigilOfTheDead]);
  const uncollected = new Set();
  const plain = estimateOffer("Zeus", core, uncollected);
  const equipped = estimateOffer("Zeus", withSigil, uncollected);

  assert.equal(equipped.eligible, plain.eligible + 1);
  assert.equal(targetChance(equipped, "Zeus_Aid"), 0);
  assert.ok(targetChance(plain, "Zeus_Aid") > 0);
  assert.ok(targetChance(equipped, "Billowing_Strength") > 0);
  assert.ok(targetChance(equipped, "Clouded_Judgment") > 0);
  assert.ok(targetChance(equipped, "Heavens_Vengeance") < targetChance(plain, "Heavens_Vengeance"));
  assert.equal(olympianCall(withSigil), undefined);
  assert.equal(olympianCall(new Set(["Zeus_Aid"])), byId.Zeus_Aid);
});

test("Hades’ Aid filters incompatible options even when they were entered manually", () => {
  const active = new Set(["Heartbreak_Flourish", "Lightning_Strike"]);
  const withSigil = new Set([...active, sigilOfTheDead]);
  const offered = ["Zeus_Aid", "Smoldering_Air", "Billowing_Strength"];
  const result = runPlanningTask("encounter", { god: "Zeus", held: withSigil, collected: new Set(), offered });
  const impact = compareSigil({ held: active, collected: new Set(), current: "" });

  assert.deepEqual(result.ranked.map(({ boon }) => boon.id), ["Billowing_Strength"]);
  assert.ok(canAppear(byId.Smoldering_Air, active));
  assert.ok(!canAppear(byId.Smoldering_Air, withSigil));
  assert.ok(impact.unlocks.includes(byId.Billowing_Strength));
  assert.ok(impact.blocked.includes(byId.Zeus_Aid));
  assert.ok(impact.blocked.includes(byId.Smoldering_Air));
});

test("switching away from Hades’ Aid reopens the Call pool without giving Hades a god guarantee", () => {
  const completed = new Set(boons.filter(({ id }) => id !== "Zeus_Aid").map(({ id }) => id));
  const swaps = runPlanningTask("keepsakes", {
    held: new Set([sigilOfTheDead, "Lightning_Strike"]),
    collected: completed, current: sigilOfTheDead, spent: new Set(),
  });
  assert.ok(swaps.every(({ keepsake }) => keepsake !== sigilOfTheDead));
  const zeus = swaps.find(({ keepsake }) => keepsake === "Thunder_Signet");
  assert.ok(targetChance(zeus.forecast, "Zeus_Aid") > 0);
});

test("opening equipment can recommend Hades’ Aid to satisfy a Call prerequisite", () => {
  const current = { weapon: "Rail", aspect: "Lucifer", keepsake: "", presence: "Shadow_Presence", cast: "Infernal_Soul" };
  const completed = new Set([...boons, ...hammerUpgrades].filter(({ id }) => id !== "Billowing_Strength").map(({ id }) => id));
  assert.equal(recommendEquipment({ collected: completed, current })?.keepsake, sigilOfTheDead);
});

test("equipment suggestions keep the weapon aspect required by a missing boon", () => {
  const current = { weapon: "Rail", aspect: "Lucifer", keepsake: "", presence: "Shadow_Presence", cast: "Infernal_Soul" };
  const completed = new Set([...boons.filter(boon => boon.id !== "Passion_Flare"),
    ...hammerUpgrades.filter(boon => boon.weapon !== "Rail")].map(boon => boon.id));
  assert.deepEqual(recommendEquipment({ collected: completed, current }), {
    weapon: "Shield", aspect: "Beowulf", keepsake: "Eternal_Rose"
  });
});

test("equipment suggestions respect the selected Mirror talent", () => {
  const current = { weapon: "Rail", aspect: "Lucifer", keepsake: "", presence: "Shadow_Presence", cast: "Infernal_Soul" };
  const completed = new Set([...boons.filter(boon => boon.id !== "Auto_Reload"), ...hammerUpgrades].map(boon => boon.id));
  assert.equal(recommendEquipment({ collected: completed, current }), undefined);
  assert.ok(recommendEquipment({ collected: completed, current: { ...current, cast: "Stygian_Soul" } }));
});
