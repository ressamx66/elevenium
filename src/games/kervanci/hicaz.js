"use strict";

window.KervanciHicaz = (() => {
  const config = window.KervanciRegionConfig;
  const start = "taif-cevresi";
  const directions = {
    north: { name: "Kuzey", glyph: "↑", dx: 0, dy: -1, facing: 6 },
    east: { name: "Doğu", glyph: "→", dx: 1, dy: 0, facing: 0 },
    south: { name: "Güney", glyph: "↓", dx: 0, dy: 1, facing: 2 },
    west: { name: "Batı", glyph: "←", dx: -1, dy: 0, facing: 4 }
  };
  // Adjacent cells are joined in both directions. px/py are only atlas coordinates.
  const sites = [
    ["hurma", "Hurma Bahçeleri", 0, 0, 2, "palms", "green", 237, 126, 124],
    ["sidr", "Sidr Vadisi", 1, 0, 4, "sidr", "yellow", 721, 350, 100],
    ["bakir", "Bakır Tepeleri", 2, 0, 5, "rock", "red", 1181, 566, 146],
    ["sarp", "Sarp Geçit", 3, 0, 7, "mountain", "black", 2091, 787, 94],
    [start, "Taif Çevresi", 0, 1, 1, "farms", "green", 611, 149, 308],
    ["akasya", "Akasya Ovası", 1, 1, 2, "acacia", "yellow", 714, 372, 279],
    ["dere", "Kuru Dere", 2, 1, 4, "wadi", "red", 963, 598, 327],
    ["harre", "Kara Harre", 3, 1, 8, "basalt", "black", 1603, 808, 284],
    ["vadi", "Ceylan Vadisi", 0, 2, 3, "valley", "yellow", 817, 112, 490],
    ["vaha", "Kervan Vahası", 1, 2, 6, "oasis", "green", 1137, 335, 476],
    ["kum", "Kızıl Kumlar", 2, 2, 5, "dunes", "red", 1258, 548, 512],
    ["col", "Issız Çöl", 3, 2, 6, "desert", "black", 1397, 763, 468]
  ];
  const regions = new Map();
  for (const [id, name, col, row, tier, biome, security, seed, px, py] of sites) {
    const neighbors = {};
    for (const [side, { dx, dy }] of Object.entries(directions)) {
      const neighbor = sites.find(s => s[2] === col + dx && s[3] === row + dy);
      if (neighbor) neighbors[side] = neighbor[0];
    }
    const rough = security === "red" || security === "black";
    const density = rough ? { rare: security === "black" ? 75 : 48, bandits: security === "black" ? 52 : 32 } : {};
    if (biome === "desert" || biome === "dunes") density.ores = 32;
    const settings = config.settings({ id, name, biome, security, tier, seed, neighbors, roads: 2,
      roadType: biome === "mountain" ? "pass" : rough ? "dirt" : "caravan", density,
      width: rough ? 2112 : 1728, height: rough ? 1536 : 1296 });
    regions.set(id, { settings, px, py });
  }

  // The city is a stop on the route, not a thirteenth generated region.
  const town = { px: 116, py: 222, settings: { id: "taif", name: "Taif Şehri",
    neighbors: { south: start } } };
  // Breadth-first search gives walking instructions, never a teleport.
  function route(from, to) {
    const queue = [{ id: from, steps: [] }], seen = new Set([from]);
    for (const item of queue) {
      if (item.id === to) return item.steps;
      const place = item.id === "taif" ? town : regions.get(item.id);
      const links = place.settings.neighbors;
      const next = item.id === start && to === "taif" ? { ...links, west: "taif" } : links;
      for (const [side, id] of Object.entries(next)) {
        if (seen.has(id)) continue;
        queue.push({ id, steps: [...item.steps, { side, id }] });
        seen.add(id);
      }
    }
    return [];
  }

  function arrival(map, exit, sourceId) {
    if (sourceId === "taif" && map.id === start && exit.to === start) {
      const entry = map.entrances.find(e => e.side === "west");
      return { x: entry.x, y: entry.y, facing: directions.east.facing };
    }
    const back = map.exits.find(e => e.side === exit.opposite && e.to === sourceId);
    const entry = map.entrances.find(e => e.side === exit.opposite);
    if (!back || !entry || exit.to !== map.id) throw new Error("Karşılıklı geçit bulunamadı.");
    return { x: entry.x, y: entry.y, facing: directions[exit.side].facing };
  }

  const key = "kervanci.hicaz.test.v1";
  const expeditionKey = "kervanci.sefer.v1";
  function open(storage, expedition = false) {
    const saveKey = expedition ? expeditionKey : key;
    let data = { version: config.version, region: start, visited: [], changes: {}, revision: 0 };
    let error = "", locked = false;
    try {
      const saved = JSON.parse(storage.getItem(saveKey) || "null");
      if (saved) {
        if (saved.version !== config.version || !regions.has(saved.region) ||
            !Array.isArray(saved.visited) || !saved.visited.every(id => regions.has(id)) ||
            !Number.isSafeInteger(saved.revision) || !saved.changes || !saved.hero?.stats ||
            !["hunger", "thirst", "energy", "health", "strength"].every(key =>
              Number.isFinite(saved.hero.stats[key]?.current) && Number.isFinite(saved.hero.stats[key].max)) ||
            !Array.isArray(saved.hero.world?.quick) || saved.hero.world.quick.length !== 8 ||
            !Array.isArray(saved.hero.world.bag) || saved.hero.world.bag.length !== 15 ||
            !saved.hero.daily || !Number.isFinite(saved.hero.minute)) throw new Error();
        for (const [id, delta] of Object.entries(saved.changes)) {
          const positioned = a => Number.isFinite(a?.x) && Number.isFinite(a?.y);
          if (!regions.has(id) || delta.seed !== regions.get(id).settings.seed || !delta.nodes ||
              ![delta.animals, delta.bandits, delta.treeDrops, delta.dirhemDrops, delta.spears].every(
                list => Array.isArray(list) && list.every(positioned)) ||
              ![...delta.animals, ...delta.bandits].every(a => Number.isFinite(a.hp) && Number.isFinite(a.respawn)) ||
              !Object.values(delta.nodes).every(n => Number.isFinite(n?.hp) && Number.isFinite(n.respawnAt))) throw new Error();
        }
        data = saved;
      }
    } catch {
      locked = true;
      error = "Dünya kaydı okunamadı. Eski kayıt korunuyor, bu oturum geçici.";
    }
    const visited = new Set(data.visited);
    let here = expedition && data.hero?.world.map !== "rural" ? "taif" : data.region;
    if (here !== "taif") visited.add(here);
    const known = id => regions.has(id) || (expedition && id === "taif");
    let destination = known(data.destination) && data.destination !== here ? data.destination : null;
    function enter(id) {
      if (!known(id)) throw new Error("Bilinmeyen bölge.");
      here = id;
      if (id !== "taif") {
        data.region = id;
        visited.add(id);
      }
      if (destination === id) destination = null;
    }
    // The save contains no terrain cells, art or duplicate spawn plans.
    function captureRegion(test, world, spears, now, tick) {
      const { map, catalog, herds, bandits } = test;
      const { nodes, treeDrops, dirhemDrops } = world;
      const changed = {};
      for (const node of nodes) {
        if (node.tree ? node.tree.hits || node.tree.state !== "STANDING" :
          node.hp !== catalog.kinds[node.kind].max || node.respawnAt) {
          changed[node.id] = { hp: node.hp, respawnAt: node.respawnAt, tree: node.tree && { ...node.tree } };
        }
      }
      const animals = herds.animals.map(a => ({
        id: a.id, x: a.x, y: a.y, hp: a.hp, row: a.row, weapon: a.weapon, attachedArrows: a.attachedArrows,
        drops: a.drops, recovery: a.hp ? 0 : a.recoverySeconds,
        respawn: a.hp ? 0 : now + Math.max(0, a.respawnAt - herds.time) * 1000
      }));
      const enemies = bandits.map(b => ({ id: b.id, x: b.x, y: b.y, hp: b.hp, facing: b.facing,
        hidden: b.hidden, shieldDurability: b.shieldDurability, respawn: b.hp ? 0 : now + Math.max(0, b.respawnAt - tick) }));
      data.changes[map.id] = { seed: map.seed, nodes: changed, animals, bandits: enemies,
        environment: test.environment?.snapshot(),
        treeDrops: treeDrops.slice(), dirhemDrops: dirhemDrops.slice(), spears: spears.slice() };
    }
    function capture(test, state, spears, now = Date.now(), tick = performance.now()) {
      if (here !== "taif") captureRegion(test, state.world, spears, now, tick);
      if (locked) return;
      const { nodes, treeDrops, dirhemDrops, ...pack } = state.world;
      try {
        const previous = storage.getItem(saveKey);
        if ((previous ? JSON.parse(previous).revision : 0) !== data.revision) {
          locked = true;
          error = "Dünya başka bir sekmede değişti. Son kaydı yüklemek için sayfayı yenile.";
          return;
        }
        const revision = data.revision + 1;
        storage.setItem(saveKey, JSON.stringify({ ...data, hero: { ...state, world: pack },
          visited: [...visited], destination, revision, savedAt: now }));
        data.revision = revision;
        data.savedAt = now;
        error = "";
      } catch {
        error = "Dünya kaydedilemedi. Tarayıcının depolama alanını kontrol et.";
      }
    }
    function restore(test, world, spears, now = Date.now(), tick = performance.now()) {
      const delta = data.changes[test.map.id];
      if (!delta) return;
      const animals = new Map(delta.animals.map(a => [a.id, a]));
      for (const a of test.herds.animals) {
        const old = animals.get(a.id);
        if (!old || (!old.hp && old.respawn <= now)) continue;
        Object.assign(a, { x: old.x, y: old.y, hp: old.hp, row: old.row, attachedArrows: old.attachedArrows });
        if (!a.hp) {
          a.recoverySeconds = old.recovery || a.def.respawn;
          const left = (old.respawn - now) / 1000, age = Math.max(0, a.recoverySeconds - left);
          Object.assign(a, { state: "down", pose: "fall", deadTime: -age, deadAt: tick - age * 1000,
            drops: window.KervanciFauna.restoreDrops(a.type, old.drops), weapon: old.weapon,
            respawnAt: left, hidden: !old.drops && age > 12 });
        }
      }
      for (const b of test.bandits) {
        const old = delta.bandits.find(other => other.id === b.id);
        if (!old || (!old.hp && old.respawn <= now)) continue;
        Object.assign(b, { x: old.x, y: old.y, hp: old.hp, facing: old.facing,
          hidden: old.hidden, shieldDurability: old.shieldDurability, respawnAt: old.hp ? 0 : tick + old.respawn - now,
          returning: !!old.hp && Math.hypot(b.home.x - old.x, b.home.y - old.y) > 1 });
      }
      world.treeDrops.push(...delta.treeDrops.filter(d => d.expires > now));
      world.dirhemDrops.push(...delta.dirhemDrops.filter(d => d.expiresAt > now));
      spears.push(...delta.spears);
    }
    return { visited, enter, capture, restore,
      get here() { return here; },
      get current() { return regions.get(data.region).settings; },
      get environment() { return data.changes[data.region]?.environment || {}; },
      get nodes() { return data.changes[data.region]?.nodes || {}; },
      get hero() { return data.hero; },
      get error() { return error; },
      get savedAt() { return data.savedAt; },
      get destination() { return destination; },
      set destination(id) { destination = known(id) && id !== here ? id : null; }
    };
  }
  return { regions, town, directions, route, arrival, open, start, key, expeditionKey };
})();
