"use strict";

// D1 uses one coordinate space. Region IDs describe content, never map transitions.
(() => {
  const shared = window.KervanciTaifWorld;
  if (!shared || new URLSearchParams(location.search).get("d1") !== "1") return;

  const town = window.KervanciMaps.taif;
  const regionWidth = 8192;
  // count is ground decor only. palmShare weights T1 palm vs T2 acacia clumps.
  const regions = [
    { id: "d1-1", seed: 1729, count: 270, scrub: .56, group: 3,
      treeCount: 34, palmShare: .55,
      animals: { gazelle: 9, rabbit: 6, quail: 8, lark: 3, scorpion: 2 },
      stones: ["sandstone", "splitStone", "pebbles"], plants: ["shrub", "dryGrass", "thorn"] },
    { id: "d1-2", seed: 4717, count: 118, scrub: .34, group: 2,
      treeCount: 10, palmShare: .25,
      animals: { rabbit: 3, lark: 6, scorpion: 3, snake: 1 },
      stones: ["pebbles", "pebbles", "slabs"], plants: ["dryGrass", "deadShrub"] },
    { id: "d1-3", seed: 6121, count: 425, scrub: .16, group: 5,
      treeCount: 18, palmShare: .18,
      animals: { gazelle: 5, partridge: 9, scorpion: 5, snake: 4 },
      stones: ["basalt", "basalt", "slabs", "outcrop"], plants: ["deadShrub", "thorn"] },
    { id: "d1-4", seed: 2557, count: 195, scrub: .65, group: 3,
      treeCount: 26, palmShare: .65,
      animals: { gazelle: 8, rabbit: 9, quail: 8, lark: 6, snake: 2 },
      stones: ["slabs", "splitStone"], plants: ["dryGrass", "tallGrass", "deadShrub"] },
    { id: "d1-5", seed: 3907, count: 510, scrub: .78, group: 6,
      treeCount: 54, palmShare: .72,
      animals: { gazelle: 18, rabbit: 12, quail: 12, partridge: 6, lark: 6, scorpion: 2 },
      stones: ["pebbles", "outcrop", "sandstone"], plants: ["shrub", "shrub", "thorn", "tallGrass"] },
    { id: "d1-6", seed: 8191, count: 342, scrub: .25, group: 4,
      treeCount: 22, palmShare: .36,
      animals: { gazelle: 6, rabbit: 3, partridge: 6, scorpion: 3, snake: 2 },
      stones: ["sandstone", "splitStone", "slabs", "outcrop"], plants: ["thorn", "shrub", "dryGrass"] }
  ];
  regions.forEach((region, i) => {
    region.left = town.width + i * regionWidth;
    region.right = region.left + regionWidth;
  });
  const end = regions.at(-1).right;
  const width = end + town.width;
  const start = { x: town.spawn.x, y: town.eastExit.y, facing: 0 };
  const taif = { id: "taif", name: "Taif" };
  const mecca = { id: "mekke", name: "Mekke" };
  function areaAt(x) {
    if (x < town.width) return taif;
    if (x >= end) return mecca;
    return regions[Math.floor((x - town.width) / regionWidth)];
  }

  // Project onto the straight desert crossing. The city boundaries are the
  // endpoints, so moving within a bazaar never adds to the journey.
  function journey(x) {
    const area = areaAt(x);
    const length = end - town.width;
    const distance = Math.max(0, Math.min(length, x - town.width));
    const fromTaif = Math.min(Math.round(distance), area === mecca ? length : length - 1);
    return {
      label: area.name || "Çöl " + (regions.indexOf(area) + 1) + "/" + regions.length,
      fromTaif, toMecca: length - fromTaif,
      tenths: Math.floor(distance * 1000 / length)
    };
  }

  // The east street meets its reflection at the other end of the desert.
  const mirror = box => ({ ...box, x: width - box.x - box.w });
  const walls = [...town.walls, ...town.gateTowers, ...town.westTowers].map(box => ({ ...box }));
  const places = [...town.places.map(p => ({ ...p })), ...town.places.map(p => ({
    ...mirror(p), description: p.description.replace("Taif’teki", "Mekke’deki")
  }))];
  const map = window.KervanciMaps.d1 = {
    width, height: town.height, places, walls: [...walls, ...walls.map(mirror)],
    seed: 1729, spawn: start, terrain: { water: [], relief: [] },
    paths: [...town.paths, ...town.paths.map(path => ({
      width: path.width, points: path.points.map(([x, y]) => [width - x, y])
    }))],
    drawGround
  };
  let debug = false;
  function locate(x) {
    const area = areaAt(x);
    map.area = area;
    const name = area.name || (debug ? "Çöl · Bölge " + (regions.indexOf(area) + 1) + "/" + regions.length : "Taif–Mekke Çölü");
    if (map.name === name) return false;
    map.name = name;
    if (area.name) {
      document.getElementById("mosque-title").textContent = area.name + " Camisi";
      document.getElementById("inn-title").textContent = area.name + " Hancısı";
    }
    return true;
  }
  function signs(ctx, camera, inView) {
    const { sign } = window.KervanciTaifArt;
    for (const [label, x, center] of [["TAİF", town.eastExit.x, start.x],
      ["MEKKE", width - town.eastExit.x, width - start.x]]) {
      if (inView(x, start.y, 110)) sign(ctx, label, x, start.y - 54, null, true);
      if (inView(center, town.gate.y, 240)) sign(ctx, label, center - 204, town.gate.y + 14, null, true);
    }
    if (!debug) return;
    ctx.save();
    ctx.setLineDash([12, 9]);
    ctx.strokeStyle = "#613721";
    ctx.lineWidth = 3;
    for (let i = 0; i <= regions.length; i++) {
      const x = town.width + i * regionWidth;
      if (x < camera.x || x > camera.x + camera.width) continue;
      ctx.beginPath();
      ctx.moveTo(x, camera.y);
      ctx.lineTo(x, camera.y + camera.height);
      ctx.stroke();
      const y = camera.y + camera.height * .36;
      if (i) sign(ctx, regions[i - 1].id, x - 62, y);
      if (i < regions.length) sign(ctx, regions[i].id, x + 62, y);
    }
    ctx.restore();
  }

  // Transparent 4 × 3 atlas. Cell index, opaque bounds, typical world width.
  // Cell 8 is a fallen branch and is deliberately unused.
  const props = {
    src: "MAP/col/hicaz-tas-cali.png", cell: 362, columns: 4,
    frames: {
      sandstone: [0, 47, 64, 268, 254, 42], splitStone: [1, 60, 73, 242, 237, 43],
      basalt: [2, 59, 61, 270, 251, 47], pebbles: [3, 84, 90, 210, 207, 33],
      dryGrass: [4, 53, 71, 242, 199, 31], shrub: [5, 54, 71, 254, 204, 43],
      thorn: [6, 28, 34, 317, 277, 53], deadShrub: [7, 75, 70, 223, 191, 39],
      outcrop: [9, 16, 80, 324, 183, 76], tallGrass: [10, 52, 31, 250, 272, 34],
      slabs: [11, 51, 72, 260, 206, 50]
    }
  };
  // Read a freshly parsed hero through the existing validated reader. No D1
  // writes, including autosave, character changes and pagehide, reach that slot.
  shared.storage = { getItem: shared.storage.getItem, setItem() {} };
  shared.prepare = (world, kinds) => {
    Object.assign(world, { map: "d1", region: "d1", position: { ...start },
      zones: {}, nodes: [], actors: null, spears: [], treeDrops: [], dirhemDrops: [] });
    map.nodeIndex = window.KervanciRegionGenerator.spatialIndex(512);
    for (const region of regions) plantTrees(region, world.nodes, kinds.wood.max);
    map.population = regions.flatMap(placeWildlife);
    window.KervanciSave.state.mounts = { list: [{ type: "camel" }], lastRidden: 0 };
    locate(start.x);
  };
  shared.desert = { map, regions, props, areaAt, journey, locate, signs, load, drawTreeShadows, wildlifeBlocked,
    get sand() { return textures?.[0]; }, get townImage() { return townImage; },
    toggleDebug() { debug = !debug; }, get debug() { return debug; } };

  const size = 512, bleed = 2;
  const cache = new Map(), recycled = [];
  let textures, townImage, townSource;
  const tileKey = (x, y) => y * Math.ceil(width / size) + x;
  const decor = new Map();
  let sprites;

  function randomStream(seed) {
    return () => ((seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296);
  }

  // Seeded clumps with smaller satellites, interspersed with lone specimens.
  // Index each footprint in every tile it can touch, including the bleed.
  function scatter(region) {
    const random = randomStream(region.seed);
    const pick = list => list[Math.floor(random() * list.length)];
    const placements = region.placements = [];
    for (let attempt = 0; attempt < region.count * 8 && placements.length < region.count; attempt++) {
      const cx = region.left + random() * regionWidth, cy = random() * map.height;
      const plants = random() < region.scrub;
      const group = random() < .32 ? 1 : 2 + Math.floor(random() * (region.group - 1));
      for (let i = 0; i < group && placements.length < region.count; i++) {
        const angle = random() * Math.PI * 2;
        const reach = i ? 35 + random() * 122 : 0;
        const x = Math.round(cx + Math.cos(angle) * reach);
        const y = Math.round(cy + Math.sin(angle) * reach * .75);
        const plant = i && random() < .2 ? !plants : plants;
        const kind = plant ? pick(region.plants) : i && random() < .48 ? "pebbles" : pick(region.stones);
        const w = Math.round(props.frames[kind][5] * (.8 + random() * .64) * (i ? .71 : 1));
        const margin = w * .65 + bleed;
        if (x < region.left + margin || x > region.right - margin || y < margin || y > map.height - margin) continue;
        // Leave an irregular strip of open sand along the continuous crossing.
        if (Math.abs(y - start.y) < margin + 42 + 44 * random()) continue;
        const nearby = decor.get(tileKey(Math.floor(x / size), Math.floor(y / size)));
        if (nearby?.some(p => Math.hypot(p.x - x, p.y - y) < (w + p.w) * .55 + 6)) continue;
        const item = { x, y, kind, w, flip: random() < .5, tilt: (random() - .5) * (plant ? .28 : .88) };
        placements.push(item);
        // Also cover the maximum spacing radius of a subsequent neighbour.
        const radius = margin + 64;
        for (let row = Math.max(0, Math.floor((y - radius) / size)); row <= Math.floor((y + radius) / size); row++) {
          for (let col = Math.floor((x - radius) / size); col <= Math.floor((x + radius) / size); col++) {
            const key = tileKey(col, row);
            if (!decor.has(key)) decor.set(key, []);
            decor.get(key).push(item);
          }
        }
      }
    }
  }
  regions.forEach(scatter);
  for (const items of decor.values()) items.sort((a, b) => a.y - b.y);

  // Independent streams keep edits local to one region and leave the sand unchanged.
  // Index the actual harvest nodes, so a stump and its regrown tree share one entry.
  function plantTrees(region, nodes, hp) {
    const random = randomStream(region.seed ^ 0x7a15);
    const left = Math.max(town.width + 360, region.left + 80);
    const right = Math.min(end - 360, region.right - 80);
    let count = 0;
    function place(x, y, tier) {
      if (x < left || x > right || y < 240 || y > map.height - 90) return false;
      // Leave room for the canopy south of the east-west road.
      if (y > start.y - 150 && y < start.y + 310) return false;
      const nearby = decor.get(tileKey(Math.floor(x / size), Math.floor(y / size)));
      if (nearby?.some(p => Math.hypot(p.x - x, p.y - y) < 30 + p.w / 2)) return false;
      if (map.nodeIndex.query(x - 155, y - 155, x + 155, y + 155)
          .some(n => Math.hypot(n.x - x, (n.y - y) * 1.2) < 155)) return false;
      const node = { id: region.id + "-tree-" + ++count, x, y, kind: "wood", tier, hp, respawnAt: 0,
        scale: .82 + random() * .24, mirror: random() < .5 };
      nodes.push(node);
      map.nodeIndex.add(node);
      return true;
    }
    for (let attempt = 0; count < region.treeCount && attempt < region.treeCount * 24; attempt++) {
      const x = Math.round(left + random() * (right - left));
      const y = Math.round(random() * map.height);
      const tier = random() < region.palmShare ? 1 : 2;
      if (!place(x, y, tier)) continue;
      const group = Math.min(region.treeCount - count, 1 + Math.floor(random() * 4));
      for (let i = 0, placed = 0; i < 12 && placed < group; i++) {
        const angle = random() * Math.PI * 2, distance = 162 + random() * 190;
        const nx = Math.round(x + Math.cos(angle) * distance);
        const ny = Math.round(y + Math.sin(angle) * distance * .78);
        if (place(nx, ny, random() < .8 ? tier : 3 - tier)) placed++;
      }
    }
  }

  // Keep roaming, flight and pursuit away from the road and both bazaars.
  function wildlifeBlocked(x, y, radius) {
    return x < town.width + 320 + radius || x > end - 320 - radius ||
      Math.abs(y - start.y) < 78 + radius;
  }

  function placeWildlife(region) {
    const random = randomStream(region.seed ^ 0x5ab1);
    const sites = [];
    const centers = [];
    for (const [type, count] of Object.entries(region.animals)) {
      const def = window.KervanciFauna.species[type];
      const margin = def.radius + 18;
      let placed = 0;
      for (let attempt = 0; placed < count && attempt < count * 30; attempt++) {
        const x = region.left + 160 + random() * (regionWidth - 320);
        const y = 200 + random() * (map.height - 400);
        if (wildlifeBlocked(x, y, 140) || centers.some(p => Math.hypot(p.x - x, p.y - y) < 370)) continue;
        const herd = region.id + "-" + type + "-" + placed;
        const groupSize = Math.min(count - placed, def.herd);
        for (let i = 0, members = 0; members < groupSize && i < groupSize * 18; i++) {
          const angle = random() * Math.PI * 2, distance = Math.sqrt(random()) * 105;
          const nx = Math.round(x + Math.cos(angle) * distance);
          const ny = Math.round(y + Math.sin(angle) * distance);
          if (map.nodeIndex.query(nx - 72, ny - 72, nx + 72, ny + 72)
              .some(n => Math.hypot(n.x - nx, n.y - ny) < margin + 32)) continue;
          const nearby = decor.get(tileKey(Math.floor(nx / size), Math.floor(ny / size)));
          if (nearby?.some(p => Math.hypot(p.x - nx, p.y - ny) < margin + p.w / 2)) continue;
          if (sites.some(p => Math.hypot(p.x - nx, p.y - ny) < 48)) continue;
          if (!members) centers.push({ x, y });
          sites.push({ id: herd + "-" + members, herd, type, species: def.name, tier: def.tier,
            group: def.group, x: nx, y: ny });
          members++;
          placed++;
        }
      }
    }
    return sites;
  }

  // A single soft contact shadow, separate from the permanent ground tiles.
  let treeShadow;
  function drawTreeShadows(ctx, nodes) {
    for (const node of nodes) {
      if (node.tree?.state !== "STANDING") continue;
      if (!treeShadow) {
        treeShadow = document.createElement("canvas");
        treeShadow.width = treeShadow.height = 96;
        const c = treeShadow.getContext("2d");
        const shade = c.createRadialGradient(48, 48, 1, 48, 48, 48);
        shade.addColorStop(0, "#48200977");
        shade.addColorStop(1, "#48200900");
        c.fillStyle = shade;
        c.fillRect(0, 0, 96, 96);
      }
      const s = node.scale;
      ctx.drawImage(treeShadow, node.x - 40 * s, node.y + 19 - 16 * s, 110 * s, 39 * s);
    }
  }

  // Downsample the cutouts and bake contact shadows once, outside the frame loop.
  const stampSize = 160, stampWidth = 112;
  function prepareSprites(sheet) {
    const result = {};
    for (const [kind, [index, dx, dy, sw, sh]] of Object.entries(props.frames)) {
      const c = surface(stampSize, stampSize);
      const sx = index % props.columns * props.cell + dx;
      const sy = Math.floor(index / props.columns) * props.cell + dy;
      const scale = stampWidth / sw;
      c.imageSmoothingQuality = "high";
      c.shadowColor = "#401e0b94";
      c.shadowOffsetX = 4;
      c.shadowOffsetY = 7;
      c.shadowBlur = 8;
      // Include the antialiased fringe beyond the measured bounds.
      const w = (sw + 12) * scale, h = (sh + 12) * scale;
      c.drawImage(sheet, sx - 6, sy - 6, sw + 12, sh + 12,
        (stampSize - w) / 2, (stampSize - h) / 2, w, h);
      result[kind] = c.canvas;
    }
    return result;
  }

  function paintDecor(c, left, top) {
    if (!sprites) return;
    const items = decor.get(tileKey(left / size, top / size));
    if (!items) return;
    for (const { x, y, kind, w, flip, tilt } of items) {
      if (Math.abs(x - left - size / 2) > size / 2 + w + bleed ||
          Math.abs(y - top - size / 2) > size / 2 + w + bleed) continue;
      const side = w * stampSize / stampWidth;
      c.save();
      c.translate(x, y);
      c.rotate(tilt);
      if (flip) c.scale(-1, 1);
      c.drawImage(sprites[kind], -side / 2, -side / 2, side, side);
      c.restore();
    }
  }
  function surface(w, h) {
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    return canvas.getContext("2d");
  }
  function fade(c, x0, y0, x1, y1) {
    const mask = c.createLinearGradient(x0, y0, x1, y1);
    mask.addColorStop(0, "transparent");
    mask.addColorStop(1, "black");
    c.globalCompositeOperation = "destination-in";
    c.fillStyle = mask;
    c.fillRect(0, 0, c.canvas.width, c.canvas.height);
  }
  function load(root) {
    const atlas = new Image();
    atlas.onload = () => {
      // 2 × 2 cells of 627px. Avoid sampling across the four cut edges.
      textures = [0, 1, 2, 3].map(i => {
        const c = surface(616, 616);
        c.drawImage(atlas, 5 + i % 2 * 627, 5 + (i >> 1) * 627, 616, 616, 0, 0, 616, 616);
        if (!i) {
          fade(c, 0, 0, 132, 0);
          fade(c, 0, 0, 0, 132);
        } else {
          const mask = c.createRadialGradient(308, 308, 56, 308, 308, 307);
          mask.addColorStop(0, "black");
          mask.addColorStop(.5, "#000b");
          mask.addColorStop(1, "transparent");
          c.globalCompositeOperation = "destination-in";
          c.fillStyle = mask;
          c.fillRect(0, 0, 616, 616);
        }
        return c.canvas;
      });
    };
    atlas.onerror = () => { document.getElementById("region").textContent = "Çöl dokusu yüklenemedi"; };
    atlas.src = root + "MAP/col/Dört Parçalı Çöl Zemin Doku Atlası-1.png";
    const sheet = new Image();
    sheet.onload = () => {
      sprites = prepareSprites(sheet);
      cache.clear(); // Some visible tiles may have been painted before decode.
    };
    sheet.onerror = () => { document.getElementById("region").textContent = "Çöl dekoru yüklenemedi"; };
    sheet.src = root + props.src;
  }

  // Paint in world coordinates so neighbours reproduce the same overlapping
  // strokes, even after eviction. No pixel reads (also works on file://).
  function paint(c, left, top) {
    c.save();
    c.translate(bleed - left, bleed - top);
    c.fillStyle = "#efbd80";
    c.fillRect(left - bleed, top - bleed, size + 2 * bleed, size + 2 * bleed);
    const right = left + size + bleed, bottom = top + size + bleed;
    for (let y = Math.floor((top - bleed - 660) / 440) * 440; y < bottom; y += 440) {
      const offset = (y / 440 & 1) * 174;
      for (let x = Math.floor((left - bleed - 660) / 440) * 440; x < right + offset; x += 440) {
        // Variable scale and row offset break up the repeated dune ridges.
        const extent = 590 + Math.abs((x * 31 + y * 13) % 71);
        c.drawImage(textures[0], x - offset, y, extent, extent);
      }
    }
    for (let row = Math.floor((top - 800) / 330); row * 330 < bottom + 510; row++) {
      for (let col = Math.floor((left - 850) / 420); col * 420 < right + 510; col++) {
        let seed = Math.imul(col, 374761393) ^ Math.imul(row, 668265263);
        const rand = () => ((seed = Math.imul(1664525, seed) + 1013904223 | 0) >>> 0) / 4294967296;
        if (rand() < .28) continue;
        const x = col * 420 + rand() * 330, y = row * 330 + rand() * 260;
        const w = 340 + rand() * 680, h = 245 + rand() * 435;
        const radius = Math.max(w, h) / 2;
        if (x + radius < left - bleed || y + radius < top - bleed || x - radius > right || y - radius > bottom) continue;
        c.save();
        c.translate(x, y);
        c.rotate((rand() - .5) * .85);
        c.globalAlpha = .48 + rand() * .51;
        const kind = rand();
        c.drawImage(textures[kind < .5 ? 1 : kind < .73 ? 2 : 3], -w / 2, -h / 2, w, h);
        c.restore();
      }
    }
    paintDecor(c, left, top);
    c.restore();
  }

  function drawGround(ctx, camera, sx, sy, source) {
    const x0 = Math.floor(camera.x / size), y0 = Math.floor(camera.y / size);
    const x1 = Math.floor((camera.x + camera.width) / size);
    const y1 = Math.floor((camera.y + camera.height) / size);
    ctx.save();
    ctx.scale(sx, sy);
    ctx.translate(-camera.x, -camera.y);
    if (!textures) {
      ctx.fillStyle = "#efbd80";
      ctx.fillRect(camera.x, camera.y, camera.width, camera.height);
    } else {
      for (const [key, tile] of cache) {
        if (tile.x < x0 - 1 || tile.x > x1 + 1 || tile.y < y0 - 1 || tile.y > y1 + 1) {
          cache.delete(key);
          if (recycled.length < 6) recycled.push(tile.ctx);
        }
      }
      // Visible tiles take priority. Warm at most one nearby tile per frame.
      let warm = true;
      for (let y = Math.max(0, y0 - 1); y <= y1 + 1 && y * size < map.height; y++) {
        for (let x = Math.max(0, x0 - 1); x <= x1 + 1 && x * size < width; x++) {
          const visible = x >= x0 && x <= x1 && y >= y0 && y <= y1;
          const key = tileKey(x, y);
          if (!visible && (!warm || cache.has(key))) continue;
          let tile = cache.get(key);
          if (!tile) {
            if (!visible) warm = false;
            const c = recycled.pop() || surface(size + bleed * 2, size + bleed * 2);
            paint(c, x * size, y * size);
            tile = { x, y, ctx: c };
            cache.set(key, tile);
          }
          if (visible) ctx.drawImage(tile.ctx.canvas, x * size - bleed, y * size - bleed);
        }
      }
    }
    if (source && source !== townSource) {
      const c = surface(town.width, town.height);
      c.drawImage(source, 0, 0);
      fade(c, town.width, 0, town.width - 124, 0);
      townImage = c.canvas;
      townSource = source;
    }
    if (townImage && camera.x < town.width) ctx.drawImage(townImage, 0, 0);
    if (townImage && camera.x + camera.width > end) {
      ctx.translate(width, 0);
      ctx.scale(-1, 1);
      ctx.drawImage(townImage, 0, 0);
    }
    ctx.restore();
  }
})();
