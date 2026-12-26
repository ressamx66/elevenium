"use strict";

window.KervanciTerrain = (() => {
  const config = window.KervanciRegionConfig;
  const { terrain } = config;
  const fields = new WeakMap();
  const clamp = x => Math.min(1, Math.max(0, x));

  // Store the same shoreline and cliff footprint for movement, rendering and export.
  function feature(site, type, random) {
    const water = type === "water";
    const size = 42 + 30 * random(), aspect = water ? .4 + .37 * random() : .26 + .44 * random();
    const angle = (random() - .5) * 1.26;
    const count = water ? 32 : 23;
    const bend = random() * 2 * Math.PI;
    const points = [];
    for (let i = 0; i < count; i++) {
      const t = i * 2 * Math.PI / count;
      const r = size * (.78 + .11 * Math.cos(3 * t + bend) + .07 * Math.sin(5 * t - bend) +
        (random() - .5) * (water ? .07 : .29));
      const x = Math.cos(t) * r, y = Math.sin(t) * r * aspect;
      points.push([Math.round(site.x + x * Math.cos(angle) - y * Math.sin(angle)),
        Math.round(site.y + x * Math.sin(angle) + y * Math.cos(angle))]);
    }
    const radius = Math.ceil(Math.max(...points.map(([x, y]) => Math.hypot(x - site.x, y - site.y))));
    return { x: site.x, y: site.y, type, radius, points };
  }

  function segmentDistance2(x, y, a, b) {
    const dx = b[0] - a[0], dy = b[1] - a[1];
    const t = clamp(((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1));
    return (x - a[0] - t * dx) ** 2 + (y - a[1] - t * dy) ** 2;
  }

  function intersects(shape, x, y, r) {
    if ((x - shape.x) ** 2 + (y - shape.y) ** 2 > (shape.radius + r) ** 2) return false;
    let inside = false, a = shape.points.at(-1);
    for (const b of shape.points) {
      if (segmentDistance2(x, y, a, b) <= r * r) return true;
      if ((a[1] > y) !== (b[1] > y) && x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]) inside = !inside;
      a = b;
    }
    return inside;
  }

  function obstacleAt(map, x, y, r = 0) {
    for (const shape of map.terrain.water) if (intersects(shape, x, y, r)) return shape;
    for (const shape of map.terrain.relief) if (intersects(shape, x, y, r)) return shape;
    return null;
  }

  // Sample once per grid vertex. Hills and depressions are added locally, then
  // gradients are computed from that final elevation, including the shoreline.
  function build(map, sample) {
    if (fields.has(map)) return fields.get(map);
    const cols = Math.ceil(map.width / (2 * terrain.step)) * 2 + 1;
    const rows = Math.ceil(map.height / (2 * terrain.step)) * 2 + 1;
    const dx = map.width / (cols - 1), dy = map.height / (rows - 1);
    const make = () => new Float32Array(cols * rows);
    const height = make(), moisture = make(), plants = make(), stone = make(), slope = make(), shade = make();
    const relief = map.density.relief / 100;
    for (let j = 0; j < rows; j++) {
      for (let i = 0; i < cols; i++) {
        const k = j * cols + i, p = sample(i * dx, j * dy);
        height[k] = .1 + p.altitude * (.12 + .68 * relief);
        moisture[k] = p.moisture;
        plants[k] = p.vegetation;
        stone[k] = p.rockiness;
      }
    }
    for (const shape of [...map.terrain.water, ...map.terrain.relief]) {
      const hill = shape.type === "cliff";
      const radius = shape.radius * (hill ? 3.5 : 2.7);
      const left = Math.max(0, Math.floor((shape.x - radius) / dx));
      const top = Math.max(0, Math.floor((shape.y - radius) / dy));
      for (let y = top; y < rows && y * dy <= shape.y + radius; y++) {
        for (let x = left; x < cols && x * dx <= shape.x + radius; x++) {
          const k = y * cols + x;
          const d = ((x * dx - shape.x) ** 2 + (y * dy - shape.y) ** 2) / (radius * radius);
          if (d > 1) continue;
          const blend = (1 - d) ** 2;
          height[k] = clamp(height[k] + blend * (hill ? .16 + relief * .35 : -.15));
          if (hill) stone[k] = clamp(stone[k] + .65 * blend);
        }
      }
    }
    for (let j = 0; j < rows; j++) {
      for (let i = 0; i < cols; i++) {
        const k = j * cols + i;
        const gx = (height[i + 1 < cols ? k + 1 : k] - height[i ? k - 1 : k]) * 85 / dx;
        const gy = (height[j + 1 < rows ? k + cols : k] - height[j ? k - cols : k]) * 85 / dy;
        slope[k] = Math.atan(Math.hypot(gx, gy)) * 180 / Math.PI;
        shade[k] = Math.max(-1, Math.min(1, (gx + gy) * .88));
      }
    }
    function value(data, x, y) {
      const u = clamp(x / map.width) * (cols - 1), v = clamp(y / map.height) * (rows - 1);
      const i = Math.min(cols - 2, Math.floor(u)), j = Math.min(rows - 2, Math.floor(v));
      const k = j * cols + i, a = u - i, b = v - j;
      return (1 - b) * ((1 - a) * data[k] + a * data[k + 1]) +
        b * ((1 - a) * data[k + cols] + a * data[k + cols + 1]);
    }
    const field = { cols, rows, dx, dy, height, slope, shade, moisture, plants, stone, value };
    fields.set(map, field);
    return field;
  }

  function fieldFor(map) {
    return fields.get(map) || build(map, window.KervanciRegionGenerator.sampleEnvironment(map));
  }

  function roadAt(map, x, y) {
    for (const path of map.paths) {
      const r = path.width / 2;
      for (let i = 1; i < path.points.length; i++) {
        const a = path.points[i - 1], b = path.points[i];
        if (x < Math.min(a[0], b[0]) - r || x > Math.max(a[0], b[0]) + r ||
            y < Math.min(a[1], b[1]) - r || y > Math.max(a[1], b[1]) + r) continue;
        if (segmentDistance2(x, y, a, b) <= r * r) return path;
      }
    }
    return null;
  }

  function natural(map, f, x, y) {
    if (f.value(f.slope, x, y) >= 32) return "steep";
    if (f.value(f.stone, x, y) >= .69) return "rock";
    if (f.value(f.plants, x, y) >= .62) return "scrub";
    if (f.value(f.moisture, x, y) < .22 || map.biome === "dunes") return "sand";
    return "plain";
  }

  function at(map, x, y, mount) {
    const f = fieldFor(map);
    const feature = obstacleAt(map, x, y);
    const road = !feature && roadAt(map, x, y);
    const key = feature ? feature.type : road ? terrain.roads[road.type].surface : natural(map, f, x, y);
    const { name, speed, energy } = terrain.surfaces[key];
    const bonus = terrain.mountSpeed[mount]?.[road ? road.type : key] ?? 1;
    return { key, road: road?.type, name: road ? terrain.roads[road.type].name : name,
      speed: speed * bonus, energy, height: f.value(f.height, x, y), slope: f.value(f.slope, x, y) };
  }

  function consumeEnergy(stat, distance, surface) {
    stat.current = Math.max(0, stat.current - distance * terrain.energyPerUnit * surface.energy);
  }

  return { feature, intersects, obstacleAt, segmentDistance2, build, fieldFor, natural, roadAt, at, consumeEnergy };
})();
