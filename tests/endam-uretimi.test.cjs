const { test } = require("node:test");
const assert = require("node:assert/strict");
const { readFileSync, existsSync } = require("node:fs");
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
  const h = window.KervanciKaynak;
  h.consume({ arrow: h.count("arrow") }); // Isolate crafting from starter ammunition.
  return { h, state };
}

test("Sekiz endam tarifi aynı tier parçaları ve doğru dükkânları kullanır", () => {
  const { h } = inventory();
  for (const set of h.arrowRecipes) {
    const { tier, tip, shaft, feather, endam } = set;
    const recipes = h.toolRecipes;
    assert.equal(set.selfCraft, tier <= 2);
    assert.equal(recipes[tip].shop, tier <= 2 ? "inventory" : tier >= 7 ? "jeweler" : "blacksmith");
    assert.equal(recipes[shaft].shop, tier <= 2 ? "inventory" : "carpenter");
    assert.equal(recipes[feather].shop, tier <= 2 ? "inventory" : "fletcher");
    assert.equal(recipes[endam].shop, tier <= 2 ? "inventory" : "fletcher");
    assert.deepEqual(Object.keys(recipes[endam].needs), [tip, shaft, feather]);
    assert.equal(recipes[endam].amount, 5);
    for (const id of [tip, shaft, feather, endam]) {
      assert.equal(h.items[id].tier, tier);
      const file = join(__dirname, "../assets/image", h.items[id].icon);
      assert.ok(existsSync(file));
      assert.equal(readFileSync(file)[25], 6);
    }
  }
});

test("T1 ve T2 çantada üretilir, farklı tier parça montajda kullanılamaz", () => {
  const { h, state } = inventory();
  for (const id of ["wood1", "featherQuail", "wood2", "stone", "featherLark"]) h.addItem(id);
  h.addItem("wood1");
  for (const tier of [1, 2]) {
    for (const kind of ["arrowTip", "arrowShaft", "arrowFletching"]) {
      assert.equal(h.completeTool(kind + tier), "ok");
    }
  }
  assert.equal(h.completeTool("endam1"), "ok");
  assert.equal(h.count("endam1"), 5);
  assert.equal(h.count("arrow"), 5);
  assert.equal(h.takeArrow(), "endam1");
  assert.equal(h.count("endam1"), 4);
  assert.equal(h.completeTool("endam2"), "ok");
  assert.equal(h.count("endam2"), 5);
  assert.equal(state.dirhem, 10000);
  h.addItem("arrowTip3");
  h.addItem("arrowShaft4");
  h.addItem("arrowFletching3");
  assert.equal(h.completeTool("endam3"), "missing");
  assert.equal(h.count("arrowTip3"), 1);
});

test("Ücret ve malzeme yalnızca başarılı üretimde düşer, eski oklar kullanılabilir", () => {
  const { h, state } = inventory();
  for (const id of ["arrowTip3", "arrowShaft3", "arrowFletching3"]) h.addItem(id);
  const fee = h.toolRecipes.endam3.price;
  state.dirhem = fee - 1;
  assert.equal(h.completeTool("endam3"), "money");
  assert.equal(h.count("arrowTip3"), 1);
  state.dirhem = fee;
  assert.equal(h.completeTool("endam3"), "ok");
  assert.equal(state.dirhem, 0);
  h.addItem("arrow");
  assert.equal(h.count("arrow"), 6);
  for (let i = 0; i < 6; i++) assert.ok(h.takeArrow());
  assert.equal(h.takeArrow(), null);
});
