const { test } = require("node:test");
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { join } = require("node:path");
const { runInNewContext } = require("node:vm");

function createGame() {
  const element = () => ({ dataset: {}, style: {}, append() {}, before() {}, after() {}, addEventListener() {}, setAttribute() {} });
  const state = { dirhem: 1000, stats: { thirst: { current: 100, max: 100 } } };
  const window = {
    KervanciSave: { state, save() {} },
    KervanciMaps: { rural: { width: 4000, height: 4000, exit: { x: 0, y: 0 }, enemySpawn: { x: 0, y: 0 } } },
    dispatchEvent() {}
  };
  const context = { window, document: { getElementById: element, createElement: element }, Event, CustomEvent };
  for (const file of ["ibadet.js", "kaynak.js"]) {
    runInNewContext(readFileSync(join(__dirname, "../src/games/kervanci", file), "utf8"), context);
  }
  return window.KervanciKaynak;
}

test("Ağaç aralıklı kesilir, ödüller bir kez oluşur ve kısmi toplanır", () => {
  const game = createGame();
  const tree = game.world.nodes.find(node => node.kind === "wood");
  let now = 1000000;
  for (let hit = 1; hit <= 40; hit++) {
    assert.equal(game.collect(tree, now, "axe", [], { x: tree.x - 10 }), true);
    assert.equal(game.collect(tree, now + 1, "axe"), false);
    now += 500;
    if ([12, 24, 36].includes(hit)) assert.equal(game.count("wood"), hit / 12);
  }
  assert.equal(tree.tree.state, "FALLING");
  game.updateTrees(now + game.treeSettings.fallMs);
  assert.equal(tree.tree.state, "STUMP");
  assert.equal(game.treeDrops.reduce((sum, drop) => sum + drop.count, 0), 7);
  game.updateTrees(now + game.treeSettings.fallMs + 200);
  assert.equal(game.treeDrops.length, 4);
  game.world.bag.fill({ kind: "stone", count: 100 });
  game.world.quick.fill({ kind: "stone", count: 1 });
  game.world.quick[0] = { kind: "wood", count: 46 };
  game.world.bag.fill(null);
  game.updateTrees(now + game.treeSettings.fallMs + 700, () => false, () => true, game.treeDrops.at(-1));
  assert.equal(game.count("wood") <= 50, true);
  game.updateTrees(now + 200000);
  assert.equal(tree.tree.state, "STANDING");
  assert.equal(game.treeDrops.length, 0);
});
