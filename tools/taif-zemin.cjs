"use strict";

// Offline only. Use the canvas dependency already installed for animation-test.
const fs = require("node:fs");
const path = require("node:path");
const { createCanvas, loadImage, Path2D } = require("../animation-test/node_modules/@napi-rs/canvas");
global.window = {};
require("../src/games/kervanci/taif.js");
const map = window.KervanciMaps.taif;
const { width, height, paths, places } = map;
const canvas = createCanvas(width, height);
const ctx = canvas.getContext("2d");
let seed = 700;
const random = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
const clamp = t => Math.max(0, Math.min(t, 1));
const mix = (a, b, t) => a + (b - a) * t;
const smooth = t => t * t * (3 - 2 * t);

// The strongest wear wins at a crossing, so no road has an end cap or seam.
const wear = new Float32Array(width * height);
function worn(x, y, rx, ry) {
  for (let j = Math.max(0, Math.floor(y - ry)); j <= Math.min(height - 1, y + ry); j++) {
    const dy = (j - y) / ry;
    for (let i = Math.max(0, Math.floor(x - rx)); i <= Math.min(width - 1, x + rx); i++) {
      const dx = (i - x) / rx, k = j * width + i;
      wear[k] = Math.max(wear[k], 1 - dx * dx - dy * dy);
    }
  }
}

function trail({ points, width: size }) {
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 2] || points[i - 1], b = points[i - 1];
    const c = points[i], d = points[i + 1] || c;
    const steps = Math.ceil(Math.hypot(c[0] - b[0], c[1] - b[1]) / 6);
    for (let j = 0; j < steps; j++) {
      const t = j / steps;
      const curve = k => mix(b[k], c[k], smooth(t)) + .5 * t * (1 - t) *
        ((1 - t) * (c[k] - a[k]) + t * (b[k] - d[k]));
      const r = size * (.68 + .068 * Math.sin(4 * (i + t)) + random() * .06);
      worn(curve(0), curve(1), r, r * .92);
    }
  }
}
paths.forEach(trail);
for (const { x, y, w, h } of places) worn(x + w / 2, y + h + 34, w * .58, 75);
for (const plaza of [[913,474,279,118],[1417,464,224,127],[499,809,185,95],
  [941,1159,235,123],[964,1492,201,113],[987,1624,157,100]]) worn(...plaza);

function field(size) {
  const stride = Math.ceil(width / size) + 2;
  const noise = Float32Array.from({ length: stride * (Math.ceil(height / size) + 2) }, () => random() - .5);
  return (x, y) => {
    const u = x / size, v = y / size, p = Math.floor(u), q = Math.floor(v);
    const k = p + q * stride, t = smooth(u - p);
    return mix(mix(noise[k], noise[k + 1], t), mix(noise[k + stride], noise[k + stride + 1], t), smooth(v - q));
  };
}
const bank = field(47), rubble = field(8), soil = field(151);
function earth(texture) {
  ctx.drawImage(texture, 0, 0, width, height);
  const plane = ctx.getImageData(0, 0, width, height);
  const pixels = plane.data;
  for (let y = 0, i = 0; y < height; y++) {
    for (let x = 0; x < width; x++, i++) {
      const k = i * 4, n = bank(x, y), g = rubble(x, y);
      const grain = random() - .5;
      const t = wear[i] + n * .32 + g * .23 + grain * .09;
      const lane = smooth(clamp((t - .17) * 1.62));
      const lip = Math.max(0, 1 - Math.abs(t - .29) * 7);
      const light = soil(x, y) * 30 + g * 6 + n * 7 + grain * 12 - lip * 13;
      const base = (pixels[k] - 208) * .36 + light;
      pixels[k] = mix(pixels[k] * .89 + 14 + light, 235 + base, lane);
      pixels[k + 1] = mix(pixels[k + 1] * .88 + 11 + light, 193 + base, lane);
      pixels[k + 2] = mix(pixels[k + 2] * .89 + 10 + light, 137 + base, lane);
    }
  }
  ctx.putImageData(plane, 0, 0);
}

