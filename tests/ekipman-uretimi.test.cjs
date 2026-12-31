const { test } = require("node:test");
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { join } = require("node:path");
const { runInNewContext } = require("node:vm");

function load() {
  const state = { dirhem: 10000, stats: { thirst: { current: 100, max: 100 } } };
  const window = { KervanciSave: { state, save() {} }, dispatchEvent() {} };
  const element = () => ({ dataset: {}, style: {}, append() {}, before() {}, after() {},
    addEventListener() {}, setAttribute() {} });
  const context = { window, document: { getElementById: element, createElement: element }, Event, CustomEvent };
  for (const file of ["taif.js", "ibadet.js", "yaban-hayati.js", "kaynak.js", "uretim-cadiri.js"])
    runInNewContext(readFileSync(join(__dirname, "../src/games/kervanci", file), "utf8"), context);
  return { h: window.KervanciKaynak, tent: window.KervanciUretimCadiri, state };
}

test("T1 kişisel ve T2 çadır tarifleri şehir tariflerini korur ve ek malzeme ister", () => {
  const { h } = load();
  for (const [first, second] of [["sword1","sword2"], ["spear1","spear2"], ["knife1","knife2"], ["bow","bow2"]]) {
    assert.ok(h.selfToolRecipes[first]);
    assert.equal(h.fieldToolRecipes[second].shop, "fieldworkshop");
    assert.notEqual(h.toolRecipes[second].shop, "fieldworkshop");
    assert.ok(h.fieldToolRecipes[second].price > h.toolRecipes[second].price);
    if (second !== "bow2") for (const [id, n] of Object.entries(h.toolRecipes[second].needs))
      assert.ok(h.fieldToolRecipes[second].needs[id] > n);
  }
  assert.ok(h.fieldToolRecipes.shield2);
  assert.ok(h.selfShieldRecipes.shield1 && h.selfShieldRecipes.shield8);
});

test("Kişisel ve çadır siparişleri şehir siparişlerinden bağımsızdır", () => {
  const { h, state } = load();
  h.addItem("wood1", h.selfToolRecipes.sword1.needs.wood1);
  assert.equal(h.craftSelfTool("sword1"), "ok");
  const recipe = h.fieldToolRecipes.sword2;
  h.addItem("wood2", recipe.needs.wood2);
  assert.equal(h.fieldTransaction("sword2", [], "deliver"), "partial");
  assert.ok(h.toolOrders["field:sword2"]);
  assert.equal(h.toolOrders.sword2, undefined);
  h.addItem("stone", recipe.needs.stone);
  const before = state.dirhem;
  assert.equal(h.fieldTransaction("sword2"), "ok");
  assert.equal(state.dirhem, before - recipe.price);
  assert.equal(h.count("sword2"), 1);
  assert.equal(h.toolOrders["field:sword2"], undefined);
});

test("Avcı kement için 20 hurma lifi tüketir", () => {
  const { h } = load();
  assert.equal(h.toolRecipes.lasso.shop, "hunter");
  h.addItem("wildPalmFiber", 19);
  assert.equal(h.completeTool("lasso"), "missing");
  h.addItem("wildPalmFiber", 1);
  assert.equal(h.completeTool("lasso"), "ok");
  assert.equal(h.count("wildPalmFiber"), 0);
  assert.equal(h.count("lasso"), 1);
});

test("Çadırın eliptik girişi çizim ve etkileşim için ortaktır", () => {
  const { tent } = load();
  const p = tent.placeFor({ map: "rural" }, "kirsal2");
  assert.equal(p.name, "T1 Üretim Çadırı");
  const e = tent.entrance(p);
  assert.ok(tent.entranceContains(p, e.x, e.y));
  assert.ok(!tent.entranceContains(p, e.x + e.rx + 1, e.y));
  assert.ok(tent.entranceContains(p, e.x, e.y + e.ry + 5, 14));
});
