const { test } = require("node:test");
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { join } = require("node:path");
const { runInNewContext } = require("node:vm");

function session(settings = {}, location = { protocol: "file:", search: "?haritaTest=1" }, localStorage) {
  const element = () => ({ dataset: {}, style: {}, append() {}, before() {}, after() {}, addEventListener() {}, setAttribute() {} });
  const window = {
    KervanciSave: { state: { dirhem: 500, stats: { thirst: { current: 100, max: 100 } } }, save() {} },
    KervanciMaps: { rural: { width: 1920, height: 1440, exit: { x: 1800, y: 700 }, enemySpawn: { x: 1600, y: 700 } } },
    dispatchEvent() {}
  };
  if (location.search) location.search += "&ayar=" + encodeURIComponent(JSON.stringify(settings));
  const context = { window, location, URLSearchParams, performance, Math, localStorage,
    document: { getElementById: element, createElement: element }, Event, CustomEvent };
  for (const file of ["ibadet.js", "yaban-hayati.js", "bolge-ayarlari.js", "arazi.js", "yol-uretimi.js", "bolge-uretimi.js", "suruler.js", "hicaz.js", "harita-testi.js", "kaynak.js"]) {
    if (file === "kaynak.js" && window.KervanciMapTest?.journey) {
      if (window.KervanciMapTest.expedition) {
        runInNewContext(readFileSync(join(__dirname, "../src/games/kervanci/taif.js"), "utf8"), context);
      }
      window.KervanciSave.state = window.KervanciIbadet.create({
        getItem: window.KervanciMapTest.readHero, setItem() {}
      }).state;
    }
    runInNewContext(readFileSync(join(__dirname, "../src/games/kervanci", file), "utf8"), context, { filename: file });
  }
  return { game: window.KervanciKaynak, testMap: window.KervanciMapTest, terrain: window.KervanciTerrain, window,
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
  for (const s of [...map.terrain.water, ...map.terrain.relief]) {
    assert.equal(cells[Math.floor(s.y / step) * cols + Math.floor(s.x / step)], 1);
  }
  if (map.roads) for (const anchor of [...map.exits, ...map.entrances, map.spawn]) {
    assert.ok(generator.roadClearance(map.paths, anchor.x, anchor.y) <= 0);
  }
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
  const counts = compare.map(map => map.nodes.filter(node => node.kind === "wood").length);
  assert.equal(counts[0], 15);
  assert.ok(counts[0] >= counts[1] && counts[1] > counts[2]);
  assert.equal(new Set(compare.map(map => map.id)).size, 3);
  const linked = generate({ id: "sidr", neighbors: { east: "wadi" } });
  assert.equal(linked.exits[1].to, "wadi");
  assert.equal(linked.exits[1].opposite, "west");
});

test("Çam testi 15 çam, demir balta ve tam balta ustalığıyla ayrı oturum kurar", () => {
  const { game, testMap } = session({}, { protocol: "file:", search: "?haritaTest=1&camTest=1" });
  const trees = game.world.nodes.filter(node => node.kind === "wood");
  assert.equal(testMap.pineTest, true);
  assert.equal(testMap.pineTestTrees, 15);
  assert.equal(trees.length, 15);
  assert.ok(trees.every(node => game.treeTiers.get(node) === 4));
  assert.equal(game.world.quick[0].kind, "axe4", JSON.stringify(game.world.quick.slice(0, 2)));
  for (const skill of game.axeSkills) {
    assert.equal(game.miningProgress.levels[skill.id], 6);
    assert.equal(game.miningProgress.xp[skill.id], game.skillXpTarget(skill, 6));
  }
});

