const { test } = require("node:test");
const assert = require("node:assert/strict");
const { readFileSync, existsSync } = require("node:fs");
const { join } = require("node:path");
const { runInNewContext } = require("node:vm");

const birds = [
  ["quail", "featherQuail", "Bıldırcın", 1],
  ["lark", "featherLark", "Çöl toygarı", 2],
  ["partridge", "featherPartridge", "Keklik", 3],
  ["crow", "featherCrow", "Karga", 4],
  ["stork", "featherStork", "Leylek", 5],
  ["oriole", "featherOriole", "Sarıasma", 6],
  ["hawk", "featherHawk", "Kızıl şahin", 7],
  ["kingfisher", "featherKingfisher", "Yalıçapkını", 8]
];

test("Sekiz kuş kendi tüyünü verir ve tüyler envanterde ayrı PNG kullanır", () => {
  const window = {
    KervanciSave: { state: { dirhem: 1000, stats: { thirst: { current: 100, max: 100 } } }, save() {} },
    KervanciMaps: { rural: { width: 4000, height: 4000, exit: { x: 0, y: 0 }, enemySpawn: { x: 0, y: 0 } } },
    dispatchEvent() {}
  };
  const element = () => ({ dataset: {}, style: {}, append() {}, before() {}, after() {}, addEventListener() {}, setAttribute() {} });
  const context = { window, document: { getElementById: element, createElement: element }, Event, CustomEvent };
  for (const file of ["taif.js", "ibadet.js", "yaban-hayati.js", "kaynak.js"]) {
    runInNewContext(readFileSync(join(__dirname, "../src/games/kervanci", file), "utf8"), context);
  }
  const fauna = window.KervanciFauna, inventory = window.KervanciKaynak;
  for (const [type, id, name, tier] of birds) {
    assert.equal(fauna.species[type].tier, tier);
    assert.ok(fauna.species[type].loot[id] >= 1);
    const item = inventory.items[id];
    assert.equal(item.name, name + " teleği");
    assert.equal(item.tier, tier);
    const file = join(__dirname, "../assets/image", item.icon);
    assert.ok(existsSync(file));
    const png = readFileSync(file);
    assert.equal(png.toString("hex", 0, 8), "89504e470d0a1a0a");
    assert.equal(png[25], 6); // RGBA
    assert.equal(inventory.addItem(id, 1), 1);
    assert.equal(inventory.count(id), 1);
    assert.match(inventory.stackTooltip({ kind: id, count: 1 }), new RegExp("T" + tier));
    const restored = fauna.restoreDrops(type, { plume: 2, gameMeat: 1 });
    assert.equal(restored[id], 2);
    assert.equal(restored.plume, undefined);
    assert.equal(restored.gameMeat, 1);
  }
  assert.equal(fauna.restoreDrops("vulture", { plume: 2 }).plume, 2);
});

test("Üretilen kuşlar tüyleriyle aynı tier değerini taşır ve bölge tavanına uyar", () => {
  const window = {};
  runInNewContext(readFileSync(join(__dirname, "../src/games/kervanci/yaban-hayati.js"), "utf8"), { window, Math });
  const fauna = window.KervanciFauna;
  const sites = [{ x: 500, y: 500, vegetation: .5, moisture: .5, rockiness: .5, slope: .5 }];
  for (const [type, , , tier] of birds) {
    const group = fauna.species[type].group;
    const map = { id: "test", tier: 8, biome: "desert", spawn: { x: 0, y: 0 },
      herbivoresType: "auto", predatorsType: "auto", [group + "Type"]: type };
    const populate = () => fauna.populate(map, g => g === group ? 1 : 0, sites, () => true, () => {}, () => .2);
    assert.equal(populate()[0].tier, tier);
    if (tier > 1) {
      map.tier = tier - 1;
      assert.equal(populate().length, 0);
    }
  }
});
