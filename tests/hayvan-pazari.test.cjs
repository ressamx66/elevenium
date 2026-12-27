const { test } = require("node:test");
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { join } = require("node:path");
const { runInNewContext } = require("node:vm");

const window = {};
for (const name of ["ibadet", "binekler", "bolge-ayarlari", "arazi", "patikalar", "cevre"]) {
  const path = join(__dirname, "../src/games/kervanci", name + ".js");
  runInNewContext(readFileSync(path, "utf8"), { window, performance }, { filename: name });
}
const model = window.KervanciMounts;
const { catalog, periodAt, terrainAt, speed } = model;
const close = (value, expected) => assert.ok(Math.abs(value - expected) < 1e-9, value + " ≠ " + expected);

function createState(...list) {
  const mounts = { list };
  model.prepare(mounts);
  return { mounts, dirhem: 5000 };
}

test("Eski at Kırat olur, kimliği, yükü ve ayrılan kervan kayıtla korunur", () => {
  const data = new Map();
  const storage = { getItem: key => data.get(key), setItem: (key, value) => data.set(key, value) };
  const book = window.KervanciIbadet.create(storage);
  const mounts = book.state.mounts = {
    riding: 0, list: [{ type: "horse" }], inventory: [{ kind: "wood", count: 3 }],
    parked: { map: "taif", animals: [{ slot: 2, mount: { type: "camel", id: "mount-1" }, x: 80, y: 40 }] }
  };
  model.prepare(mounts);
  assert.equal(model.forMount(mounts.list[0]).name, "Kırat");
  assert.equal(mounts.list[0].type, "horse");
  assert.notEqual(mounts.list[0].id, "mount-1");
  assert.equal(mounts.list[0].inventory[0].count, 3);
  assert.equal(model.buy(book.state, "donkey"), null);
  assert.equal(model.sell(book.state, mounts.list[0].id), null);
  book.save();
  const restored = window.KervanciIbadet.create(storage).state.mounts;
  model.prepare(restored);
  assert.equal(JSON.stringify(restored), JSON.stringify(mounts));
});

test("Gündüz, gece ve arazi değişimleri her seferinde temel hızdan hesaplanır", () => {
  assert.equal(periodAt(359.9), "night");
  assert.equal(periodAt(360), "day");
  assert.equal(periodAt(1079.9), "day");
  assert.equal(periodAt(1080), "night");
  for (let i = 0; i < 20; i++) {
    close(speed(catalog.blackHorse, periodAt(1080), terrainAt({ key: "scrub" })), 2.53);
    close(speed(catalog.horse, periodAt(360), terrainAt({ key: "plain" })), 2.645);
    close(speed(catalog.camel, "day", terrainAt({ key: "sand" })), 1.70625);
    close(speed(catalog.bayHorse, "night", "meadow"), 2.1525);
    close(speed(catalog.mustang, "night", terrainAt({ key: "steep" })), 2.1 * .95 * 1.2);
    close(speed(catalog.mustang, "day", terrainAt({ key: "rock" })), 2.52);
    close(speed(catalog.horse, "night", terrainAt({ key: "unknown" })), 1.8);
    close(speed(catalog.horse, "day", "road", .7), 2 * 1.15 * 1.1 * .7);
  }
});