// Low irregular stones sunk in the dust. Scatter them in loose groups near thresholds.
function stone(x, y, r, alpha) {
  const sides = 5 + Math.floor(random() * 4);
  const rock = new Path2D();
  for (let i = 0; i < sides; i++) {
    const a = (i + random() * .5) * 2 * Math.PI / sides, s = r * (.67 + random() * .5);
    rock.lineTo(x + Math.cos(a) * s, y + Math.sin(a) * s * .62);
  }
  rock.closePath();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = "#795137";
  ctx.translate(.9, 1.6); ctx.fill(rock); ctx.translate(-.9, -1.6);
  ctx.fillStyle = "#ffe6b3";
  ctx.translate(-.4, -.9); ctx.fill(rock); ctx.translate(.4, .9);
  const fill = ctx.createLinearGradient(x - r, y - r * .5, x + r * .6, y + r);
  fill.addColorStop(0, "#f2d09a");
  fill.addColorStop(1, ["#bf8755", "#a5764f", "#cd9b65", "#b5845f", "#c29267"][Math.floor(random() * 5)]);
  ctx.fillStyle = fill;
  ctx.fill(rock);
}
function flagstones(cx, cy, w, h, count) {
  const stones = [];
  for (let i = 0; i < count; i++) {
    const dx = random() * 2 - 1, dy = random() * 2 - 1;
    const d = dx * dx + dy * dy;
    if (d > 1) continue;
    const x = cx + dx * w, y = cy + dy * h, r = (6 + random() * 14) * (1 - .38 * d);
    if (stones.some(([u, v, s]) => Math.hypot(x - u, (y - v) * 1.52) < s + r)) continue;
    stones.push([x, y, r]);
    stone(x, y, r, (.86 - .46 * d) * (.65 + random() * .35));
  }
}

async function render() {
  earth(await loadImage(path.join(__dirname, "taif-kum.webp")));
  for (let i = 0; i < 52000; i++) {
    const x = random() * width, y = random() * height;
    const t = wear[Math.floor(x) + Math.floor(y) * width];
    if (random() < (t > .18 && t < .53 ? .32 : .035)) stone(x, y, 1 + random() ** 3 * 4, .28 + random() * .4);
  }
  for (const { x, y, w, h } of places) flagstones(x + w / 2, y + h + 7, 65, 29, 91);
  for (const group of [[780,370,104,75],[962,441,132,63],[466,825,76,42],[958,1181,142,62],
    [1005,1158,106,56],[1390,1135,88,41],[962,1716,103,65],[186,692,47,79],[1747,814,61,77]]) {
    flagstones(...group, 300);
  }
  ctx.fillStyle = "#6f4120";
  for (let i = 0; i < 95; i++) {
    let x = random() * width, y = random() * height;
    if (wear[Math.floor(x) + width * Math.floor(y)] < .45) continue;
    let a = random() * 2 * Math.PI;
    for (let step = 0; step < 13; step++) {
      a += (random() - .5) * .25;
      ctx.globalAlpha = random() * .16;
      ctx.beginPath();
      ctx.ellipse(x, y, 4, 2.2, a, 0, 2 * Math.PI); ctx.fill();
      const side = step % 2 ? 5 : -5;
      x += 12 * Math.cos(a) - side * Math.sin(a);
      y += 12 * Math.sin(a) + side * Math.cos(a);
    }
  }
  ctx.globalAlpha = 1;
  ctx.imageSmoothingQuality = "high";
  const atlas = await loadImage(path.join(__dirname, "taif-atlas.webp"));
  require("./taif-dekor.cjs")(ctx, map, atlas);
  fs.writeFileSync(path.join(__dirname, "../assets/image/bina/taif-zemin.webp"), canvas.toBuffer("image/webp", 80));
}
render().catch(error => { console.error(error); process.exitCode = 1; });
