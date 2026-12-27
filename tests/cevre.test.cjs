const { test } = require("node:test");
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { join } = require("node:path");
const { runInNewContext } = require("node:vm");

const window = {};
for (const name of ["yaban-hayati", "bolge-ayarlari", "arazi", "yol-uretimi",
  "bolge-uretimi", "patikalar", "cevre", "suruler", "hicaz"]) {
  runInNewContext(readFileSync(join(__dirname, "../src/games/kervanci", name + ".js"), "utf8"),
    { window, Math, performance }, { filename: name });
}
const { KervanciEnvironment: engine, KervanciRegionConfig: config, KervanciTrails: trails,
  KervanciTerrain: terrain, KervanciHicaz: atlas } = window;
const pool = { x: 300, y: 300, radius: 32, type: "water",
  points: [[280, 281], [320, 281], [320, 319], [280, 319]] };
function fixture(extra = {}, biome = "sidr") {
  const map = { ...config.settings({ biome, seed: 249 }), climate: config.biomes[biome].climate,
    terrain: { water: [pool], relief: [{ ...pool, type: "cliff", x: 800, y: 300,
      points: pool.points.map(([x, y]) => [x + 500, y]) }] }, paths: [], population: [] };
  const state = { day: 1, minute: 720, stats: { energy: { current: 50 }, thirst: { current: 50 } } };
  const prefs = { weather: "clear", event: "none", ...extra };
  return { map, state, prefs, env: engine.create(map, state, prefs) };
}

test("Aynı iklim ve saatte hava sabittir. Şafak, gece ve mevsim döngüsü", () => {
  const { map } = fixture();
  const sample = () => Array.from({ length: 240 }, (_, i) => engine.forecast(map, i * 60));
  const weather = sample();
  assert.deepEqual(weather, sample());
  assert.ok(new Set(weather.map(w => w.kind)).size >= 4);
  assert.notDeepEqual(weather, Array.from({ length: 240 }, (_, i) =>
    engine.forecast({ ...map, seed: 250 }, i * 60)));
  assert.equal(engine.daylight(0), 0);
  assert.equal(engine.daylight(720), 1);
  assert.equal(engine.daylight(1260), 0);
  assert.ok(engine.daylight(360) > 0 && engine.daylight(360) < 1);
  assert.equal(engine.daylight(360), engine.daylight(1800));
  assert.equal(engine.seasonAt(7 * 1440), 1);
  assert.equal(engine.seasonAt(28 * 1440), 0);
});

test("Kum fırtınası görüş ve hızı azaltır. Sıcak su tüketimini artırır. Yağmur büyümeyi destekler", () => {
  const { env, prefs, state } = fixture();
  const p = { x: 500, y: 500 }, normal = env.surface(p.x, p.y);
  const growth = env.regrowth("food");
  prefs.weather = "sand";
  env.configure();
  assert.ok(env.sight < .5);
  assert.ok(env.surface(p.x, p.y).speed < normal.speed);
  prefs.weather = "heat";
  env.configure();
  env.walk(p, 500);
  assert.ok(state.stats.thirst.current < 48.1);
  assert.ok(env.regrowth("wood") > growth);
  prefs.weather = "rain";
  env.configure();
  assert.ok(env.regrowth("wood") < growth);
  assert.equal(env.regrowth("stone"), 1);
  assert.equal(env.surface(300, 300).speed, 0);
});

test("Kıyıda su içme, kuraklık, yağmurla dolma ve taşkın etkisi", () => {
  const { env, prefs, state } = fixture({ weather: "drought" });
  assert.equal(env.nearWater(520, 300), null);
  assert.equal(env.nearWater(345, 300).id, "well");
  assert.ok(env.drink());
  assert.equal(env.ecology.water, 80);
  state.day++;
  env.refresh();
  assert.equal(env.nearWater(345, 300).id, "dry");
  assert.equal(env.drink(), false);
  prefs.weather = "rain";
  prefs.event = "flood";
  state.minute += 180;
  env.refresh();
  assert.ok(env.ecology.water > 20);
  assert.ok(env.floodDepth(348, 300) > .5);
  assert.equal(env.floodDepth(500, 600), 0);
  const slow = env.surface(348, 300);
  prefs.event = "none";
  env.configure();
  assert.ok(slow.speed < env.surface(348, 300).speed);
  assert.equal(env.surface(300, 300).speed, 0);
});

test("Aynı hücrede beklemek ve sınırda ileri geri küçük adımlar ek geçiş vermez", () => {
  const { env } = fixture();
  const p = env.paths;
  p.step(100, 155, 0);
  for (let i = 0; i < 400; i++) {
    p.step(125, 155, 0);
    p.step(110, 155, 0);
    p.step(110, 155, 0);
  }
  assert.equal(p.at(125, 155, 0).count, 1);
  for (let x = 110; x <= 250; x += 14) p.step(x, 155, 0);
  for (let x = 250; x >= 110; x -= 14) p.step(x, 155, 0);
  assert.equal(p.at(125, 155, 0).count, 2);
  p.step(1200, 780, 0);
  assert.equal(p.at(615, 465, 0).count, 0);
});

