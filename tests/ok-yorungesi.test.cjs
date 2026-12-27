const { test } = require("node:test");
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { join } = require("node:path");
const { runInNewContext } = require("node:vm");

const window = {};
runInNewContext(readFileSync(join(__dirname, "../src/games/kervanci/ok-yorungesi.js"), "utf8"), { window });
const { create, point, drawPreview } = window.KervanciBowTrajectory;
const { setResourceHeight, setObstacleHeight, hitsObstacle, CLEARANCE_MARGIN } = window.KervanciBowTrajectory;
const start = { x: 20, y: 80 };
const target = { x: 220, y: 100 };
const map = { width: 300, height: 300 };
const blocked = p => Math.hypot(p.x - 120, p.groundY - 100) <= 7 && p.height <= 58;

test("Yakın ok isabeti yarım hasardan başlar ve menzilin üçte ikisinde tam hasara ulaşır", () => {
  const { damageMultiplier } = window.KervanciBowTrajectory;
  const path = create(start, target, 100, 20, 300, map, () => false);
  assert.equal(damageMultiplier(path, 0), .5);
  assert.equal(damageMultiplier(path, .5), .75);
  assert.equal(damageMultiplier(path, 1), 1);
  const shortShot = create(start, { x: 120, y: 100 }, 0, 20, 300, map, () => false);
  assert.equal(damageMultiplier(shortShot, 1), .75);
});

test("Alçak ok ağaç gövdesinde durur, yüksek ok aynı engeli aşar", () => {
  const low = create(start, target, 0, 20, 300, map, blocked);
  const high = create(start, target, 100, 20, 300, map, blocked);
  assert.equal(low.blocked, true);
  assert.ok(Math.abs(point(low, low.stop).x - 113) < .03);
  assert.equal(high.blocked, false);
  const landing = point(high, high.stop);
  assert.equal(landing.x, target.x);
  assert.equal(landing.y, target.y);
  assert.equal(landing.height, 0);
});

test("Kesilen önizleme eğrisi uçuşla aynı ara ve bitiş noktalarından geçer", () => {
  const path = create(start, target, 20, 20, 300, map, blocked);
  let curve;
  const ctx = new Proxy({
    quadraticCurveTo(...coordinates) { curve = coordinates; }
  }, { get: (object, key) => object[key] ?? (() => {}) });
  drawPreview(ctx, path);
  const [cx, cy, ex, ey] = curve;
  for (const t of [0, .25, .5, .75, 1]) {
    const u = 1 - t;
    const flight = point(path, t * path.stop);
    assert.ok(Math.abs(flight.x - (u * u * start.x + 2 * u * t * cx + t * t * ex)) < 1e-9);
    assert.ok(Math.abs(flight.y - (u * u * start.y + 2 * u * t * cy + t * t * ey)) < 1e-9);
  }
});

test("Menzil dışına nişan alındığında ok menzil sınırında yere iner", () => {
  const path = create(start, target, 20, 20, 80, map, () => false);
  assert.equal(path.distance, 80);
  assert.equal(point(path, path.stop).x, 100);
  assert.equal(point(path, path.stop).y, 100);
});

test("Kaynak yüksekliği türe göre belirlenir ve tekil yükseklik korunur", () => {
  for (const [kind, tier, height] of [
    ["copper", null, 25], ["stone", null, 40], ["food", null, 55],
    ["wood", 2, 55], ["wood", 1, 70], ["wood", 8, 95]
  ]) {
    const node = { kind };
    setResourceHeight(node, tier);
    assert.equal(node.height, height);
  }
  const tree = { kind: "wood", height: 108 };
  setResourceHeight(tree, 8);
  assert.equal(tree.height, 108);
});

test("Ok yalnızca fiziksel ayak izinde ve tampon eşiğinin altında engele takılır", () => {
  const trunk = { x: 120, y: 100, radius: 7 };
  setObstacleHeight(trunk, "palm");
  const threshold = trunk.height + CLEARANCE_MARGIN;
  assert.equal(hitsObstacle({ x: 120, groundY: 100, height: threshold }, trunk), true);
  assert.equal(hitsObstacle({ x: 120, groundY: 100, height: threshold + .01 }, trunk), false);
  assert.equal(hitsObstacle({ x: 128, groundY: 100, height: 0 }, trunk), false);
  for (const [arc, expected] of [[24, true], [110, false]]) {
    const path = create(start, target, arc, 20, 300, map, p => hitsObstacle(p, trunk));
    assert.equal(path.blocked, expected);
  }
});
