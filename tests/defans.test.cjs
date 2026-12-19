const { test } = require("node:test");
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { join } = require("node:path");
const { runInNewContext } = require("node:vm");
const window = {};
runInNewContext(readFileSync(join(__dirname, "../src/games/kervanci/defans.js"), "utf8"), { window });
function setup(world = {}) {
  let saves = 0;
  const shield = window.KervanciDefense.create({ world, save() { saves++; } });
  return { shield, world, get saves() { return saves; } };
}
test("Düşman hasarı üç saniye engellenir, diğer kaynaklar etkilenmez", () => {
  const { shield } = setup();
  assert.equal(shield.cast(0), true);
  for (const attack of ["normal", "menzilli", "alan"]) {
    assert.equal(shield.damage(9, "enemy", attack), 0);
  }
  assert.equal(shield.damage(9, "environment"), 9);
  shield.update(2999, false);
  assert.equal(shield.damage(9, "enemy"), 0);
  shield.update(3000, false);
  assert.equal(shield.damage(9, "enemy"), 9);
});
test("Tekrarlama, bekleme ve duraklatma", () => {
  const { shield, world, saves } = setup();
  assert.equal(shield.cast(100), true);
  assert.equal(world.defenseMs, 30000);
  assert.equal(shield.cast(1100), false);
  assert.equal(shield.activeMs, 2000);
  shield.update(80000, true);
  assert.equal(shield.activeMs, 2000);
  shield.update(82000, false);
  assert.equal(shield.activeMs, 0);
  shield.update(108999, false);
  assert.equal(shield.cast(108999), false);
  assert.equal(shield.cast(109000), true);
});
test("Ölümde koruma temizlenir ve kayıt bekleme süresini taşır", () => {
  const { shield, world } = setup();
  shield.cast(0);
  shield.update(5000, false);
  shield.clear();
  assert.equal(shield.damage(4, "enemy"), 4);
  const restored = setup(JSON.parse(JSON.stringify(world))).shield;
  assert.equal(restored.activeMs, 0);
  assert.equal(restored.remaining, 25000);
  assert.equal(restored.cast(0), false);
});
