const { test } = require("node:test");
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { join } = require("node:path");
const { runInNewContext } = require("node:vm");
const window = {};
runInNewContext(readFileSync(join(__dirname, "../src/games/kervanci/binekler.js"), "utf8"), { window });
const { catalog, steer } = window.KervanciMounts;

test("Devekuşu en çevik, fil en ağır binektir", () => {
  assert.equal(catalog.ostrich.agility, 150);
  assert.equal(Math.max(...Object.values(catalog).map(a => a.agility)), 150);
  assert.equal(Math.min(...Object.values(catalog).map(a => a.agility)), 20);
});

test("Dönüş hızı çevikliğe bağlıdır ve ters yönde önce dönülür", () => {
  const bird = steer(catalog.ostrich, 0, Math.PI / 2, .1);
  const elephant = steer(catalog.elephant, 0, Math.PI / 2, .1);
  assert.ok(bird.heading > elephant.heading);
  assert.equal(steer(catalog.horse, 0, Math.PI, .01).speedFactor, 0);
  assert.equal(steer(catalog.horse, 0, 0, .1).speedFactor, 1);
  assert.ok(steer(catalog.horse, 0, 1, .1, true).heading < steer(catalog.horse, 0, 1, .1).heading);
  assert.ok(steer(catalog.ostrich, 0, 1, .1).speedFactor > steer(catalog.elephant, 0, 1, .1).speedFactor);
});

test("Dönüş 30, 60 ve 144 FPS'de aynı süre sonunda aynı yöne ulaşır", () => {
  for (const fps of [30, 60, 144]) {
    let heading = 0;
    for (let i = 0; i < fps; i++) heading = steer(catalog.elephant, heading, Math.PI / 3, 1 / fps).heading;
    assert.ok(Math.abs(heading - Math.PI / 3) < 1e-9);
    heading = 0;
    for (let i = 0; i < fps / 3; i++) heading = steer(catalog.ostrich, heading, Math.PI, 1 / fps).heading;
    assert.ok(Math.abs(heading - 5.6 / 3) < 1e-9);
  }
});
