"use strict";

window.KervanciTerrainArt = (() => {
  const config = window.KervanciRegionConfig;
  const terrain = window.KervanciTerrain;
  const clamp = value => Math.max(0, Math.min(1, value));
  const rgb = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));

  function layer(width, height) {
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(width);
    canvas.height = Math.round(height);
    return canvas;
  }

  // Shaded relief is a cached, low-resolution colour field. Sunlight falls from
  // the northwest. Sand ripples follow the contour instead of the pixel grid.
  function tint(map, field, mode) {
    const step = mode ? 10 : 5;
    const canvas = layer(map.width / step, map.height / step);
    const { width, height } = canvas;
    const ctx = canvas.getContext("2d"), image = ctx.createImageData(width, height);
    const biome = config.biomes[map.biome];
    const ground = rgb(biome.ground), plants = rgb(biome.vegetation), stone = rgb(biome.stone);
    const colors = Object.fromEntries(Object.entries(config.terrain.surfaces).map(([k, v]) => [k, rgb(v.color)]));
    const f = field.value;
    for (let j = 0; j < height; j++) {
      const y = (j + .5) * map.height / height;
      for (let i = 0; i < width; i++) {
        const x = (i + .5) * map.width / width;
        const k = 4 * (j * width + i);
        const h = f(field.height, x, y);
        const shade = f(field.shade, x, y);
        if (mode) {
          const t = mode === "height" ? h : clamp(f(field.slope, x, y) / 45);
          const color = mode === "surface" ? colors[terrain.natural(map, field, x, y)] :
            mode === "height" ? [42 + t * 204, 86 + t * 115, 81 + t * 52] :
              [67 + t * 186, 158 - t * 93, 125 - t * 86];
          for (let c = 0; c < 3; c++) image.data[k + c] = color[c] + 16 * shade;
        } else {
          const wet = f(field.moisture, x, y);
          const rock = clamp((f(field.stone, x, y) - .33) * 1.42);
          const green = clamp((f(field.plants, x, y) - .31) * 1.55) * (1 - rock * .76);
          const dune = y * .24 + 1.9 * Math.sin(x * .016 + y * .012) + h * 23;
          const ripple = (Math.sin(dune) + .42 * Math.sin(dune * 2)) * clamp(1 - wet * 4) * (1 - rock) * 6;
          const light = shade * 32 + (h - .36) * 16 + ripple;
          for (let c = 0; c < 3; c++) {
            const base = ground[c] + (stone[c] - ground[c]) * rock;
            image.data[k + c] = base + green * (plants[c] - base) + light;
          }
        }
        image.data[k + 3] = 255;
      }
    }
    ctx.putImageData(image, 0, 0);
    return canvas;
  }

  function outline(ctx, points, closed = false) {
    ctx.beginPath();
    for (let i = 0; i < points.length; i++) {
      const p = points[i];
      if (i) ctx.lineTo(p[0], p[1]);
      else ctx.moveTo(p[0], p[1]);
    }
    if (closed) ctx.closePath();
  }
  function pebble(ctx, x, y, size) {
    ctx.fillStyle = "#44292155";
    ctx.beginPath();
    ctx.ellipse(x + .7, y + 1, size, .6 * size, -.16, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#fff0c585";
    ctx.fillRect(x - size * .75, y - size * .45, size * 1.2, .6 * size);
  }
  function tuft(ctx, x, y, green, rand) {
    ctx.strokeStyle = green ? "#52602ab0" : "#89562f99";
    ctx.beginPath();
    for (let n = -2; n <= 2; n++) {
      ctx.moveTo(x + n * .6, y);
      ctx.lineTo(x + n * (1.7 + rand() * 2), y - rand() * 7 - 2);
    }
    ctx.stroke();
    ctx.fillStyle = "#ffdf9fa6";
    ctx.fillRect(x - 2, y - 4, 2, 4);
  }
  function details(ctx, map, field, rand) {
    const area = map.width * map.height;
    for (let i = 0; i < area / 235; i++) {
      const x = rand() * map.width, y = rand() * map.height;
      ctx.fillStyle = i % 2 ? "#6743231f" : "#fff3cd32";
      ctx.fillRect(x, y, 1 + rand() * 4, 1 + rand() * 1.8);
      if (i % 7) continue;
      const key = terrain.natural(map, field, x, y);
      if (key === "rock" || key === "steep") {
        for (let j = 0; j < 3; j++) pebble(ctx, x + rand() * 18, y + rand() * 10, rand() * 3 + .8);
      } else if (key === "scrub" || rand() < .09) {
        tuft(ctx, x, y, key === "scrub", rand);
        if (key === "scrub") tuft(ctx, x + 12, y - rand() * 12, true, rand);
      }
    }
  }

  function road(ctx, path, rand) {
    const { width, type, points } = path;
    ctx.save();
    outline(ctx, points);
    const surface = config.terrain.roads[type];
    for (const [extra, color] of [[14, "#63452913"], [7, "#73512d26"], [2, "#75533342"], [0, surface.color]]) {
      ctx.globalAlpha = type === "abandoned" ? .54 : .94;
      ctx.lineWidth = width + extra;
      ctx.strokeStyle = color;
      ctx.stroke();
    }
    ctx.lineWidth = width * .76;
    ctx.strokeStyle = "#ffdfaa33";
    ctx.stroke();
    ctx.lineWidth = 1;
    for (let i = 1; i < points.length; i++) {
      const a = points[i - 1], b = points[i], dx = b[0] - a[0], dy = b[1] - a[1];
      const length = Math.hypot(dx, dy);
      if (!length) continue;
      for (let n = 0; n < length * width / 54; n++) {
        const f = rand(), off = (rand() - .5) * width * 1.16;
        const x = a[0] + f * dx + dy * off / length, y = a[1] + f * dy - dx * off / length;
        if (Math.abs(off) > width * .45 && rand() < .27) {
          if (rand() < .2) tuft(ctx, x, y, false, rand);
          else pebble(ctx, x, y, 1 + rand() * 2.2);
        } else if (type === "abandoned" && rand() < .1) tuft(ctx, x, y, false, rand);
        else {
          ctx.fillStyle = rand() < .5 ? "#7542202b" : "#fff2c34a";
          ctx.fillRect(x, y, 1 + 4 * rand(), 1 + rand());
        }
      }
    }
    if (width >= 38) {
      for (const side of [-1, 1]) {
        const track = points.map(([x, y], i) => {
          const a = points[Math.max(0, i - 1)], b = points[Math.min(points.length - 1, i + 1)];
          const dx = b[0] - a[0], dy = b[1] - a[1];
          const offset = (side * width * .22 + rand() * 2) / (Math.hypot(dx, dy) || 1);
          return [x + offset * dy, y - offset * dx];
        });
        outline(ctx, track);
        ctx.lineWidth = 3;
        ctx.strokeStyle = "#95633533";
        ctx.setLineDash([28, 3, 53, 6]);
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  function spring(ctx, shape, rand) {
    const { x, y, radius, points } = shape;
    ctx.save();
    outline(ctx, points, true);
    for (const [width, color] of [[34, "#74803945"], [18, "#78743688"], [11, "#e0c68e"], [5, "#715e42"]]) {
      ctx.lineWidth = width;
      ctx.strokeStyle = color;
      ctx.stroke();
    }
    const pool = ctx.createRadialGradient(x, y - 6, 2, x, y, radius * .75);
    pool.addColorStop(0, "#296f78");
    pool.addColorStop(.65, "#488e8c");
    pool.addColorStop(1, "#87c2ad");
    ctx.fillStyle = pool;
    ctx.fill();
    ctx.clip();
    ctx.strokeStyle = "#cbf0d476";
    ctx.lineWidth = 4;
    ctx.stroke();
    for (let i = 0; i < 32; i++) {
      ctx.fillStyle = "#f6fedb77";
      ctx.fillRect(x + (rand() - .5) * radius * 1.55, y + (rand() - .5) * radius * .86, rand() * 9 + 2, 1);
    }
    ctx.restore();
    for (const [px, py] of points) {
      if (rand() < .45) tuft(ctx, px, py, true, rand);
      else if (rand() < .48) pebble(ctx, px, py, 2 + rand() * 3);
    }
  }

  function bluff(ctx, shape, basalt, rand) {
    const { x, y, radius, points } = shape;
    const rock = (tone, alpha = 1) => "hsla(" + (basalt ? "21 9% " : "27 32% ") + tone + "% / " + alpha + ")";
    function facet(p, color) {
      outline(ctx, p, true);
      ctx.fillStyle = color;
      ctx.fill();
    }
    ctx.save();
    ctx.translate(5, 7);
    ctx.shadowBlur = 9;
    ctx.shadowColor = "#38221299";
    facet(points, "#3b211b75");
    ctx.restore();
    const rise = radius * (.25 + rand() * .45);
    const peak = [x - radius * .13, y - rise];
    const ledges = points.map(([u, v]) => {
      const fraction = .35 + rand() * .38;
      return [u + (peak[0] - u) * fraction, v + (peak[1] - v) * fraction - rand() * rise * .25];
    });
    // Irregular lit facets, shadowed cracks and small scree at the foot of the outcrop.
    const faces = points.map((a, i) => ({ a, b: points[(i + 1) % points.length],
      c: ledges[(i + 1) % points.length], d: ledges[i] }));
    faces.sort((a, b) => a.a[1] + a.b[1] - b.a[1] - b.b[1]);
    facet(points, rock(27));
    facet(ledges, rock(41));
    for (const { a, b, c, d } of faces) {
      const light = 34 - (a[0] - x) * .19 + 16 * rand() - (basalt ? 9 : 0);
      facet([d, c, peak], rock(light + 9));
      facet([a, b, d], rock(light - 10));
      facet([b, c, d], rock(light));
      const mid = [a[0] * .56 + d[0] * .44, a[1] * .56 + d[1] * .44];
      facet([mid, d, [d[0] + (c[0] - d[0]) * .23, d[1] + (c[1] - d[1]) * .23]], rock(72, .5));
      outline(ctx, [d, c]);
      ctx.lineWidth = .85;
      ctx.strokeStyle = rock(80, .53);
      ctx.stroke();
      if (a[1] >= y - 6 && rand() < .8) {
        for (let i = 0; i < 3; i++) {
          const u = a[0] + rand() * 12 - 6, v = a[1] + 5 * rand(), r = 2 + rand() * 6;
          const tip = [u - .25 * r, v - .94 * r];
          facet([[u - r, v], tip, [u + r, v - r * .25], [u + .55 * r, v + r * .25]], rock(light - 8));
          facet([[u - r, v], tip, [u + r * .24, v - r * .38]], rock(light + 12));
        }
      }
    }
  }

  function ground(map, maxWidth = map.width, mode = "") {
    const field = terrain.fieldFor(map);
    const scale = Math.min(1, maxWidth / map.width);
    const canvas = layer(map.width * scale, map.height * scale);
    const ctx = canvas.getContext("2d");
    ctx.scale(canvas.width / map.width, canvas.height / map.height);
    ctx.lineCap = ctx.lineJoin = "round";
    ctx.drawImage(tint(map, field, mode), 0, 0, map.width, map.height);
    let seed = map.seed;
    const rand = () => ((seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296);
    if (!mode) details(ctx, map, field, rand);
    for (const path of [...map.paths].reverse()) {
      if (!mode) road(ctx, path, rand);
      else {
        outline(ctx, path.points);
        ctx.strokeStyle = mode === "surface" ? config.terrain.surfaces[config.terrain.roads[path.type].surface].color : "#fff3c994";
        ctx.lineWidth = mode === "surface" ? path.width : 7;
        ctx.stroke();
      }
    }
    for (const shape of [...map.terrain.water, ...map.terrain.relief]) {
      if (mode) {
        outline(ctx, shape.points, true);
        ctx.fillStyle = config.terrain.surfaces[shape.type].color;
        ctx.fill();
      } else if (shape.type === "water") spring(ctx, shape, rand);
      else bluff(ctx, shape, map.biome === "basalt", rand);
    }
    return canvas;
  }
  return { ground };
})();
