const { test } = require("node:test");
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { join } = require("node:path");
const { runInNewContext } = require("node:vm");

function inventory() {
  const state = { dirhem: 10000, stats: { thirst: { current: 100, max: 100 } } };
  const window = { KervanciSave: { state, save() {} }, dispatchEvent() {} };
  const element = () => ({ dataset: {}, style: {}, append() {}, before() {}, after() {},
    addEventListener() {}, setAttribute() {} });
  const context = { window, document: { getElementById: element, createElement: element }, Event, CustomEvent };
  for (const file of ["taif.js", "ibadet.js", "yaban-hayati.js", "kaynak.js"]) {
    runInNewContext(readFileSync(join(__dirname, "../src/games/kervanci", file), "utf8"), context);
  }
  return { h: window.KervanciKaynak, state };
}

test("Tüm kalkanların usta ve kişisel tarifleri ayrıdır", () => {
  const { h } = inventory();
  for (let tier = 1; tier <= 8; tier++) {
    const id = "shield" + tier, shop = h.toolRecipes[id], own = h.selfShieldRecipes[id];
    assert.equal(shop.shop, "shieldmaster");
    assert.ok(own.price > 0);
    for (const [material, amount] of Object.entries(shop.needs)) {
      assert.equal(own.needs[material], Math.ceil(amount * 1.5));
    }
  }
});

test("Kişisel üretim malzeme ve sarf giderini düşer", () => {
  const { h, state } = inventory();
  h.addItem("wood1", 30);
  const before = state.dirhem;
  assert.equal(h.previewSelfShield("shield1"), "ok");
  assert.equal(h.craftSelfShield("shield1"), "ok");
  assert.equal(h.count("shield1"), 1);
  assert.equal(h.count("wood1"), 0);
  assert.equal(state.dirhem, before - h.selfShieldRecipes.shield1.price);
});

test("Parça parça ayırma, iade ve usta siparişi birbirine karışmaz", () => {
  const { h, state } = inventory();
  h.addItem("wood2", 30);
  assert.equal(h.saveSelfShieldMaterials("shield2"), "partial");
  assert.equal(h.toolOrders["self:shield2"].wood2, 30);
  h.addItem("stone", 30);
  assert.equal(h.craftSelfShield("shield2"), "ok");
  assert.equal(h.count("shield2"), 1);
  assert.equal(h.toolOrders["self:shield2"], undefined);
  h.addItem("wood2", 10);
  h.saveSelfShieldMaterials("shield2");
  assert.equal(h.refundSelfShield("shield2"), "ok");
  assert.equal(h.count("wood2"), 10);
  h.addItem("wood1", 20);
  h.deliverTool("shield1", [], "wood1");
  h.addItem("wood1", 10);
  h.saveSelfShieldMaterials("shield1");
  assert.equal(h.toolOrders.shield1.wood1, 20);
  assert.equal(h.toolOrders["self:shield1"].wood1, 10);
  state.dirhem = 0;
  assert.equal(h.craftSelfShield("shield1"), "missing");
  assert.equal(h.toolOrders["self:shield1"].wood1, 10);
});
