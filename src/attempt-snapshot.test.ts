import assert from "node:assert/strict";
import { test } from "node:test";
import { captureAttempt, restoreAttempt } from "./attempt-snapshot";
import type { Door } from "./domain";
import { runPanes } from "./navigation";
import { normalizeProgress, parseBackup } from "./progress";

test("undo restores the attempt and its controls without reverting the catalog", () => {
  const progress = normalizeProgress({
    run: ["Lightning_Strike"],
    spentKeepsakes: ["Thunder_Signet"],
    shop: { stock: ["Zeus"], pending: "Zeus" },
  });
  const view = {
    pane: runPanes.rewards.id,
    comparing: true,
    offered: ["Thunder_Flourish"],
    doors: ["Charon"] as Door[],
    runSearch: "bolt",
    rarityBonus: 20,
    purgeOffers: ["Lightning_Strike"],
  };
  const snapshot = captureAttempt(progress, view);
  progress.run.length = 0;
  progress.shop?.stock.pop();
  progress.spentKeepsakes.length = 0;
  progress.collected.push("Electric_Shot");
  view.doors.length = 0;
  view.runSearch = "";
  view.rarityBonus = 0;
  restoreAttempt(progress, view, snapshot);
  assert.deepEqual(progress.run, ["Lightning_Strike"]);
  assert.deepEqual(progress.shop?.stock, ["Zeus"]);
  assert.deepEqual(progress.spentKeepsakes, ["Thunder_Signet"]);
  assert.deepEqual(progress.collected, ["Electric_Shot"]);
  assert.deepEqual(view.doors, ["Charon"]);
  assert.equal(view.runSearch, "bolt");
  assert.equal(view.rarityBonus, 20);
});

test("version 1 backups validate settings and infer a missing weapon from its aspect", () => {
  const state = {
    run: [],
    collected: [],
    spentKeepsakes: [],
    aspect: "Lucifer",
    godsLegacy: "7",
    approvalProcess: "9",
  };
  const saved = parseBackup(
    JSON.stringify({ format: "hades-checklist", version: 1, state }),
  );
  assert.equal(saved.weapon, "Rail");
  assert.equal(saved.aspect, "Lucifer");
  assert.equal(saved.godsLegacy, "7");
  assert.equal(saved.approvalProcess, "0");
});

test("backups keep collection order and dates for the unlock history", () => {
  const state = {
    collected: [
      "Lightning_Strike",
      "Electric_Shot",
    ],
    run: ["Electric_Shot"],
    spentKeepsakes: [],
  };
  const backup = (state: unknown) =>
    parseBackup(
      JSON.stringify({ format: "hades-checklist", version: 1, state }),
    );

  const legacy = backup(state);
  assert.deepEqual(legacy.collected, state.collected);
  assert.deepEqual(legacy.collectedAt, {});

  const time = Date.UTC(2026, 11, 1);
  const saved = backup({
    ...state,
    collectedAt: {
      Lightning_Strike: 9e15,
      Electric_Shot: time,
      Thunder_Flourish: time,
    },
  });
  assert.deepEqual(saved.collected, state.collected);
  assert.deepEqual(saved.collectedAt, { Electric_Shot: time });
});
