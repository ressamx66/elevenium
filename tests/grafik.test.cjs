const { test } = require("node:test");
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { join } = require("node:path");
const { runInNewContext } = require("node:vm");

function load(level) {
  const controls = {}, window = { dispatchEvent() {} };
  const data = new Map([["kervanci.grafik.v1", level]]);
  let init, now = 0;
  runInNewContext(readFileSync(join(__dirname, "../src/games/kervanci/grafik.js"), "utf8"), {
    window, Event, Option: class {},
    document: { addEventListener(_, fn) { init = fn; }, getElementById(id) { return controls[id] ||= { add() {}, dataset: {} }; } },
    localStorage: { getItem: k => data.get(k), setItem: (k, v) => data.set(k, v) }
  });
  init();
  const graphics = window.KervanciGrafik;
  function play(seconds, fps, active = true) {
    for (let i = 0; i < seconds * fps; i++) graphics.sample(now += 1000 / fps, active);
  }
  return { graphics, controls, data, play };
}

test("Yavaş karelerde kalite kademeli azalır, hız toparlanınca seçim sınırına döner", () => {
  const { graphics, play, data } = load("medium");
  play(5, 20, false);
  play(1, 20);
  assert.equal(graphics.current.name, "Orta");
  play(2, 20);
  assert.equal(graphics.current.name, "Düşük");
  assert.equal(data.get("kervanci.grafik.v1"), "medium");
  play(28, 100);
  assert.equal(graphics.current.name, "Orta");
});

test("Yok etkin kaldığında FPS göstergesi ve yüksek DPI sınırı bağımsız çalışır", () => {
  const { graphics, play, controls, data } = load("off");
  assert.equal(graphics.density(1920, 1080, 1), 1);
  assert.ok(graphics.density(1920, 1080, 2) < 2);
  play(4, 20);
  assert.equal(graphics.density(1920, 1080, 2), 1);
  assert.equal(controls["fps-meter"].textContent, "20 FPS · 50,0 ms");
  controls["graphics-auto"].checked = false;
  controls["graphics-auto"].onchange();
  controls["fps-toggle"].checked = false;
  controls["fps-toggle"].onchange();
  assert.equal(controls["fps-meter"].hidden, true);
  assert.equal(data.get("kervanci.grafik.v1.auto"), "false");
  assert.equal(graphics.density(1920, 1080, 2), 2);
  play(15, 100);
  assert.equal(graphics.current.off, true);
});
