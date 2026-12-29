const { test } = require("node:test");
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { join } = require("node:path");
const { runInNewContext } = require("node:vm");

const source = readFileSync(join(__dirname, "../src/games/kervanci/kervanci.js"), "utf8");

function extract(name) {
  const start = source.indexOf("  function " + name + "(");
  assert.ok(start >= 0, name);
  return source.slice(start, source.indexOf("\n  }", start) + 4);
}

test("Ölü geyiğe saplanan mızrak E menzilinde bulunur", () => {
  const spear = { x: 125, y: 108, drawY: 92, angle: 0.4, spearStack: { kind: "spear2" } };
  const deer = { x: 100, y: 100, spearDrops: [spear] };
  const context = { world: { map: "rural" }, deer, wildlife: [], player: { x: 125, y: 108, radius: 12 } };
  const find = runInNewContext("(" + extract("nearbyEmbeddedSpear") + ")", context);
  const found = find(500);
  assert.equal(found.animal, deer);
  assert.equal(found.item, spear);
});

test("Mızrağı alma süresi tamamlanınca geyiğin üzerindeki mızrak envantere döner", () => {
  const spear = { x: 125, y: 108, drawY: 92, angle: 0.4, spearStack: { kind: "spear2" } };
  const deer = { x: 100, y: 100, spearDrops: [spear] };
  let recovered = null;
  let saved = false;
  let rendered = false;
  let notice = "";
  const context = {
    deer, wildlife: [], world: { map: "rural" }, player: { x: 125, y: 108, radius: 12 },
    changing: false, document: { hidden: false },
    playerBusy: () => false, SPEAR_PICKUP_MS: 2000,
    harvest: { recoverEquipment(stack) { recovered = stack; return true; }, render() { rendered = true; } },
    save() { saved = true; }, combatNotice(_, text) { notice = text; }
  };
  runInNewContext(
    "let spearPickup = { item: deer.spearDrops[0], started: 0 }; " +
    extract("nearbyEmbeddedSpear") + "\n" + extract("updateSpearPickup") +
    "\nupdateSpearPickup(2000);",
    context
  );
  assert.equal(recovered, spear.spearStack);
  assert.equal(deer.spearDrops.length, 0);
  assert.equal(saved, true);
  assert.equal(rendered, true);
  assert.match(notice, /mızrak/i);
});