test("Gerçek çöl zemini, kervan yolu ve patika tek bonus uygular, yaya zemin çarpanı korunur", () => {
  const config = window.KervanciRegionConfig;
  const map = { ...config.settings({ biome: "dunes" }), climate: config.biomes.dunes.climate,
    terrain: { water: [], relief: [] }, population: [],
    paths: [{ type: "caravan", width: 64, points: [[5, 100], [600, 100]] }] };
  window.KervanciTerrain.build(map, () => ({ altitude: .1, moisture: .1, vegetation: 0, rockiness: 0 }));
  const state = { day: 1, minute: 720, stats: { thirst: { current: 50 } } };
  const env = window.KervanciEnvironment.create(map, state, { weather: "clear", event: "none" });
  const sand = env.surface(300, 300, "camel");
  const road = env.surface(300, 100, "camel");
  assert.equal(terrainAt(sand), "desert");
  assert.equal(terrainAt(road), "road");
  assert.equal(terrainAt({ key: "sand", track: 2 }), "road");
  assert.equal(terrainAt({ key: "sand", track: 1 }), "desert");
  close(speed(catalog.camel, "day", terrainAt(sand), sand.speed), 1.70625);
  close(speed(catalog.camel, "day", terrainAt(road), road.speed), 1.365);
  assert.equal(env.surface(300, 300).speed, .75);
  assert.equal(env.surface(300, 100).speed, 1.2);
  state.stats.thirst.current = 0;
  close(env.surface(300, 300, "camel").speed, .8);
});

test("Satış aktif ve yüklü bineği korur, aynı türden yalnızca seçilen kimliği bir kez satar", () => {
  const state = createState({ type: "ostrich" }, { type: "ostrich" },
    { type: "camel", inventory: [{ kind: "wood", count: 3 }] });
  const { mounts } = state;
  mounts.riding = 0;
  const [first, second, loaded] = mounts.list;
  assert.equal(model.sell(state, first.id), null);
  assert.equal(model.sell(state, loaded.id), null);
  assert.equal(model.sell(state, second.id), 1);
  assert.equal(model.sell(state, second.id), null);
  assert.equal(mounts.list[0], first);
  assert.equal(mounts.list[1], null);
  assert.equal(mounts.list[2].inventory[0].count, 3);
  assert.equal(state.dirhem, 5487);
  assert.equal(model.buy(state, "horse"), 1);
  assert.notEqual(mounts.list[1].id, second.id);
  assert.equal(model.sell(state, second.id), null);
  assert.equal(state.dirhem, 5037);
  assert.equal(model.resale(catalog.blackHorse), 337);
});

test("Yetersiz para ve sekiz dolu yuva alımı engeller, yeniden yüklemede kimlikler sabit kalır", () => {
  const state = createState();
  state.dirhem = 149;
  assert.equal(model.buy(state, "donkey"), null);
  state.dirhem = 5000;
  for (let i = 0; i < 8; i++) assert.equal(model.buy(state, "horse"), i);
  assert.equal(model.buy(state, "donkey"), null);
  assert.equal(state.dirhem, 1400);
  const saved = JSON.stringify(state.mounts);
  const restored = JSON.parse(saved);
  model.prepare(restored);
  assert.equal(new Set(restored.list.map(m => m.id)).size, 8);
  assert.equal(JSON.stringify(restored), saved);
});

test("On binek suyu kendi oyun saati eşiğinde içer, yetersiz su korunur ve susuzluk yavaşlatır", () => {
  const expected = { donkey: [10,6], camel: [20,14], horse: [30,4], chestnut: [30,5], blackHorse: [30,4],
    bayHorse: [30,5], mustang: [25,7], bactrian: [25,16], ostrich: [15,8], elephant: [50,6] };
  for (const [type, [litres, hours]] of Object.entries(expected)) {
    const mount = createState({ type }).mounts.list[0];
    const skins = [{ waterLiters: 3 }, { waterLiters: litres }];
    const supply = () => skins;
    model.travel(mount, hours / 2, supply);
    assert.equal(model.waterPercent(mount), 50);
    assert.equal(skins[0].waterLiters, 3);
    model.travel(mount, hours / 2, supply);
    assert.equal(model.waterPercent(mount), 100);
    assert.equal(skins[1].waterLiters, 3);
    model.travel(mount, hours + 1, supply);
    assert.equal(skins[1].waterLiters, 3);
    assert.equal(model.waterPercent(mount), 0);
    close(model.waterSpeedFactor(mount.travelSinceWater, catalog[type]), .85);
  }
});
