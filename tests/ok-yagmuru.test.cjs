// Run with node --test tests/ok-yagmuru.test.cjs
const { test } = require("node:test");
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { runInNewContext } = require("node:vm");
const { join } = require("node:path");

const window = {};
runInNewContext(readFileSync(join(__dirname, "../src/games/kervanci/ok-yagmuru.js"), "utf8"), { window });
const player = { x: 500, y: 500, facing: 0 };
const map = { width: 1920, height: 1440 };
const origin = { ...player, angle: 0 };

test("Düşüş ve saplanma sesleri her dalgada bir kez zamanlanır", () => {
  const events = [];
  const hud = { querySelector: () => ({}), style: { setProperty() {} }, setAttribute() {}, dataset: {} };
  const rain = window.KervanciArrowRain.create({
    world: {}, hud, onWave() {},
    onFall: () => events.push("fall"), onImpact: () => events.push("impact")
  });
  rain.prepare(player, null, 355, map);
  rain.release(0, origin, 1);
  for (let t = 0; t <= 3500; t += 10) rain.update(t, false);
  assert.deepEqual(events, Array.from({ length: 5 }, () => ["fall", "impact"]).flat());
});

function setup(world = {}) {
  const hits = [];
  const counter = {};
  const hud = { dataset: {}, querySelector: () => counter, style: { setProperty() {} }, setAttribute() {} };
  const rain = window.KervanciArrowRain.create({
    world, hud, onWave: (center, radius, damage, now) => hits.push({ center, radius, damage, now })
  });
  return { rain, hits, world, counter, hud };
}

test("Hedef, menzil ve her dalganın ilk isabeti", () => {
  const { rain, hits } = setup();
  const pointer = { x: 1500, y: 500 };
  const center = rain.prepare(player, pointer, 355, map);
  assert.equal(center.x, 855);
  pointer.x = 100;
  rain.release(1000, origin, 1.5);
  rain.update(1459, false);
  assert.equal(hits.length, 0);
  for (let i = 0; i < 5; i++) {
    const now = 1460 + 600 * i;
    rain.update(now, false);
    rain.update(now, false);
    assert.equal(hits.length, i + 1);
    assert.deepEqual(hits[i], { center, radius: 96, damage: 1.5, now });
    assert.equal(hits[i].center.x, 855);
  }
  rain.update(8000, false);
  assert.equal(hits.length, 5);
});

test("Duraklatma, kare atlama ve 30 saniyelik bekleme", () => {
  const { rain, hits, world, counter, hud } = setup();
  const center = rain.prepare(player, null, 355, map);
  assert.equal(center.x, 660);
  rain.release(0, origin, 1);
  rain.update(60000, true);
  assert.equal(world.arrowRainMs, 30000);
  assert.equal(hits.length, 0);
  rain.update(65000, false);
  assert.equal(hits.length, 5);
  rain.update(89999, false);
  rain.updateHud(true);
  assert.equal(counter.textContent, 1);
  assert.equal(hud.dataset.state, "wait");
  rain.update(90000, false);
  rain.updateHud(true);
  assert.equal(rain.remaining, 0);
  assert.equal(hud.dataset.state, "ready");
});

test("Hazırlık iptali, harita değişimi ve kayıt yükleme", () => {
  const { rain, hits, world } = setup();
  rain.prepare(player, null, 355, map);
  rain.clear();
  assert.equal(rain.pending, false);
  assert.equal(rain.remaining, 0);
  rain.prepare(player, null, 355, map);
  rain.release(100, origin, 1);
  rain.clear();
  rain.update(1100, false);
  assert.equal(hits.length, 0);
  const restored = setup(JSON.parse(JSON.stringify(world)));
  restored.rain.update(90000, false);
  assert.equal(restored.rain.remaining, 29);
  restored.rain.update(91000, false);
  assert.equal(restored.rain.remaining, 28);
  assert.equal(restored.hits.length, 0);
});