test("Tier bantları uygun kaynaklara yeniden dağıtılır, yoğunluklar bağımsızdır", () => {
  const { generator, testMap, config } = session();
  for (let tier = 1; tier <= 8; tier++) {
    const map = generator.generate({ tier, density: { trees: 10, rocks: 0, shrubs: 0 } }, testMap.catalog);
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
  assert.equal(full.nodes.length, 15);
  assert.ok(full.nodes.every(n => n.kind === "wood"));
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

test("Altı yol tipi arazinin engellerinden uzak kalır ve geçitlere bağlanır", () => {
  const { terrain, config, generator, testMap } = session();
  for (const roadType of Object.keys(config.terrain.roads)) {
    const map = generator.generate({ roadType, biome: "mountain", seed: 27, roads: 4, width: 1377, height: 971 }, testMap.catalog);
    assert.equal(map.paths.length, 4);
    assert.equal(map.paths[0].type, roadType);
    assert.equal(map.paths[0].width, config.terrain.roads[roadType].width);
    for (const gate of [...map.exits, ...map.entrances, map.spawn]) {
      assert.equal(terrain.at(map, gate.x, gate.y).road, roadType);
    }
    for (const { points, width } of map.paths) {
      assert.ok(points.length >= 2);
      for (let i = 1; i < points.length; i++) {
        const a = points[i - 1], b = points[i];
        for (const s of [...map.terrain.water, ...map.terrain.relief]) {
          assert.ok(terrain.segmentDistance2(s.x, s.y, a, b) > (s.radius + width / 2) ** 2);
        }
      }
    }
    for (const s of [...map.terrain.water, ...map.terrain.relief]) {
      assert.equal(terrain.at(map, s.x, s.y).speed, 0);
      const [x, y] = s.points[0];
      assert.ok(terrain.obstacleAt(map, x + 5, y, 14));
    }
  }
});

test("Eğim ve yükseklik seed ile tekrarlanır. Engebe gerçek yüksekliği etkiler", () => {
  const { terrain, generator, testMap } = session({ biome: "mountain", roads: 0, seed: 0 });
  const map = testMap.map;
  const field = terrain.fieldFor(map);
  const copy = terrain.fieldFor(JSON.parse(JSON.stringify(map)));
  assert.deepEqual(field.height, copy.height);
  assert.deepEqual(field.slope, copy.slope);
  assert.ok(Math.max(...field.slope) > 32);
  const flat = generator.generate({ biome: "mountain", roads: 0, seed: 0, density: { relief: 0 } }, testMap.catalog);
  assert.equal(flat.terrain.relief.length, 0);
  const average = arr => arr.reduce((sum, v) => sum + v, 0) / arr.length;
  assert.ok(average(terrain.fieldFor(flat).slope) < average(field.slope));
});

test("Birinci yol bölge tanımındaki şehir, köy, kuyu ve vaha erişim noktalarını da kapsar", () => {
  const landmarks = ["city", "village", "well", "oasis"].map((type, i) =>
    ({ type, x: 251 + i * 413, y: i % 2 === 0 ? 460 : 827 }));
  const { testMap, terrain } = session({ landmarks, biome: "rock", roadType: "trail" });
  for (const { x, y } of landmarks) {
    assert.equal(terrain.at(testMap.map, x, y).road, "trail");
    assert.equal(terrain.obstacleAt(testMap.map, x, y, 14), null);
  }
});

test("Zemin hızları, binek katsayıları ve yalnızca gidilen mesafenin enerji maliyeti", () => {
  const { config, terrain, testMap } = session();
  const { surfaces, mountSpeed } = config.terrain;
  const table = { caravan: [1.2, .8], dirt: [1.1, .9], plain: [1, 1], scrub: [.85, 1.15],
    sand: [.75, 1.3], rock: [.65, 1.4], steep: [.5, 1.6], cliff: [0, 0], water: [0, 0] };
  for (const [key, [speed, energy]] of Object.entries(table)) {
    const stat = { current: 50 };
    assert.equal(surfaces[key].speed, speed);
    terrain.consumeEnergy(stat, 0, surfaces[key]);
    assert.equal(stat.current, 50);
    terrain.consumeEnergy(stat, 100, surfaces[key]);
    assert.equal(stat.current, 50 - energy);
  }
  const { map } = testMap;
  mountSpeed.horse.caravan = 1.1;
  assert.equal(terrain.at(map, map.spawn.x, map.spawn.y, "horse").speed, 1.2 * 1.1);
  assert.equal(terrain.at(map, map.spawn.x, map.spawn.y, "donkey").speed, 1.2);
});

test("Hicaz'ın bütün bölgeleri ve 34 yönlü geçişi açık, karşılıklı ve yola bağlı", () => {
  const { generator, testMap, game, window } = session();
  const atlas = window.KervanciHicaz, maps = new Map();
  for (const [id, { settings }] of atlas.regions) {
    const map = generator.generate(settings, testMap.catalog);
    verifyPlacement(map, generator, game, testMap.catalog.grades);
    maps.set(id, map);
    assert.equal(map.id, id);
    if (id !== atlas.start) assert.equal(atlas.route(atlas.start, id).at(-1).id, id);
  }
  assert.equal(new Set([...maps.values()].map(m => m.biome)).size, 12);
  assert.equal(new Set([...maps.values()].map(m => m.tier)).size, 8);
  assert.equal(maps.get("vaha").tier, 6);
  assert.equal(maps.get("vaha").security, "green");
  let crossings = 0;
  for (const map of maps.values()) {
    for (const exit of map.exits.filter(gate => gate.to)) {
      const to = maps.get(exit.to), arrival = atlas.arrival(to, exit, map.id);
      const back = to.exits.find(gate => gate.to === map.id);
      assert.equal(back.side, exit.opposite);
      assert.equal(Math.hypot(arrival.x - back.x, arrival.y - back.y), 54);
      assert.ok(testMap.canStart(to, arrival.x, arrival.y));
      assert.equal(atlas.route(map.id, to.id)[0].side, exit.side);
      crossings++;
    }
  }
  assert.equal(crossings, 34);
});

test("Güvenlik, kaynak Tier'larını değiştirmeden tehditleri ve pusuları belirler", () => {
  const { generator, testMap, window } = session();
  const maps = ["green", "yellow", "red", "black"].map(security => generator.generate({
    security, tier: 6, density: { predators: 52, bandits: 40 }, predatorsType: "wolf"
  }, testMap.catalog));
  const [green, yellow, red, black] = maps;
  const count = m => m.population.filter(a => a.group === "bandits").length;
  const power = m => window.KervanciHerds.create(m, {}).animals.find(a => a.type === "wolf").damage;
  assert.equal(count(green), 0);
  assert.ok(count(yellow) > 0 && count(yellow) < count(red) && count(red) < count(black));
  assert.ok(power(black) > power(yellow));
  assert.ok(red.camps.length > 0 && black.population.some(b => b.ambush));
  for (const map of maps) assert.deepEqual(map.nodes, green.nodes);
  assert.equal(count(generator.generate({ security: "black", density: { bandits: 0 } }, testMap.catalog)), 0);
});

function storageForWorld() {
  const entries = new Map([["kervanci.taif.v1", "ana kayıt"]]);
  return { getItem: key => entries.get(key) ?? null, setItem: (key, value) => entries.set(key, value) };
}

test("Sefer Taif’te başlar, 12 bölgenin her birinden şehre rota bulunur", () => {
  const { game, testMap: t, window } = session({}, { protocol: "file:", search: "?sefer=1" }, storageForWorld());
  const atlas = window.KervanciHicaz;
  assert.equal(t.journey.here, "taif");
  assert.equal(t.journey.visited.size, 0);
  assert.equal(game.world.map, "taif");
  assert.equal(game.world.quick[0].kind, "axe");
  assert.equal(game.world.nodes.length, 0);
  assert.equal(t.gates.find(g => g.side === "south").to, atlas.start);
  const homesGate = t.gates.find(g => g.to === "homes");
  const surroundingsGate = t.gates.find(g => g.side === "east");
  assert.equal(homesGate.x, window.KervanciMaps.taif.exit.x);
  assert.equal(homesGate.name, "Taif Evleri");
  assert.equal(homesGate.spawn.x, 1640);
  assert.equal(surroundingsGate.x, window.KervanciMaps.taif.eastExit.x);
  assert.equal(surroundingsGate.to, atlas.start);
  assert.equal(surroundingsGate.name, "Taif Çevresi · T1");
  assert.equal(window.KervanciMaps.homes.exit.spawn.x, 246);
  assert.equal(window.KervanciMaps.homes.exit.spawn.y, 700);
  assert.equal(window.KervanciMaps.rural.exit.spawn.x, 1665);
  assert.equal(window.KervanciMaps.rural.exit.spawn.y, 818);
  assert.equal(atlas.regions.size, 12);
  for (const id of atlas.regions.keys()) {
    const outward = atlas.route("taif", id), back = atlas.route(id, "taif");
    assert.equal(outward[0].side, "south");
    assert.equal(outward.at(-1).id, id);
    assert.equal(back.at(-1).side, "west");
    assert.equal(back.at(-1).id, "taif");
    assert.equal(back.length, outward.length);
  }
});

test("Taif seferi eski karakteri bir kez alır, yerel kaynakları ve avı şehre taşırken iki eski kaydı korur", () => {
  const storage = storageForWorld();
  const load = () => session({}, { protocol: "file:", search: "?sefer=1" }, storage);
  const { window: initial } = load();
  const hero = initial.KervanciSave.state;
  hero.dirhem = 468;
  hero.stats.health.max = 73;
  hero.mounts = { list: [{ type: "camel", inventory: [{ kind: "wood", count: 3 }] }] };
  Object.assign(hero.world, { map: "rural", position: { x: 11, y: 38 }, nodes: [{ kind: "stone" }],
    treeDrops: [{ x: 14, y: 99 }], dirhemDrops: [{ x: 18, y: 99 }] });
  hero.world.quick[0] = { kind: "axe3", count: 1 };
  const original = JSON.stringify(hero);
  storage.setItem("kervanci.taif.v1", original);
  storage.setItem(initial.KervanciHicaz.key, "deneme");

  const { window, game, testMap: t, generator } = load();
  const atlas = window.KervanciHicaz, state = window.KervanciSave.state, world = game.world;
  assert.equal(world.quick[0].kind, "axe3");
  assert.equal(world.position.x, window.KervanciMaps.taif.spawn.x);
  assert.equal(world.nodes.length + world.treeDrops.length + world.dirhemDrops.length, 0);
  t.journey.destination = atlas.start;
  t.journey.capture(t, state, []);
  const map = generator.generate(t.journey.current, t.catalog);
  const entry = atlas.arrival(map, t.gates[0], "taif");
  assert.ok(t.canStart(map, entry.x, entry.y));
  t.install(map);
  const plants = world.nodes.filter(node => game.kinds[node.kind].tool === "knife");
  assert.equal(plants.length, 4);
  for (const plant of plants) {
    assert.ok(Math.hypot(plant.x - entry.x, plant.y - entry.y) <= 450);
    assert.ok(t.index.query(plant.x - 1, plant.y - 1, plant.x + 1, plant.y + 1).includes(plant));
  }
  world.map = "rural";
  world.position = entry;
  game.bindTrees();
  t.herds = window.KervanciHerds.create(map, {});
  t.bandits = [];
  assert.equal(t.journey.destination, null);
  assert.equal(t.gates.find(g => g.to === "taif").side, "west");
  const tree = world.nodes.find(n => n.tree);
  assert.ok(game.collect(tree, Date.now(), "axe3"));
  assert.ok(game.addItem("hide"));
  state.dirhem += 15;
  t.journey.destination = "taif";
  t.journey.capture(t, state, []);
  assert.equal(load().testMap.journey.destination, "taif");
  t.enterTown("taif");
  world.position = { x: 960, y: 1626, facing: 6 };
  t.journey.capture(t, state, []);
  const b = load(), saved = b.window.KervanciSave.state;
  assert.equal(b.testMap.journey.destination, null);
  assert.equal(b.testMap.journey.visited.size, 1);
  assert.equal(saved.world.map, "taif");
  assert.equal(saved.world.position.y, 1626);
  assert.equal(saved.dirhem, 483);
  assert.equal(saved.stats.health.max, 73);
  assert.equal(saved.mounts.list[0].inventory[0].count, 3);
  assert.ok([...saved.world.quick, ...saved.world.bag].some(item => item?.kind === "hide"));
  assert.equal(b.testMap.journey.nodes[tree.id].tree.hits, 1);
  assert.equal(storage.getItem("kervanci.taif.v1"), original);
  assert.equal(storage.getItem(atlas.key), "deneme");
});

test("Ayrı dünya kaydı konumu, envanteri, kaynak hasarını, avı ve süreleri saklar", () => {
  const storage = storageForWorld(), now = 1000000;
  function load(at) {
    const s = session({}, { protocol: "file:", search: "?haritaTest=1&dunya=1" }, storage);
    const { game, testMap: t, window } = s;
    t.herds = window.KervanciHerds.create(t.map, {});
    t.bandits = [];
    game.world.dirhemDrops = [];
    const spears = [];
    t.journey.restore(t, game.world, spears, at, 500);
    return { ...s, t, spears, tree: game.world.nodes.find(n => n.tree), animal: t.herds.animals[0] };
  }
  const a = load(now);
  assert.equal(a.t.map.id, "taif-cevresi");
  a.game.world.position = { ...a.t.map.spawn, x: a.t.map.spawn.x + 18, facing: 4 };
  a.game.world.quick[6].count--;
  a.t.journey.destination = "harre";
  a.t.herds.hit(a.animal, 99, "bow", 500);
  assert.equal(a.game.collect(a.tree, now, "axe8"), true);
  a.t.journey.capture(a.t, a.window.KervanciSave.state, [{ x: 312, y: 486 }], now, 500);
  const raw = JSON.parse(storage.getItem(a.window.KervanciHicaz.key));
  assert.equal(raw.hero.world.nodes, undefined);
  assert.equal(Object.keys(raw.changes[a.t.map.id].nodes).length, 1);
  const b = load(now + 5000);
  assert.equal(b.tree.tree.hits, 1);
  assert.equal(b.game.world.position.x, a.game.world.position.x);
  assert.equal(b.game.world.quick[6].count, 2);
  assert.equal(b.t.journey.destination, "harre");
  assert.equal(b.animal.hp, 0);
  assert.equal(b.animal.respawnAt, a.animal.def.respawn - 5);
  assert.ok(b.animal.drops);
  assert.equal(b.spears.length, 1);
  const c = load(now + 110000);
  assert.equal(c.animal.hp, c.animal.maxHp);
  assert.equal(c.animal.drops, null);
  assert.equal(storage.getItem("kervanci.taif.v1"), "ana kayıt");
});

test("Eski sürüm, bozuk kayıt ve ikinci sekme mevcut Hicaz kaydını ezmez", () => {
  const storage = storageForWorld(), { window } = session();
  const atlas = window.KervanciHicaz;
  for (const raw of ["{", '{"version":3}']) {
    storage.setItem(atlas.key, raw);
    const journey = atlas.open(storage);
    assert.ok(journey.error);
    assert.equal(journey.current.id, atlas.start);
    assert.equal(storage.getItem(atlas.key), raw);
  }
  const t = session({}, { protocol: "file:", search: "?haritaTest=1&dunya=1" }, storageForWorld());
  const { testMap, game } = t;
  testMap.herds = { animals: [] };
  testMap.bandits = [];
  game.world.dirhemDrops = [];
  const tabs = storageForWorld();
  const first = atlas.open(tabs), second = atlas.open(tabs);
  first.capture(testMap, t.window.KervanciSave.state, []);
  const latest = tabs.getItem(atlas.key);
  second.capture(testMap, t.window.KervanciSave.state, []);
  assert.ok(second.error);
  assert.equal(tabs.getItem(atlas.key), latest);
});
