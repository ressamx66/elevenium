"use strict";

(() => {
  if (window.KervanciTaifWorld || window.KervanciKirsal?.active) return;
  // Only an explicitly requested local session can replace the rural map.
  const local = location.protocol === "file:" || ["localhost", "127.0.0.1", "[::1]"].includes(location.hostname);
  const params = new URLSearchParams(location.search);
  const production = params.get("eski") !== "1" && location.protocol === "https:" &&
    ["www.elevenium.com", "elevenium.com"].includes(location.hostname);
  const expedition = production || params.get("sefer") === "1";
  if (!local && !production) return;
  const link = document.getElementById("open-expedition");
  if (link) link.hidden = expedition;
  if (!expedition && params.get("haritaTest") !== "1") return;

  const config = window.KervanciRegionConfig;
  const generator = window.KervanciRegionGenerator;
  const terrain = window.KervanciTerrain;
  const test = window.KervanciMapTest = { expedition, prepare, ground: window.KervanciTerrainArt?.ground, measure, canStart };
  test.pineTest = !expedition && params.get("camTest") === "1";
  test.climate = { weather: "auto", event: "auto", season: "auto", clockRate: 1, trails: true, weight: 1 };
  const atlas = window.KervanciHicaz;
  const journey = test.journey = expedition || params.get("dunya") === "1" ? atlas.open({
    getItem: key => localStorage.getItem(key),
    setItem: (key, value) => localStorage.setItem(key, value)
  }, expedition) : null;
  test.readHero = key => {
    // The original save is a read-only starting point for a new expedition.
    if (expedition && !journey.hero && !journey.error) return localStorage.getItem(key);
    return JSON.stringify(journey?.hero || null);
  };
  const parties = { foot: [], camel: ["camel"], horse: ["horse"], donkey: ["donkey"], caravan: ["camel", "horse", "donkey"] };
  test.party = Object.hasOwn(parties, params.get("grup")) ? params.get("grup") : "foot";
  test.night = params.get("vakit") === "gece";
  function prepare(world, rural, catalog, miningProgress) {
    test.catalog = catalog;
    test.install = next => install(world, rural, next);
    if (expedition) {
      test.enterTown = zone => enterTown(world, zone);
      if (journey.here === "taif") {
        const zone = journey.hero && world.map === "homes" ? "homes" : "taif";
        const city = window.KervanciMaps[zone];
        if (!journey.hero) {
          // Old rural nodes and loose items belong to the hand-built map.
          if (!world.nodes && !world.quick[0]) world.quick[0] = { kind: "axe", count: 1 };
          world.treeDrops = [];
          world.dirhemDrops = [];
          world.position = null;
        }
        const { x, y } = world.position || {};
        if (!Number.isFinite(x) || !Number.isFinite(y) || x < 14 || x > city.width - 14 ||
            y < 14 || y > city.height - 14) {
          const spawn = zone === "homes" ? window.KervanciMaps.taif.exit.spawn : city.spawn;
          world.position = { ...spawn, facing: zone === "homes" ? 0 : 2 };
        }
        test.enterTown(zone);
        return;
      }
    }
    if (journey) {
      test.settings = journey.current;
      test.playing = true;
    } else try {
      test.settings = config.settings(JSON.parse(params.get("ayar") || "{}"));
      test.playing = params.has("ayar");
    } catch {
      test.settings = config.settings();
      test.error = "Bağlantıdaki ayarlar geçersiz. Varsayılan bölge açıldı.";
    }
    if (test.pineTest) test.settings.density.trees = 100;
    const start = performance.now();
    const map = generator.generate(test.settings, catalog);
    test.elapsed = performance.now() - start;
    test.install(map);
    if (test.pineTest) {
      const trees = map.nodes.filter(node => node.kind === "wood").slice(0, 15);
      if (trees.length !== 15) throw new Error("Çam testi için 15 ağaç üretilemedi.");
      for (const node of trees) node.tier = 4;
      map.nodes = [...map.nodes.filter(node => node.kind !== "wood"), ...trees];
      test.map.nodes = map.nodes;
      test.index = generator.spatialIndex(192);
      world.nodes = map.nodes.map(node => {
        const live = { ...node, hp: test.catalog.kinds[node.kind].max, respawnAt: 0 };
        test.index.add(live);
        return live;
      });
      world.treeDrops = [];
      world.dirhemDrops = [];
      test.pineTestTrees = trees.length;
    }
    world.map = "rural";
    if (journey && journey.hero) {
      const { x, y } = world.position || {};
      if (!Number.isFinite(x) || !Number.isFinite(y) || x < 14 || x > map.width - 14 ||
          y < 14 || y > map.height - 14 || terrain.obstacleAt(map, x, y, 14) ||
          world.nodes.some(n => n.hp && Math.hypot(n.x - x, n.y - y) < n.radius + 14)) {
        world.position = { ...map.spawn, facing: 0 };
      }
      return;
    }
    world.position = { ...map.spawn, facing: 0 };
    const focus = !journey && params.get("odak");
    const target = test.initialFocus = focus && map.nodes.find(node => node.id === focus);
    if (target) world.position = { x: target.x - 35, y: target.y, facing: 0 };
    else if (!journey && params.has("konum")) {
      const [x, y] = params.get("konum").split(",").map(Number);
      if (canStart(map, x, y)) {
        test.initialPoint = { x, y };
        world.position = { x, y, facing: 0 };
      }
    }
    const party = parties[test.party];
    if (party.length) {
      window.KervanciSave.state.mounts = {
        list: Array.from({ length: 8 }, (_, i) => party[i] ? { type: party[i] } : null),
        riding: 0, lastRidden: 0
      };
    }
    world.quick[0] = { kind: "axe8", count: 1 };
    world.quick[1] = { kind: "pickaxe8", count: 1 };
    world.quick[6] = { kind: "spear", count: 3 };
    if (test.night) window.KervanciSave.state.minute = 1260;
    miningProgress.levels.pickaxe7 = 6;
    if (test.pineTest) {
      world.quick[0] = { kind: "axe4", count: 1 };
      world.selected = 0;
      for (let tier = 1; tier <= 8; tier++) {
        const skillId = tier === 1 ? "axe" : "axe" + tier;
        miningProgress.levels[skillId] = 6;
        miningProgress.xp[skillId] = 1200 * 2 ** (tier - 1);
      }
    }
  }

  function enterTown(world, zone) {
    const { taif, homes } = window.KervanciMaps;
    journey.enter("taif");
    world.map = zone;
    world.nodes = [];
    test.map = test.environment = test.weatherArt = test.herds = test.index = test.current = null;
    const road = { to: atlas.start, name: "Taif Çevresi · T1", color: config.risk.green.color };
    test.gates = zone === "homes" ? [{ ...homes.exit, side: "east", color: "#ffd47d" }] : [
      { ...taif.gate, ...road, side: "south" },
      { x: taif.exit.x, y: taif.exit.y, to: "homes", name: "Taif Evleri", side: "west",
        spawn: { x: 1640, y: 470 }, facing: 4, color: "#ffd47d" },
      { ...taif.eastExit, ...road, side: "east" }
    ];
  }

  function install(world, rural, map) {
    test.map = map;
    const label = config.security[map.security];
    Object.assign(rural, {
      name: map.name + " · T" + map.tier + " · " + label, width: map.width, height: map.height,
      paths: map.paths, exit: { ...map.exits[1], name: "Doğu" }
    });
    test.gates = [];
    if (journey) {
      journey.enter(map.id);
      test.settings = journey.current;
      if (expedition && map.id === atlas.start) {
        const { eastExit } = window.KervanciMaps.taif;
        const west = map.exits.find(g => g.side === "west");
        test.gates.push({ ...west, to: "taif", name: atlas.town.settings.name, color: "#ffd47d",
          spawn: { x: eastExit.x - 68, y: eastExit.y }, facing: 4, message: "Taif’e döndün." });
      }
      for (const gate of map.exits.filter(g => g.to)) {
        const next = atlas.regions.get(gate.to).settings;
        test.gates.push({ ...gate, name: next.name + " · T" + next.tier + " · " + config.security[next.security],
          color: config.risk[next.security].color });
      }
    }
    if (map.id === atlas.start) addTaifPlants(map, rural.wildPlants || []);
    test.index = generator.spatialIndex(192);
    world.nodes = map.nodes.map(node => {
      const delta = journey && journey.nodes[node.id];
      const live = { ...node, hp: test.catalog.kinds[node.kind].max, respawnAt: 0 };
      if (delta) Object.assign(live, { hp: delta.hp, respawnAt: delta.respawnAt,
        tree: delta.tree && { ...delta.tree } });
      test.index.add(live);
      return live;
    });
  }

  function addTaifPlants(map, plants) {
    const entry = map.entrances.find(gate => gate.side === "west");
    if (!entry || !plants.length || map.nodes.some(node => node.id === "taif-plant-0")) return;
    // Try nearby clear ground on either side of the entrance.
    for (const east of [130, 200, 270, 340]) {
      for (const north of [-108, 108, -175, 175]) {
        const cluster = plants.map(({ kind }, index) => {
          const x = entry.x + east + index % 2 * 82;
          const y = entry.y + north + Math.floor(index / 2) * 73;
          return { kind, x, y, id: "taif-plant-" + index, radius: test.catalog.resourceRadius({ kind }) };
        });
        if (!cluster.every(({ x, y }) => canStart(map, x, y) && !terrain.obstacleAt(map, x, y, 34))) continue;
        map.nodes.push(...cluster);
        return;
      }
    }
  }

  function canStart(map, x, y) {
    const r = config.terrain.playerRadius;
    return Number.isFinite(x) && Number.isFinite(y) &&
      x >= r && y >= r && x <= map.width - r && y <= map.height - r &&
      !terrain.obstacleAt(map, x, y, r) &&
      !map.nodes.some(n => Math.hypot(n.x - x, n.y - y) <= n.radius + r);
  }

  let lastDisplay = -Infinity;
  function measure(player, mount, from, distance) {
    if (distance) {
      terrain.consumeEnergy(window.KervanciSave.state.stats.energy, distance, from);
      test.environment.walk(player, distance);
    }
    const now = performance.now();
    if (now - lastDisplay < 120) return;
    lastDisplay = now;
    const current = test.environment.surface(player.x, player.y, mount);
    test.current = { ...current, x: player.x, y: player.y, mount };
    test.showSurface?.(current);
    window.dispatchEvent(new Event("kervanci-stat-change"));
  }
})();
