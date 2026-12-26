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
  const parties = { foot: [], camel: ["camel"], horse: ["horse"], donkey: ["donkey"], caravan: ["camel", "horse", "donkey"] };
  test.party = Object.hasOwn(parties, params.get("grup")) ? params.get("grup") : "foot";
  test.night = params.get("vakit") === "gece";
  function prepare(world, rural, catalog, miningProgress) {
    test.catalog = catalog;
    try {
      test.settings = config.settings(JSON.parse(params.get("ayar") || "{}"));
      test.playing = params.has("ayar");
    } catch {
      test.settings = config.settings();
      test.error = "Bağlantıdaki ayarlar geçersiz. Varsayılan bölge açıldı.";
    }
    const start = performance.now();
    const map = test.map = generator.generate(test.settings, catalog);
    test.elapsed = performance.now() - start;
    Object.assign(rural, {
      name: map.name + " · T" + map.tier + " · Test", width: map.width, height: map.height,
      paths: map.paths, exit: { ...map.exits[1], name: "Doğu" }
    });
    // Never mutate the base map during play. The normal harvesting code owns hp, timers and drops.
    world.map = "rural";
    world.position = { ...map.spawn, facing: 0 };
    const focus = params.get("odak");
    const target = test.initialFocus = focus && map.nodes.find(node => node.id === focus);
    if (target) world.position = { x: target.x - 35, y: target.y, facing: 0 };
    else if (params.has("konum")) {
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
    test.index = generator.spatialIndex(192);
    world.nodes = map.nodes.map(node => {
      const live = { ...node, hp: catalog.kinds[node.kind].max, respawnAt: 0 };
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
    if (distance) terrain.consumeEnergy(window.KervanciSave.state.stats.energy, distance, from);
    const now = performance.now();
    if (now - lastDisplay < 120) return;
    lastDisplay = now;
    const current = terrain.at(test.map, player.x, player.y, mount);
    test.current = { ...current, x: player.x, y: player.y, mount };
    test.showSurface?.(current);
    window.dispatchEvent(new Event("kervanci-stat-change"));
  }
})();
