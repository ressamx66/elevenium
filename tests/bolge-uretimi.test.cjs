const { test } = require("node:test");
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { join } = require("node:path");
const { runInNewContext } = require("node:vm");

function session(settings = {}, location = { protocol: "file:", search: "?haritaTest=1" }) {
  const element = () => ({ dataset: {}, style: {}, append() {}, before() {}, after() {}, addEventListener() {}, setAttribute() {} });
  const window = {
    KervanciSave: { state: { dirhem: 500, stats: { thirst: { current: 100, max: 100 } } }, save() {} },
    KervanciMaps: { rural: { width: 1920, height: 1440, exit: { x: 1800, y: 700 }, enemySpawn: { x: 1600, y: 700 } } },
    dispatchEvent() {}
  };
  if (location.search) location.search += "&ayar=" + encodeURIComponent(JSON.stringify(settings));
  const context = { window, location, URLSearchParams, performance, Math,
    document: { getElementById: element, createElement: element }, Event, CustomEvent };
  for (const file of ["ibadet.js", "bolge-ayarlari.js", "bolge-uretimi.js", "harita-testi.js", "kaynak.js"]) {
    runInNewContext(readFileSync(join(__dirname, "../src/games/kervanci", file), "utf8"), context, { filename: file });
  }
  return { game: window.KervanciKaynak, testMap: window.KervanciMapTest,
    generator: window.KervanciRegionGenerator, config: window.KervanciRegionConfig };
}

function verifyPlacement(map, generator, game, grades) {
  const points = [...map.nodes, ...map.population, ...map.terrain.water, ...map.terrain.relief];
  for (let i = 0; i < points.length; i++) {
    const a = points[i];
    assert.ok(generator.roadClearance(map.paths, a.x, a.y) >= 44);
    for (const gate of [map.spawn, ...map.exits, ...map.entrances]) assert.ok(Math.hypot(a.x - gate.x, a.y - gate.y) >= 95);
    for (let j = 0; j < i; j++) {
      const b = points[j];
      const gap = a.kind && b.kind ? 82 : 62;
      assert.ok(Math.hypot(a.x - b.x, a.y - b.y) >= gap);
    }
  }
  const { cells, cols, step, ratio } = generator.walkability(map);
  assert.ok(ratio > 0 && ratio < 1);
  for (const point of [...map.entrances, ...map.exits]) {
    assert.equal(cells[Math.floor(point.y / step) * cols + Math.floor(point.x / step)], 2);
  }
  assert.equal(new Set(map.nodes.map(n => n.id)).size, map.nodes.length);
  for (const n of map.nodes) {
    assert.ok(n.tier >= 1 && n.tier <= map.tier);
    if (n.kind === "wood") {
      assert.ok(game.items[game.treeWoodKinds[n.tier - 1]]);
      if (n.tier === 1) assert.ok(map.terrain.water.some(w => Math.hypot(w.x - n.x, w.y - n.y) <= 390));
    } else assert.equal(n.tier, n.kind === "food" ? 1 : grades[n.kind]);
    let accessible = false;
    const cx = Math.floor(n.x / step), cy = Math.floor(n.y / step);
    for (let y = cy - 4; y <= cy + 4; y++) {
      for (let x = cx - 4; x <= cx + 4; x++) {
        const distance = Math.hypot((x + .5) * step - n.x, (y + .5) * step - n.y);
        if (cells[y * cols + x] === 2 && distance <= game.settings.reach && distance >= n.radius + 14) accessible = true;
      }
    }
    assert.ok(accessible, "Ulaşılamayan kaynak " + n.id);
  }
}

test("12 biyom × 8 Tier için her kaynak, geçit ve etkileşim noktası erişilebilir", () => {
  const { config, generator, testMap, game } = session();
  assert.equal(Object.keys(config.biomes).length, 12);
  for (const biome of Object.keys(config.biomes)) {
    for (let tier = 1; tier <= 8; tier++) {
      const map = generator.generate({ biome, tier, roads: tier % 5, seed: 721, width: 1440, height: 1080 }, testMap.catalog);
      verifyPlacement(map, generator, game, testMap.catalog.grades);
    }
  }
});

