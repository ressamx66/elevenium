const { test } = require("node:test");
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { join } = require("node:path");
const { runInNewContext } = require("node:vm");
const window = {};
runInNewContext(readFileSync(join(__dirname, "../src/games/kervanci/ok-toplama.js"), "utf8"), { window });
test("Ok gövdeye uzaktan ve kare aralarında isabet eder", () => {
  const contact = window.KervanciArrowDrops.contact;
  const ray = { x: 0, y: -30, dx: 1, dy: 0 };
  assert.ok(Math.abs(contact(ray, 200, -30, 13, 33) - 187) < 1e-9);
  assert.ok(contact({ ...ray, y: -55 }, 200, -30, 13, 33) < 200);
  assert.equal(contact({ ...ray, y: -70 }, 200, -30, 13, 33), Infinity);
  assert.equal(contact({ ...ray, x: 220 }, 200, -30, 13, 33), Infinity);
  assert.equal(contact({ ...ray, x: 200 }, 200, -30, 13, 33), 0);
  assert.ok(Math.abs(contact({ x: 200, y: 30, dx: 0, dy: -1 }, 200, -30, 13, 33) - 27) < 1e-9);
});
test("Ok yalnızca yakında ve çantada yer varsa bir kez alınır", () => {
  const drops = window.KervanciArrowDrops.create();
  drops.drop(10, 10, 0, 0);
  const player = { x: 10, y: 10, radius: 8 };
  let calls = 0;
  drops.update(100, { ...player, x: 100 }, () => ++calls);
  drops.update(200, player, () => 0);
  assert.equal(drops.entries.length, 1);
  drops.update(300, player, () => ++calls);
  drops.update(400, player, () => ++calls);
  assert.equal(calls, 1);
  assert.equal(drops.entries.length, 0);
});
test("Ok 30 saniyede kaybolur ve sahne temizliği çalışır", () => {
  const drops = window.KervanciArrowDrops.create();
  drops.drop(0, 0, 0, 100);
  drops.update(30099, null, () => 0);
  assert.equal(drops.entries.length, 1);
  drops.update(30100, { x: 0, y: 0, radius: 8 }, () => assert.fail());
  assert.equal(drops.entries.length, 0);
  drops.drop(0, 0, 0, 40000);
  drops.clear();
  assert.equal(drops.entries.length, 0);
});

test("Karakter okun ucuna ulaşmadan gövdesine dokunarak alabilir", () => {
  const drops = window.KervanciArrowDrops.create();
  drops.drop(100, 100, 0, 0);
  drops.update(100, { x: 78, y: 100, radius: 8 }, () => 1);
  assert.equal(drops.entries.length, 0);
});
