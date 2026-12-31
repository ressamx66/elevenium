const { test } = require("node:test");
const assert = require("node:assert/strict");
const { readFileSync, existsSync } = require("node:fs");
const { join } = require("node:path");
const { runInNewContext } = require("node:vm");

function load(route) {
  const location = { search: "?" + route + "=1", href: "file:///index.html?" + route + "=1" };
  const context = { window: {}, location, URL, URLSearchParams, Image: class {} };
  for (const name of ["taif", "yaban-hayati", "bolge-ayarlari", "arazi", "bolge-uretimi",
    "suruler", "kirsal-cevre", "taif-cayirlari", "taif-kirsali", "uretim-cadiri"]) {
    const file = join(__dirname, "../src/games/kervanci", name + ".js");
    runInNewContext(readFileSync(file, "utf8"), context, { filename: file });
  }
  return context.window;
}

for (const route of ["kirsal2", "kirsal3"]) {
  test(route + " çadırı merkezde ve girişine yürünebilir", () => {
    const w = load(route), api = w.KervanciUretimCadiri;
    const place = api.placeFor({ map: "rural" }, route);
    const map = w.KervanciMaps.rural;
    assert.equal(place.id, "fieldworkshop");
    assert.equal(api.placeFor({ map: "taif", region: "taif" }), null);
    assert.equal(api.placeFor({ map: "rural", region: "bakir" }), null);
    assert.equal(api.placeFor({ map: "rural", region: route }), place);
    assert.ok(Math.abs(place.x + place.w / 2 - map.width / 2) < 100);
    const x = place.x + place.w / 2, y = place.y + place.h + 25;
    assert.ok(!map.landscape.obstacleAt(x, y, 14), "Çadır kapısı araziye çarpmamalı");
    assert.ok(existsSync(join(__dirname, "../assets/image", place.image)));
  });
}

test("T1 kişisel üretim ve T2 çadırda parça parça teslim çalışır", () => {
  const state = { dirhem: 1000, stats: { thirst: { current: 100, max: 100 } } };
  const window = { KervanciSave: { state, save() {} }, dispatchEvent() {} };
  const element = () => ({ dataset: {}, style: {}, append() {}, before() {}, after() {},
    addEventListener() {}, setAttribute() {} });
  const context = { window, document: { getElementById: element, createElement: element }, Event, CustomEvent };
  for (const file of ["taif.js", "ibadet.js", "yaban-hayati.js", "kaynak.js"])
    runInNewContext(readFileSync(join(__dirname, "../src/games/kervanci", file), "utf8"), context);
  const h = window.KervanciKaynak;
  h.addItem("wood1", 30);
  assert.equal(h.craftSelfTool("axe"), "ok");
  assert.equal(h.craftSelfTool("pickaxe"), "ok");
  assert.equal(state.dirhem, 994);
  h.addItem("wood2", 30);
  assert.equal(h.deliverTool("axe2", [], "wood2"), "partial");
  h.addItem("stone", 40);
  assert.equal(h.deliverTool("axe2", [], "stone"), "partial");
  h.addItem("stone", 35);
  assert.equal(h.completeTool("axe2"), "ok");
  assert.equal(h.count("axe2"), 1);
  assert.equal(state.dirhem, 987);
  assert.equal(h.previewTool("pickaxe2"), "locked");
  h.miningProgress.levels.pickaxe = 6;
  assert.equal(h.previewTool("pickaxe2"), "missing");
  assert.equal(h.toolRecipes.pickaxe2.shop, "fieldworkshop");
});
