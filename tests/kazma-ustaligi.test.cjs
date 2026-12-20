const { test } = require("node:test");
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { join } = require("node:path");
const { runInNewContext } = require("node:vm");

test("Kazma üretimi ve kullanımı önceki ustalıkla açılır, XP ilgili kazmaya yazılır", () => {
  const element = () => ({
    dataset: {}, append() {}, before() {}, after() {}, addEventListener() {}, setAttribute() {}
  });
  const state = { dirhem: 1000 };
  const window = {
    KervanciSave: { state, save() {} },
    KervanciMaps: { rural: { width: 4000, height: 4000, exit: { x: 0, y: 0 }, enemySpawn: { x: 0, y: 0 } } },
    dispatchEvent() {}
  };
  runInNewContext(readFileSync(join(__dirname, "../src/games/kervanci/kaynak.js"), "utf8"), {
    window, document: { getElementById: element, createElement: element }, Event
  });
  const game = window.KervanciKaynak;
  const rock = { kind: "stone", hp: 3 };
  assert.equal(game.skillLevel("pickaxe"), 0);
  assert.equal(game.canUsePickaxe("pickaxe"), true);
  assert.equal(game.craftTool("pickaxe2"), "locked");
  assert.equal(game.collect(rock, 1000, "pickaxe2"), false);
  assert.equal(rock.hp, 3);
  assert.equal(game.upgradeMiningSkill("pickaxe"), "xp");

  game.miningProgress.xp.pickaxe = 1200;
  for (const reduction of [.96, .91, .84, .75, .64, .5]) {
    assert.equal(game.upgradeMiningSkill("pickaxe"), "ok");
    assert.equal(game.miningMultiplier("pickaxe"), reduction);
  }
  assert.equal(state.dirhem, 850);
  assert.equal(game.miningProgress.xp.pickaxe, 1200);
  const cargo = [[{ kind: "stone", count: 40 }, { kind: "wood", count: 20 }]];
  assert.equal(game.craftTool("pickaxe2", cargo), "ok");
  assert.equal(game.skillLevel("pickaxe2"), 0);
  assert.equal(game.collect(rock, 2000, "pickaxe2"), true);
  assert.equal(game.miningProgress.xp.pickaxe2, 4);
  assert.equal(game.upgradeMiningSkill("pickaxe2"), "xp");
});
