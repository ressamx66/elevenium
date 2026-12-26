"use strict";

(() => {
  // Only an explicitly requested local session can replace the rural map.
  const local = location.protocol === "file:" || ["localhost", "127.0.0.1", "[::1]"].includes(location.hostname);
  const params = new URLSearchParams(location.search);
  if (!local || params.get("haritaTest") !== "1") return;

  const config = window.KervanciRegionConfig;
  const generator = window.KervanciRegionGenerator;
  const test = window.KervanciMapTest = { prepare, ground };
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
    world.quick[0] = { kind: "axe8", count: 1 };
    world.quick[1] = { kind: "pickaxe8", count: 1 };
    miningProgress.levels.pickaxe7 = 6;
    test.index = generator.spatialIndex(192);
    world.nodes = map.nodes.map(node => {
      const live = { ...node, hp: catalog.kinds[node.kind].max, respawnAt: 0 };
      test.index.add(live);
      return live;
    });
  }

  // A small interpolated colour field and seeded dry grass give the preview and game the same floor.
  function ground(map, maxWidth = map.width) {
    const { width, height } = map;
    const biome = config.biomes[map.biome];
    const sample = generator.sampleEnvironment(map);
    const layer = document.createElement("canvas");
    layer.width = Math.min(width, maxWidth);
    layer.height = Math.round(height * layer.width / width);
    const ctx = layer.getContext("2d");
    ctx.scale(layer.width / width, layer.height / height);
    const field = document.createElement("canvas");
    field.width = Math.ceil(width / 30);
    field.height = Math.ceil(height / 30);
    const tint = field.getContext("2d");
    tint.fillStyle = biome.ground;
    tint.fillRect(0, 0, field.width, field.height);
    let seed = map.seed;
    const rand = () => ((seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296);
    const grasses = [];
    for (let y = 0; y < field.height; y++) {
      for (let x = 0; x < field.width; x++) {
        const u = (x + .5) * width / field.width, v = (y + .5) * height / field.height;
        const env = sample(u, v);
        tint.fillStyle = biome.stone;
        tint.globalAlpha = env.rockiness ** 2 * .79;
        tint.fillRect(x, y, 1, 1);
        tint.fillStyle = biome.vegetation;
        tint.globalAlpha = env.vegetation ** 2 * .88;
        tint.fillRect(x, y, 1, 1);
        if (rand() < .11 && env.moisture < .38) grasses.push([u + rand() * 22, v + rand() * 22]);
      }
    }
    ctx.drawImage(field, 0, 0, width, height);
    ctx.strokeStyle = "#90602888";
    for (const [x, y] of grasses) {
      ctx.beginPath();
      for (const lean of [-5, 0, 4]) {
        ctx.moveTo(x, y);
        ctx.lineTo(x + lean, y - 3 - rand() * 7);
      }
      ctx.stroke();
    }
    ctx.lineCap = ctx.lineJoin = "round";
    for (const path of map.paths) {
      ctx.beginPath();
      path.points.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y));
      ctx.lineWidth = path.width + 10;
      ctx.strokeStyle = "#83593960";
      ctx.stroke();
      ctx.lineWidth = path.width;
      ctx.strokeStyle = "#e6c18ddf";
      ctx.stroke();
    }
    for (let i = 0; i < width * height / 430; i++) {
      ctx.fillStyle = i % 2 ? "#65462424" : "#fff0cc35";
      ctx.fillRect(rand() * width, rand() * height, 1 + rand() * 5, 1 + rand() * 2);
    }
    for (const { x, y } of map.terrain.water) {
      for (const [size, color] of [[35, "#81874592"], [28, "#c6b681"], [24, "#488d8e"], [18, "#6aafab"]]) {
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.ellipse(x, y, size, size * .61, -.15, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    return layer;
  }
})();
