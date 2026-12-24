const { test } = require("node:test");
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { join } = require("node:path");
const { runInNewContext } = require("node:vm");

const window = {};
runInNewContext(readFileSync(join(__dirname, "../src/games/kervanci/ekran.js"), "utf8"), { window });
const { viewport, follow, pointerPosition } = window.KervanciScreen;
const map = { width: 1920, height: 1440 };
const close = (a, b) => assert.ok(Math.abs(a - b) < 1e-8, a + " ≠ " + b);

test("Ekran oranı değişse de görüş alanı haritaya sığar ve menzil çemberi daire kalır", () => {
  for (const [w, h] of [[390, 844], [844, 390], [1366, 768], [1920, 1080], [3440, 1440]]) {
    const view = viewport(w, h, map, 1);
    assert.ok(view.width <= map.width + 1e-8 && view.height <= map.height + 1e-8);
    close(355 * w / view.width, 355 * h / view.height);
    close(view.zoom, w / view.width);
  }
});

test("Yüksek piksel yoğunluğunda görüntü ve fare aynı dünya noktasına karşılık gelir", () => {
  const rect = { left: 10, top: 20, width: 1440, height: 900 };
  const player = { x: 960, y: 720 };
  for (const dpr of [1, 1.25, 2]) {
    const camera = { x: 0, y: 0, ...viewport(rect.width, rect.height, map, dpr) };
    follow(camera, map, player);
    assert.equal(camera.pixelsX, rect.width * dpr);
    assert.equal(camera.pixelsY, rect.height * dpr);
    for (const [dx, dy] of [[0, -355], [355, 0], [-213, 284]]) {
      const point = pointerPosition(camera, rect, {
        clientX: rect.left + rect.width / 2 + dx * camera.zoom,
        clientY: rect.top + rect.height / 2 + dy * camera.zoom
      });
      close(camera.x + point.x, player.x + dx);
      close(camera.y + point.y, player.y + dy);
    }
  }
});

test("Pencere veya harita değişiminde kamera sınırdan taşmadan yeniden konumlanır", () => {
  const camera = { x: 900, y: 1000, ...viewport(1366, 768, map, 1) };
  follow(camera, map, { x: 14, y: 14 });
  close(camera.x, 0);
  close(camera.y, 0);
  const homes = { width: 1920, height: 1200 };
  Object.assign(camera, viewport(1024, 1280, homes, 1));
  follow(camera, homes, { x: 1906, y: 1186 });
  close(camera.x + camera.width, homes.width);
  close(camera.y + camera.height, homes.height);
});
