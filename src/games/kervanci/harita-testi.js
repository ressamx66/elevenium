"use strict";

(() => {
  // Only an explicitly requested local session can replace the rural map.
  const local = location.protocol === "file:" || ["localhost", "127.0.0.1", "[::1]"].includes(location.hostname);
  const params = new URLSearchParams(location.search);
  if (!local || params.get("haritaTest") !== "1") return;

  const config = window.KervanciRegionConfig;
  const generator = window.KervanciRegionGenerator;
  const terrain = window.KervanciTerrain;
  const test = window.KervanciMapTest = { prepare, ground: window.KervanciTerrainArt?.ground, measure, canStart };
  test.climate = { weather: "auto", event: "auto", season: "auto", clockRate: 1, trails: true, weight: 1 };
  const atlas = window.KervanciHicaz;
  const journey = test.journey = params.get("dunya") === "1" ? atlas?.open({
    getItem: key => localStorage.getItem(key),
    setItem: (key, value) => localStorage.setItem(key, value)
  }) : null;
  const parties = { foot: [], camel: ["camel"], horse: ["horse"], donkey: ["donkey"], caravan: ["camel", "horse", "donkey"] };
  test.party = Object.hasOwn(parties, params.get("grup")) ? params.get("grup") : "foot";
  test.night = params.get("vakit") === "gece";
  function prepare(world, rural, catalog, miningProgress) {
    test.catalog = catalog;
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
    const start = performance.now();
    const map = generator.generate(test.settings, catalog);
    test.elapsed = performance.now() - start;
    test.install = next => install(world, rural, next);
    test.install(map);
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
      for (const gate of map.exits.filter(g => g.to)) {
        const next = atlas.regions.get(gate.to).settings;
        test.gates.push({ ...gate, name: next.name + " · T" + next.tier + " · " + config.security[next.security],
          color: config.risk[next.security].color });
      }
    }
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
