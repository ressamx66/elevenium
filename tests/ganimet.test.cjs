const { test } = require("node:test");
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { join } = require("node:path");
const { runInNewContext } = require("node:vm");
const window = {};
runInNewContext(readFileSync(join(__dirname, "../src/games/kervanci/ganimet.js"), "utf8"), { window });
const loot = window.KervanciLoot;
test("Ganimet yere indikten sonra 30 saniye alınabilir", () => {
  const drop = loot.mark({ amount: 3 }, 1000, 405);
  assert.equal(loot.available(drop, 1404), false);
  assert.equal(loot.available(drop, 1405), true);
  assert.equal(loot.available(drop, 31404), true);
  assert.equal(loot.available(drop, 31405), false);
  const drops = [drop];
  assert.equal(loot.prune(drops, 31405), true);
  assert.equal(drops.length, 0);
});
test("Eski kayıtlar süre kazanır ve kayıtlı son tarih korunur", () => {
  const drops = [{ amount: 1 }];
  assert.equal(loot.prune(drops, 5000), true);
  assert.equal(drops[0].expiresAt, 35000);
  assert.equal(loot.prune(drops, 34000), false);
  assert.equal(loot.prune(drops, 40000), true);
});
