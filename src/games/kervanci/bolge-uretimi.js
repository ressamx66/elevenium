"use strict";

window.KervanciRegionGenerator = (() => {
  const config = window.KervanciRegionConfig;
  const clamp = value => Math.max(0, Math.min(1, value));
  const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const { playerRadius } = config.terrain;
  const terrain = window.KervanciTerrain;
  const spacing = 82;

  function randomStream(seed) {
    let state = seed >>> 0;
    return () => {
      state = (Math.imul(1664525, state) + 1013904223) >>> 0;
      return state / 4294967296;
    };
  }

  // Smooth value noise. Hashing lattice coordinates keeps samples independent of traversal order.
  function lattice(seed, x, y) {
    let n = seed ^ Math.imul(x, 374761393) ^ Math.imul(y, 668265263);
    n = Math.imul(n ^ (n >>> 13), 1274126177);
    return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
  }
  const smooth = x => x * x * (3 - 2 * x);
  const mix = (a, b, t) => a + (b - a) * t;
  function noise(seed, x, y, size) {
    const u = x / size, v = y / size;
    const i = Math.floor(u), j = Math.floor(v);
    const a = smooth(u - i), b = smooth(v - j);
    return mix(mix(lattice(seed, i, j), lattice(seed, i + 1, j), a),
      mix(lattice(seed, i, j + 1), lattice(seed, i + 1, j + 1), a), b);
  }

  function environment(region, water) {
    const { seed, density, biome, width, height } = region;
    const climate = config.biomes[biome].climate;
    function elevation(x, y) {
      return .68 * noise(seed, x, y, 415) + .32 * noise(seed + 23, x, y, 135);
    }
    return (x, y) => {
      const altitude = elevation(x, y);
      const slope = clamp(5 * Math.hypot(elevation(x + 32, y) - altitude, elevation(x, y + 32) - altitude));
      let waterDistance = Math.hypot(width, height);
      for (const source of water) waterDistance = Math.min(waterDistance, Math.hypot(x - source.x, y - source.y));
      const wet = Math.exp(-waterDistance / 205);
      const temperature = clamp(climate.heat / 100 + .2 * (.5 - altitude) + .12 * (noise(seed + 61, x, y, 360) - .5));
      const moisture = clamp(climate.moisture / 155 + .58 * wet + .36 * noise(seed + 11, x, y, 310) - .17 * temperature);
      const rockiness = clamp((altitude * .55 + slope * .6 + noise(seed + 7, x, y, 168) * .4) *
        (.35 + density.relief / 100));
      const fertility = clamp(.78 * moisture + .45 * noise(seed + 71, x, y, 278) - .37 * rockiness);
      const vegetation = clamp(.6 * fertility + .45 * noise(seed + 47, x, y, 185) + .24 * wet - .14 * temperature);
      return { altitude, moisture, temperature, fertility, rockiness, vegetation, waterDistance, slope };
    };
  }

  function roadClearance(paths, x, y) {
    let clearance = Infinity;
    for (const path of paths) {
      for (let i = 1; i < path.points.length; i++) {
        const a = path.points[i - 1][0], b = path.points[i - 1][1];
        const c = path.points[i][0], d = path.points[i][1];
        const dx = c - a, dy = d - b;
        const t = clamp(((x - a) * dx + (y - b) * dy) / (dx * dx + dy * dy || 1));
        const ux = x - a - t * dx, uy = y - b - t * dy;
        clearance = Math.min(clearance, Math.sqrt(ux * ux + uy * uy) - path.width / 2);
      }
    }
    return clearance;
  }

  function spatialIndex(cellSize) {
    const buckets = new Map();
    const cell = x => Math.floor(x / cellSize);
    const key = (i, j) => i + "," + j;
    function add(node) {
      const id = key(cell(node.x), cell(node.y));
      if (!buckets.has(id)) buckets.set(id, []);
      buckets.get(id).push(node);
    }
    function query(left, top, right, bottom) {
      const result = [];
      for (let y = cell(top); y <= cell(bottom); y++) {
        for (let x = cell(left); x <= cell(right); x++) {
          const bucket = buckets.get(key(x, y));
          if (bucket) result.push(...bucket);
        }
      }
      return result;
    }
    return { add, query };
  }

  // Stone and berry sprites have no high-tier variants. Their density budgets are
  // ceilings: reduce both proportionally if they alone would exceed the low band.
  function lowBandCapacity(region, flexible, rocks, shrubs) {
    const weights = config.tierBands[Math.floor((region.tier - 1) / 2)];
    const high = weights.slice(1).reduce((sum, w) => sum + w, 0);
    const total = rocks + shrubs;
    if (!high || !total || !flexible) return { rocks, shrubs };
    const slots = Math.min(total, Math.round(flexible * weights[0] / high));
    const rockSlots = Math.round(slots * rocks / total);
    return { rocks: rockSlots, shrubs: slots - rockSlots };
  }

  function tierPlan(total, fixedLow, tier) {
    const weights = config.tierBands[Math.floor((tier - 1) / 2)].map((w, i) => i * 2 < tier ? w : 0);
    const sum = weights.reduce((a, b) => a + b);
    const low = Math.max(fixedLow, Math.round(total * weights[0] / sum));
    const plan = [low - fixedLow, 0, 0, 0];
    let remaining = total - low, weight = sum - weights[0];
    for (let i = 1; i < weights.length && weight; i++) {
      plan[i] = Math.round(remaining * weights[i] / weight);
      remaining -= plan[i];
      weight -= weights[i];
    }
    return plan;
  }
  function weighted(items, weight, random) {
    const weights = items.map(weight);
    let value = random() * weights.reduce((a, b) => a + b, 0);
    return items.find((_, i) => (value -= weights[i]) < 0) ?? items[items.length - 1];
  }

  function assignResources(groups, region, catalog, random) {
    const { trees, rocks, ores, shrubs } = groups;
    const biome = config.biomes[region.biome];
    const fixed = rocks.length + shrubs.length;
    const plans = tierPlan(trees.length + ores.length + fixed, fixed, region.tier);
    const flexible = [...trees, ...ores];
    // Ore sites along the same vein share an affinity for the same tier band.
    for (const site of ores) {
      site.order = .82 * noise(region.seed + 917, site.x, site.y, 370) + .18 * site.order;
    }
    flexible.sort((a, b) => a.order - b.order);
    const choices = Object.keys(catalog.grades).filter(kind => catalog.grades[kind] <= region.tier);
    const stoneKinds = choices.filter(kind => catalog.grades[kind] === 1);
    const rare = region.density.rare / 100;
    const preference = kind => biome.minerals.includes(kind) ? 4 : 1;
    const nodes = [];
    function place(site, kind, tier) {
      const { x, y } = site;
      const node = { id: region.id + "-" + nodes.length, kind, tier, x, y };
      node.radius = catalog.resourceRadius(node);
      if (kind === "wood") {
        node.scale = .92 + .16 * random();
        node.mirror = random() < .5;
      }
      nodes.push(node);
    }
    for (const site of rocks) place(site, weighted(stoneKinds, preference, random), 1);
    for (const site of shrubs) place(site, "food", 1);
    let band = 0;
    for (const site of flexible) {
      while (band < plans.length && plans[band] === 0) band++;
      if (band === plans.length) throw new Error("Tier dağılımı geçersiz.");
      plans[band]--;
      const low = 2 * band + 1, high = Math.min(region.tier, low + 1);
      if (site.group === "trees") {
        const levels = low === high ? [low] : [low, high];
        const eligible = levels.filter(level => level !== 1 || site.waterDistance <= 390);
        if (!eligible.length) continue;
        const tier = eligible.length === 1 ? eligible[0] : weighted(eligible, level => {
          const affinity = biome.trees.includes(level) ? 3 : 1;
          return affinity * (level === 1 ? 1 + 3 * Math.exp(-site.waterDistance / 145) : 1) *
            (level > low ? rare : 1 - rare);
        }, random);
        place(site, "wood", tier);
      } else {
        const candidates = choices.filter(kind => catalog.grades[kind] > 1 &&
          catalog.grades[kind] >= low && catalog.grades[kind] <= high);
        const hasBoth = candidates.some(id => catalog.grades[id] === low) &&
          candidates.some(id => catalog.grades[id] > low);
        const kind = weighted(candidates, id => preference(id) *
          (!hasBoth ? 1 : catalog.grades[id] > low ? rare : 1 - rare), random);
        place(site, kind, catalog.grades[kind]);
      }
    }
    return nodes;
  }

  function generate(input, catalog) {
    const region = config.settings(input);
    const { seed, width, height, tier, density } = region;
    const biome = config.biomes[region.biome];
    const random = randomStream(seed);
    const area = width * height / 1e6;
    const risk = config.risk[region.security];
    const count = key => Math.round(area * config.limits[key] *
      Math.min(100, density[key] * (key === "predators" || key === "bandits" ? risk[key] : 1)) / 100);
    const spawn = { x: Math.round(width / 2), y: Math.round(height / 2) };
    const gates = [
      { side: "west", x: 38, y: spawn.y, opposite: "east" },
      { side: "east", x: width - 38, y: spawn.y, opposite: "west" }
    ];
    if (region.neighbors.north) gates.push({ side: "north", x: spawn.x, y: 38, opposite: "south" });
    if (region.neighbors.south) gates.push({ side: "south", x: spawn.x, y: height - 38, opposite: "north" });
    const exits = gates.map(gate => ({ ...gate, to: region.neighbors[gate.side] ?? null }));
    const entrances = gates.map(({ side, x, y }) => ({ side,
      x: x + (side === "west" ? 54 : side === "east" ? -54 : 0),
      y: y + (side === "north" ? 54 : side === "south" ? -54 : 0) }));
    const water = [];
    const relief = [];
    const index = spatialIndex(128);
    const near = (x, y, radius) => index.query(x - radius, y - radius, x + radius, y + radius);
    const reserved = [spawn, ...exits, ...entrances, ...region.landmarks];
    function clear(x, y, gap) {
      return !near(x, y, gap).some(other => Math.hypot(x - other.x, y - other.y) < gap);
    }
    let sites = [];
    for (let y = 70; y < height - 52; y += 26) {
      for (let x = 70; x < width - 52; x += 26) {
        const point = { x: Math.round(x + random() * 24 - 12), y: Math.round(y + random() * 24 - 12) };
        if (reserved.some(anchor => distance(point, anchor) < 95)) continue;
        sites.push(point);
      }
    }
    function choose(amount, gap, score, accept = () => true) {
      if (!amount) return [];
      const ranked = [];
      for (const site of sites) {
        if (accept(site)) ranked.push({ site, score: score(site) });
      }
      ranked.sort((a, b) => b.score - a.score);
      const selected = [];
      for (const { site } of ranked) {
        if (!clear(site.x, site.y, gap)) continue;
        index.add(site);
        selected.push(site);
        if (selected.length === amount) break;
      }
      return selected;
    }
    const waterCount = density.water ? Math.max(1, count("water")) : 0;
    // Clearance between landforms leaves space for the widest road on either side.
    const room = p => p.x > 154 && p.x < width - 154 && p.y > 154 && p.y < height - 154 &&
      reserved.every(anchor => distance(anchor, p) > 167);
    for (const site of choose(waterCount, 268, p => noise(seed + 11, p.x, p.y, 310) + random() * .32, room)) {
      water.push(terrain.feature(site, "water", random));
    }
    const sample = environment(region, water);
    for (const site of sites) {
      Object.assign(site, sample(site.x, site.y));
      site.order = random();
    }
    for (const site of choose(count("relief"), 268, p => p.rockiness + random() * .35, room)) {
      relief.push(terrain.feature(site, "cliff", random));
    }
    const map = { ...region, version: config.version, climate: { ...biome.climate }, spawn, exits, entrances,
      terrain: { water, relief } };
    const field = terrain.build(map, sample);
    const paths = map.paths = window.KervanciRoads.generate(map, field, noise);
    // Each segment is at most a few cells long. Test only nearby segments.
    const segments = spatialIndex(144);
    let range = 0;
    for (const { points, width } of paths) {
      for (let i = 1; i < points.length; i++) {
        const a = points[i - 1], b = points[i];
        const gap = 44 + width / 2;
        range = Math.max(range, gap + Math.hypot(b[0] - a[0], b[1] - a[1]) / 2);
        segments.add({ x: (a[0] + b[0]) / 2, y: (a[1] + b[1]) / 2, a, b, gap });
      }
    }
    // Reserve the route before scattering resources. Keep a full interaction ring
    // around each node, including the space for the player beside a targeted tree.
    sites = sites.filter(site => {
      const { x, y } = site;
      if (!clear(x, y, 145)) return false;
      if (range && segments.query(x - range, y - range, x + range, y + range).some(
        s => terrain.segmentDistance2(x, y, s.a, s.b) < s.gap * s.gap)) return false;
      site.rockiness = field.value(field.stone, x, y);
      site.slope = field.value(field.slope, x, y) / 45;
      return true;
    });
    const groups = {};
    const size = key => key === "ores" && tier === 1 ? 0 : count(key);
    const vein = p => 1 - Math.abs(noise(seed + 173, p.x, p.y, 240) * 2 - 1);
    // Leave room inside the northern edge for the tallest standing sprite.
    const canopy = tier >= 4 ? 262 : 179;
    groups.trees = choose(size("trees"), 112, p => p.vegetation + .18 * random(),
      p => p.y >= canopy && p.x >= 102 && p.x <= width - 102 &&
        (tier > 1 || p.waterDistance <= 390) && (biome.climate.moisture > 20 || p.moisture > .19));
    groups.ores = choose(size("ores"), spacing, p => .72 * vein(p) + .58 * p.rockiness + .14 * random());
    const capacity = lowBandCapacity(region, groups.trees.length + groups.ores.length, size("rocks"), size("shrubs"));
    groups.rocks = choose(capacity.rocks, spacing, p => p.rockiness + .24 * p.slope + .25 * random());
    groups.shrubs = choose(capacity.shrubs, spacing, p => p.fertility + .4 * random());
    for (const [group, placements] of Object.entries(groups)) {
      for (const site of placements) site.group = group;
    }
    const nodes = assignResources(groups, region, catalog, random);
    const population = window.KervanciFauna.populate(map, count, sites, clear, index.add, randomStream(seed + 923));
    const camps = [];
    const sentries = choose(count("bandits"), 62, p => random() + p.vegetation * .5 +
      (risk.ambush && roadClearance(paths, p.x, p.y) < 110 ? .7 : 0),
      p => [spawn, ...entrances].every(anchor => distance(p, anchor) >= risk.sight + 90));
    for (const [i, { x, y }] of sentries.entries()) {
      const id = region.id + "-bandit-" + i;
      const ambush = i > 0 && random() < risk.ambush;
      if (risk.ambush && !ambush) camps.push({ id, x, y });
      population.push({ id, group: "bandits", species: "Eşkıya", x, y, ambush });
    }
    map.camps = camps;
    // Thin the trees after generation to keep existing resource IDs and save data aligned.
    // Trees are ordered by tier band, so sample across the full list.
    const trees = nodes.filter(node => node.kind === "wood");
    const limit = config.maxTreesPerMap;
    if (trees.length > limit) {
      const kept = new Set(Array.from({ length: limit }, (_, i) =>
        trees[Math.floor((i + .5) * trees.length / limit)]));
      map.nodes = nodes.filter(node => node.kind !== "wood" || kept.has(node));
    } else {
      map.nodes = nodes;
    }
    map.population = population;
    return map;
  }

  // Test traversal on the same circular footprints used by the character.
  function walkability(map) {
    const step = 12, cols = Math.ceil(map.width / step), rows = Math.ceil(map.height / step);
    const cells = new Uint8Array(cols * rows);
    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < cols; x++) {
        const px = (x + .5) * step, py = (y + .5) * step;
        if (px < playerRadius || py < playerRadius || px > map.width - playerRadius ||
            py > map.height - playerRadius) cells[y * cols + x] = 1;
      }
    }
    for (const shape of [...map.terrain.water, ...map.terrain.relief]) {
      const r = shape.radius + playerRadius;
      for (let y = Math.floor((shape.y - r) / step); y <= (shape.y + r) / step; y++) {
        for (let x = Math.floor((shape.x - r) / step); x <= (shape.x + r) / step; x++) {
          if (terrain.intersects(shape, (x + .5) * step, (y + .5) * step, playerRadius)) cells[y * cols + x] = 1;
        }
      }
    }
    for (const node of map.nodes) {
      const r = node.radius + playerRadius;
      for (let y = Math.floor((node.y - r) / step); y <= (node.y + r) / step; y++) {
        for (let x = Math.floor((node.x - r) / step); x <= (node.x + r) / step; x++) {
          if (Math.hypot((x + .5) * step - node.x, (y + .5) * step - node.y) < r) cells[y * cols + x] = 1;
        }
      }
    }
    const indexOf = p => Math.floor(p.y / step) * cols + Math.floor(p.x / step);
    const queue = new Int32Array(cells.length);
    queue[0] = indexOf(map.spawn);
    cells[queue[0]] = 2;
    let head = 0, tail = 1;
    while (head < tail) {
      const current = queue[head++];
      for (const next of [current + 1, current - 1, current + cols, current - cols]) {
        if (cells[next] !== 0 || Math.abs(next % cols - current % cols) > 1) continue;
        cells[next] = 2;
        queue[tail++] = next;
      }
    }
    return { cells, cols, rows, step, ratio: tail / cells.length };
  }

  return { generate, sampleEnvironment: map => environment(map, map.terrain.water),
    walkability, spatialIndex, roadClearance };
})();
