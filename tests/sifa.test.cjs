const { test } = require("node:test");
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { runInNewContext } = require("node:vm");
const { join } = require("node:path");
const window = {};
for (const name of ["ibadet", "sifa"]) {
  runInNewContext(readFileSync(join(__dirname, "../src/games/kervanci", name + ".js"), "utf8"), { window });
}
function setup() {
  let saved = "";
  const book = window.KervanciIbadet.create({ getItem: () => saved || null, setItem: (key, value) => { saved = value; } });
  const world = book.state.world = {};
  let notices = 0;
  const make = () => window.KervanciHealing.create({
    world, state: book.state, heal: book.heal, save: book.save, notify: () => notices++
  });
  return { book, world, make, get saved() { return JSON.parse(saved); }, get notices() { return notices; } };
}
test("Stat göstergesi kayan nokta artıklarını göstermez", () => {
  const { formatStat, roundStat } = window.KervanciIbadet;
  assert.equal(formatStat(49.10000000000001), "49,1");
  assert.equal(formatStat(50), "50");
  assert.equal(formatStat(48.125), "48,13");
  assert.equal(roundStat(49.1 - 0.1), 49);
});
test("Tam can, dinamik maksimum ve sınır", () => {
  const t = setup(), skill = t.make(), health = t.book.state.stats.health;
  assert.equal(skill.cast(0), "full");
  assert.equal(skill.remaining, 0);
  health.max = 101;
  health.current = 99;
  assert.equal(skill.cast(0), "ok");
  assert.equal(health.current, 101);
  assert.equal(skill.remaining, 30000);
  assert.equal(t.notices, 1);
  assert.equal(t.saved.world.healingMs, 30000);
  assert.equal(skill.cast(1), "cooldown");
  health.current = 30;
  skill.update(30000, false);
  assert.equal(skill.cast(30000), "ok");
  assert.equal(health.current, 40.1);
});
test("Duraklatma ve yükleme bekleme süresini korur", () => {
  const t = setup(), skill = t.make();
  t.book.state.stats.health.current = 20;
  skill.cast(0);
  skill.update(10000, false);
  skill.update(50000, true);
  assert.equal(skill.remaining, 20000);
  t.book.save();
  const restored = t.make();
  restored.update(90000, false);
  restored.update(109999, false);
  assert.equal(restored.cast(109999), "cooldown");
  restored.update(110000, false);
  assert.equal(restored.cast(110000), "ok");
});

test("Şifa animasyonu başarılı kullanımda 48 kareyi bir kez oynatır", () => {
  const t = setup();
  window.Image = class { naturalWidth = 1920; };
  const skill = t.make();
  delete window.Image;
  const frames = new Set();
  const ctx = {
    save() {}, restore() {}, translate() {}, strokeText() {}, fillText() {},
    drawImage(sheet, x, y) {
      assert.match(sheet.src, /healing-48\.webp$/);
      frames.add(y / 135 * 8 + x / 240);
    }
  };
  const player = { x: 100, y: 200 };
  assert.equal(skill.cast(0), "full");
  skill.draw(ctx, player);
  assert.equal(frames.size, 0);
  t.book.state.stats.health.current = 20;
  assert.equal(skill.cast(0), "ok");
  for (let ms = 0; ms < 3000; ms += 10) {
    skill.update(ms, false);
    if (ms === 1000) assert.equal(skill.cast(ms), "cooldown");
    skill.draw(ctx, player);
  }
  assert.deepEqual([...frames], Array.from({ length: 48 }, (_, i) => i));
  frames.clear();
  skill.update(3000, false);
  skill.draw(ctx, player);
  assert.equal(frames.size, 0);
});