test("Seed, sürüm ve ayarlar temel haritayı belirler. Oyuncu ve güvenlik Tier dağılımını değiştirmez", () => {
  const { generator, testMap, game } = session();
  const generate = options => generator.generate(options, testMap.catalog);
  const before = JSON.stringify(testMap.map);
  game.miningProgress.levels.pickaxe7 = 0;
  assert.equal(JSON.stringify(generate(testMap.settings)), before);
  assert.equal(JSON.stringify(generate(JSON.parse(before))), before);
  assert.deepEqual(generate({ security: "black" }).nodes, testMap.map.nodes);
  assert.notDeepEqual(generate({ seed: 0 }).nodes, testMap.map.nodes);
  const compare = ["sidr", "acacia", "rock"].map(biome => generate({ biome, tier: 4 }));
  assert.equal(new Set(compare.map(map => map.nodes.filter(node => node.kind === "wood").length)).size, 3);
  assert.equal(new Set(compare.map(map => map.id)).size, 3);
  const linked = generate({ id: "sidr", neighbors: { east: "wadi" } });
  assert.equal(linked.exits[1].to, "wadi");
  assert.equal(linked.exits[1].opposite, "west");
});

test("Tier bantları uygun kaynaklara yeniden dağıtılır, yoğunluklar bağımsızdır", () => {
  const { generator, testMap, config } = session();
  for (let tier = 1; tier <= 8; tier++) {
    const map = generator.generate({ tier, density: { rocks: 0, shrubs: 0 } }, testMap.catalog);
    const target = config.tierBands[Math.floor((tier - 1) / 2)];
    for (const [i, percent] of target.entries()) {
      const count = map.nodes.filter(n => Math.floor((n.tier - 1) / 2) === i).length;
      assert.ok(Math.abs(count - map.nodes.length * percent / 100) <= 1);
    }
  }
  const density = Object.fromEntries(Object.keys(config.densityLabels).map(key => [key, 0]));
  const empty = generator.generate({ density, roads: 0 }, testMap.catalog);
  assert.equal(empty.nodes.length + empty.population.length + empty.paths.length + empty.terrain.water.length, 0);
  const full = generator.generate({ density: { ...density, trees: 100, water: 100 } }, testMap.catalog);
  assert.ok(full.nodes.length > 0 && full.nodes.every(n => n.kind === "wood"));
  const rocky = generator.generate({ biome: "rock", tier: 8 }, testMap.catalog);
  assert.ok(Math.abs(rocky.nodes.filter(n => n.tier <= 2).length - rocky.nodes.length * .1) <= 1);
  const rareOres = rare => generator.generate({ tier: 4, density: { ...density, ores: 100, rare } }, testMap.catalog)
    .nodes.filter(n => n.tier > 2).map(n => n.tier);
  assert.deepEqual([...new Set(rareOres(0))], [3]);
  assert.deepEqual([...new Set(rareOres(100))], [4]);
  assert.throws(() => config.settings({ tier: 9 }));
  assert.throws(() => config.settings({ density: { rocks: 101 } }));
});

test("Üretilen T8 ağaç devrilir, odun düşer, çalı ve maden toplanır, kaynaklar yenilenir", () => {
  const { game, testMap } = session({ tier: 8, density: { ores: 75, rare: 100 } });
  const original = JSON.stringify(testMap.map);
  const { nodes, quick } = game.world;
  assert.equal(nodes.length, testMap.map.nodes.length);
  assert.ok(game.treeTiers.size > 8);
  const tree = nodes.find(n => n.kind === "wood" && n.tier === 8);
  const ore = nodes.find(n => n.kind !== "wood" && n.tier === 8);
  const bush = nodes.find(n => n.kind === "food");
  assert.equal(game.treeTiers.get(tree), 8);
  let now = 1000000;
  for (let i = 0; i < game.treeSettings.hits; i++) {
    now += 500;
    assert.equal(game.collect(tree, now, quick[0].kind, [], { x: tree.x - 35 }), true);
  }
  assert.equal(tree.tree.state, "FALLING");
  assert.equal(game.count("wood8"), 1);
  now += game.treeSettings.fallMs;
  game.updateTrees(now);
  assert.equal(tree.tree.state, "STUMP");
  assert.equal(game.treeDrops.reduce((s, drop) => s + drop.count, 0), 3);
  assert.equal(game.collect(bush, now, quick[0].kind), true);
  const hp = ore.hp;
  for (let i = 0; i < hp; i++) assert.equal(game.collect(ore, now + i * 5000, quick[1].kind), true);
  assert.equal(ore.hp, 0);
  assert.equal(game.count(ore.kind), hp);
  game.refill(now + 200000);
  game.updateTrees(now + 200000);
  assert.equal(ore.hp, hp);
  assert.equal(tree.tree.state, "STANDING");
  assert.equal(JSON.stringify(testMap.map), original);
});

test("Geliştirme anahtarı olmadan ve uzak sunucuda Taif kaynakları korunur", () => {
  for (const location of [{ protocol: "file:", search: "" },
    { protocol: "https:", hostname: "example.com", search: "?haritaTest=1" }]) {
    const { game, testMap } = session({}, location);
    assert.equal(testMap, undefined);
    assert.equal(game.treeTiers.size, 8);
    assert.equal(game.world.map, "taif");
  }
});