test("50/200/500/1000 geçiş eşikleri, hareket, aşınma, ayar ve engeller", () => {
  for (const [i, n] of [50, 200, 500, 1000].entries()) {
    const { map, env } = fixture({ weight: n });
    const p = env.paths;
    for (let x = 100; x <= 260; x += 6) p.step(x, 100, 720);
    assert.equal(p.at(173, 100, 720).rank, i + 1);
    assert.equal(env.surface(173, 100).track, i + 1);
    assert.equal(p.at(173, 100, 720 + trails.rest).rank, i + 1);
    assert.equal(p.at(173, 100, 720 + trails.rest + 6 * trails.halfLife).rank, 0);
    const saved = p.snapshot(720);
    p.configure(false);
    assert.equal(p.at(173, 100, 720).rank, 0);
    for (let x = 100; x <= 260; x += 6) p.step(x, 200, 720);
    assert.deepEqual(p.snapshot(720), saved);
    const restored = trails.create(map, saved);
    assert.equal(restored.at(173, 100, 720).rank, i + 1);
    assert.equal(restored.snapshot(720 + 30 * 1440).length, 0);
  }
  const { map, env } = fixture({ weight: 1000 });
  map.paths = [{ type: "trade", width: 46, points: [[100, 200], [450, 200]] }];
  for (let x = 120; x <= 420; x += 12) env.paths.step(x, 200, 0);
  assert.equal(env.paths.snapshot(0).length, 0);
  assert.equal(env.surface(210, 200).road, "trade");
  assert.ok(terrain.obstacleAt(map, 300, 300));
  assert.equal(env.surface(300, 300).speed, 0);
});

test("Kaya düşmesi önceden haber verir. Kaçan oyuncu korunur, duran tek darbe alır", () => {
  for (const dodge of [true, false]) {
    const { state, env } = fixture({ event: "rocks" });
    const player = { x: 895, y: 300 }, messages = [];
    const step = () => env.advance(.05, player, [], text => messages.push(text));
    for (let i = 0; i < 30; i++) step();
    assert.equal(messages.length, 1);
    assert.equal(state.stats.energy.current, 50);
    if (dodge) player.x += 85;
    for (let i = 0; i < 80; i++) step();
    assert.equal(state.stats.energy.current, dodge ? 50 : 46);
    assert.equal(env.hazards.length, 0);
  }
});

test("Çekirgeler yakındaki çalıyı tüketir. Sürüler göç eder ve av baskısı azalır", () => {
  const { map, env, state, prefs } = fixture({ event: "swarm" });
  const food = { kind: "food", x: map.width / 2 - 150, y: map.height / 2, hp: 5 };
  const rock = { ...food, kind: "stone" };
  env.advance(.05, { x: 100, y: 100 }, [food, rock], () => {});
  assert.equal(food.hp, 0);
  assert.ok(food.respawnAt > Date.now());
  assert.equal(rock.hp, 5);
  prefs.event = "migration";
  env.configure();
  map.population.push({ type: "gazelle", herd: "gazelle", x: 1100, y: 660, group: "herbivores", tier: 2 });
  const herds = window.KervanciHerds.create(map, { blocked: () => false, environment: env });
  const a = herds.animals[0];
  for (let i = 0; i < 20; i++) herds.update(.05, i * 50, { x: 1600, y: 1000 }, 720);
  assert.equal(a.state, "migrate");
  assert.ok(a.x < 1100);
  herds.hit(a, 99, "bow", 1100);
  assert.ok(a.recoverySeconds > a.def.respawn);
  assert.ok(env.ecology.pressure > 0);
  state.day++;
  env.refresh();
  assert.equal(env.ecology.pressure, 0);
});

test("Aşama 4 kayıtlarına çevre ve patikalar eklenebilir. Oturum çarpanları taşınmaz", () => {
  const { map, env, state } = fixture({ weight: 1000 });
  const storage = { raw: null, getItem() { return this.raw; }, setItem(key, value) { this.raw = value; } };
  map.id = atlas.start;
  map.seed = atlas.regions.get(map.id).settings.seed;
  Object.assign(state, { daily: {}, world: { quick: Array(8).fill(null), bag: Array(15).fill(null),
    nodes: [], treeDrops: [], dirhemDrops: [] } });
  for (const key of ["hunger", "health", "strength"]) state.stats[key] = { current: 50 };
  for (const stat of Object.values(state.stats)) stat.max = 50;
  const t = { map, herds: { animals: [] }, bandits: [] };
  atlas.open(storage).capture(t, state, []);
  const old = atlas.open(storage);
  assert.equal(old.error, "");
  assert.equal(engine.create(map, state, {}, old.environment).paths.snapshot(720).length, 0);
  for (let x = 100; x < 260; x += 14) env.paths.step(x, 100, 720);
  env.drink();
  old.capture({ ...t, environment: env }, state, []);
  const saved = atlas.open(storage).environment;
  const restored = engine.create(map, state, {}, saved);
  assert.equal(restored.paths.weight, 1);
  assert.equal(restored.surface(175, 100).track, 4);
  assert.equal(restored.ecology.water, 80);
  assert.equal(JSON.parse(storage.raw).hero.world.nodes, undefined);
});
