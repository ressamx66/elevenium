"use strict";

// Standalone demos and the original expedition keep their own maps and slots.
(() => {
  const params = new URLSearchParams(location.search);
  if (["eski", "sefer", "haritaTest", "kirsal2", "kirsal3"].some(k => params.get(k) === "1")) return;

  const maps = window.KervanciMaps;
  const town = maps.taif;
  const regions = {
    kirsal2: { name: "Taif Kırsalı", pin: [893, 685], gate: town.exit,
      entry: { x: 3490, y: 1400, facing: 4 }, back: { x: 3740, y: 1400 }, facing: 0 },
    taif: { name: "Taif Şehri", pin: [1123, 573] },
    kirsal3: { name: "Taif Çayırları", pin: [1220, 455], gate: town.eastExit,
      entry: { x: 220, y: 1645, facing: 0 }, back: { x: 100, y: 1634 }, facing: 4 }
  };
  town.name = regions.taif.name;
  for (const [id, area] of Object.entries(regions)) {
    if (!area.gate) continue;
    Object.assign(area.gate, { to: "rural", region: id, name: area.name,
      spawn: area.entry, facing: area.entry.facing });
  }

  const key = "kervanci.hicaz.taif.v1";
  let previous, error = "";
  const validHero = hero => hero?.daily && hero.stats && Number.isFinite(hero.minute) &&
    (!hero.world || (Array.isArray(hero.world.quick) && Array.isArray(hero.world.bag)));
  function readLegacy(key) {
    try { return JSON.parse(localStorage.getItem(key)); } catch { return null; }
  }
  function firstHero() {
    const expedition = readLegacy("kervanci.sefer.v1")?.hero;
    const hero = validHero(expedition) ? expedition : readLegacy("kervanci.taif.v1");
    if (!validHero(hero)) return null;
    if (hero.world) {
      const { nodes, treeDrops, dirhemDrops, ...pack } = hero.world;
      hero.world = { ...pack, map: "taif", position: null, nodes: [] };
    }
    // A caravan parked in a former region must still be reachable.
    const parked = hero.mounts?.parked;
    if (parked?.animals && parked.map !== "taif") {
      parked.map = "taif";
      parked.animals.forEach((a, i) => Object.assign(a, { x: town.spawn.x + 36 * (i + 1), y: town.spawn.y }));
    }
    return JSON.stringify(hero);
  }
  function warn(message) {
    error = message;
    const button = document.getElementById("world-open");
    if (button) button.textContent = "Kayıt uyarısı · F9";
  }
  const storage = {
    getItem() {
      try {
        previous = localStorage.getItem(key);
        if (previous === null) return firstHero();
        const hero = JSON.parse(previous);
        const w = hero?.world;
        if (!validHero(hero) || !w || !Object.hasOwn(regions, w.region) ||
            w.map !== (w.region === "taif" ? "taif" : "rural") ||
            !Array.isArray(w.nodes) || !w.zones) throw new Error();
        return previous;
      } catch {
        warn("Kayıt okunamadı. Eski kayıt korunuyor, bu oturum geçici.");
        return null;
      }
    },
    setItem(_, value) {
      if (error || shared.switching) return;
      try {
        if (localStorage.getItem(key) !== previous) {
          return warn("Başka bir sekmede ilerleme var. Son kaydı yüklemek için sayfayı yenile.");
        }
        localStorage.setItem(key, value);
        previous = value;
      } catch {
        warn("Oyun kaydedilemedi. Tarayıcının depolama alanını kontrol et.");
      }
    }
  };

  function install(id) {
    if (id === "taif") return;
    const area = regions[id], map = maps.rural;
    const config = window.KervanciKirsal.routes[id].plan(map);
    const { width, height, seed, paths, population, enemySpawn } = config;
    const { x, y } = area.gate;
    const exit = { ...area.back, to: "taif", region: "taif", name: town.name,
      spawn: { x: x + (area.facing === 0 ? 94 : -94), y }, facing: area.facing };
    Object.assign(map, { name: area.name, width, height, seed, paths, population, enemySpawn, exit });
    Object.assign(config, { entry: area.entry, exit });
    map.landscape = window.KervanciLandscape.create(map, config);
  }

  function prepare(world, kinds) {
    if (!world.region && !world.nodes && !world.quick[0]) world.quick[0] = { kind: "axe", count: 1 };
    world.region ||= "taif";
    world.zones ||= {};
    install(world.region);
    world.nodes ??= world.map === "taif" ? [] :
      Object.entries(maps.rural.landscape.config.resources).flatMap(([kind, slots]) =>
        slots.map(([x,y]) => ({ kind, x, y, hp: kinds[kind].max, respawnAt: 0 })));
    if (world.map === "rural") maps.rural.landscape.place(world.nodes);
  }

  // The inventory belongs to the hero. Only the inactive zones are packed here.
  // Drop arrays have long-lived references in the renderer and harvesting code.
  function move(world, id, kinds, spears) {
    world.zones[world.region] = { nodes: world.nodes, actors: world.actors,
      treeDrops: world.treeDrops.slice(), dirhemDrops: world.dirhemDrops.slice(), spears: spears.slice() };
    const zone = world.zones[id] || {};
    delete world.zones[id];
    world.region = id;
    world.map = id === "taif" ? "taif" : "rural";
    world.nodes = zone.nodes;
    world.actors = zone.actors;
    world.treeDrops.splice(0, Infinity, ...(zone.treeDrops || []));
    world.dirhemDrops.splice(0, Infinity, ...(zone.dirhemDrops || []));
    spears.splice(0, Infinity, ...(zone.spears || []));
    prepare(world, kinds);
  }

  // Convert animation and herd clocks to wall time before leaving a region.
  function snapshot(enemies, wildlife, deer) {
    const now = Date.now(), tick = performance.now();
    return {
      enemies: enemies.map(({ x, y, hp, facing, shieldDurability, respawnAt }) =>
        ({ x, y, hp, facing, shieldDurability, respawn: now + respawnAt - tick })),
      deer: { x: deer.x, y: deer.y, fall: deer.fall && { ...deer.fall }, spearDrops: deer.spearDrops },
      animals: wildlife.map(a => ({
        id: a.id, x: a.x, y: a.y, hp: a.hp, row: a.row, weapon: a.weapon,
        attachedArrows: a.attachedArrows, drops: a.drops,
        died: a.hp ? null : now + a.deadAt - tick, recovery: a.recoverySeconds
      })), now
    };
  }
  function restore(data, enemies, wildlife, deer, herd) {
    if (!data) return;
    const now = Date.now(), tick = performance.now();
    enemies.forEach((e, i) => {
      const old = data.enemies[i];
      if (!old) return;
      Object.assign(e, old, { respawnAt: tick + old.respawn - now, returning: !!old.hp });
    });
    Object.assign(deer, data.deer);
    if (deer.fall) deer.fall.elapsed += Math.max(0, now - data.now) / 1000;
    wildlife.forEach((a, i) => {
      const old = data.animals[i];
      if (!old || a.id !== old.id) return;
      Object.assign(a, old);
      if (a.hp) return;
      a.drops = window.KervanciFauna.restoreDrops(a.type, old.drops);
      const age = Math.max(0, now - old.died);
      a.deadAt = tick - age;
      if (a.def) Object.assign(a, { state: "down", pose: "fall", deadTime: herd.time - age / 1000,
        recoverySeconds: old.recovery, respawnAt: herd.time + old.recovery - age / 1000 });
    });
  }
  const shared = window.KervanciTaifWorld = { storage, prepare, move, snapshot, restore, regions,
    get error() { return error; } };
})();
