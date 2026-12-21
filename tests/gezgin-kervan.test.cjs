const { test } = require("node:test");
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { join } = require("node:path");
const { runInNewContext } = require("node:vm");
const window = {};
runInNewContext(readFileSync(join(__dirname, "../src/games/kervanci/gezgin-kervan.js"), "utf8"), { window });
test("Gezgin ve üç deve yolu izler, girişte ve çıkışta solar", () => {
  const traveler = window.KervanciTraveler.create([[0, 0], [500, 0], [500, 500]]);
  traveler.update(1);
  assert.equal(traveler.members().length, 1);
  assert.ok(traveler.members()[0].opacity < 1);
  traveler.update(20);
  const members = traveler.members();
  assert.equal(members.length, 4);
  assert.equal(members[0].leader, true);
  assert.equal(members[0].x, 500);
  assert.equal(members[0].y, 172);
  traveler.update(12);
  assert.ok(traveler.members()[0].opacity < 1);
});
test("Ganimetsiz gezgin bir dakika sonra yeniden başlar", () => {
  const traveler = window.KervanciTraveler.create([[0, 0], [320, 0]]);
  traveler.update(20);
  assert.equal(traveler.members().length, 0);
  traveler.update(59);
  assert.equal(traveler.members().length, 0);
  traveler.update(2);
  assert.equal(traveler.members().length, 1);
});

test("Eski kayıtta biber bir kez tanıtılır ve tüm stok sabah yenilenir", () => {
  const world = { travelerStock: { honey: 2, chili: 0, arrow: 3 }, travelerMorning: 0 };
  assert.equal(window.KervanciTraveler.refreshStock(world, 1, 360), true);
  assert.equal(world.travelerStock.chili, 2);
  world.travelerStock.chili = 0;
  assert.equal(window.KervanciTraveler.refreshStock(world, 1, 400), false);
  assert.equal(world.travelerStock.chili, 0);
  assert.equal(window.KervanciTraveler.refreshStock(world, 2, 300), true);
  assert.equal(world.travelerStock.chili, 2);
  assert.equal(world.travelerStock.honey, 2);
  assert.equal(world.travelerStock.arrow, 20);
});
