import assert from "node:assert/strict";
import { test } from "node:test";
import { boons, hammerUpgrades } from "./data.js";
import { estimateOffer, goldLaurelTarget, recommendEquipment, targetChance } from "./planner.js";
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

test("encounter recommendations work without a future deity", () => {
  const offer = runPlanningTask("encounter", { god: "Zeus", held, collected, offered: ["Thunder_Flourish"] });
  assert.equal(offer.forecast, undefined);
  assert.deepEqual(offer.ranked.map(({ boon }) => boon.id), ["Thunder_Flourish"]);
  assert.equal(offer.ranked[0].nextOffer, undefined);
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
