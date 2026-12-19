const { test } = require("node:test");
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { join } = require("node:path");
const { runInNewContext } = require("node:vm");

const window = {};
for (const name of ["ok-yagmuru", "ozel-saldiri"]) {
  runInNewContext(readFileSync(join(__dirname, "../src/games/kervanci", name + ".js"), "utf8"), { window });
}
function setup(world = {}, wall = Infinity) {
  const player = { x: 0, y: 0, facing: 0 };
  const enemies = [];
  const hits = [], sounds = [];
  const counter = {};
  const hud = {
    dataset: {}, style: { setProperty() {} }, setAttribute() {},
    querySelector: tag => tag === "span" ? counter : {}
  };
  const special = window.KervanciSpecial.create({
    player, enemies, world, hud,
    visible: target => !target.hidden,
    blocked: (x, y, piercing) => x >= wall || (!piercing && enemies.some(e => Math.hypot(x - e.x, y - e.y) < 29)),
    sound: kind => sounds.push(kind),
    hit: (kind, target, damage) => hits.push([target, damage])
  });
  return { player, enemies, hits, sounds, special, hud, counter, world };
}

test("Kasırga sekiz yönü tarar ve menzildeki her düşmana bir kez vurur", () => {
  const { enemies, hits, special, sounds, player } = setup();
  player.facing = 7;
  enemies.push({ x: 80, y: 0 }, { x: -60, y: -10 }, { x: 81, y: 0 }, { x: 10, y: 5, hidden: true });
  assert.equal(special.start("sword", 0, 2), true);
  special.update(144, false);
  assert.equal(hits.length, 0);
  const directions = new Set();
  for (let ms = 145; ms < 640; ms += 8) {
    special.update(ms, false);
    directions.add(special.active.facing);
  }
  special.update(640, false);
  assert.equal(special.active, null);
  assert.equal(directions.size, 8);
  assert.deepEqual(sounds, ["sword"]);
  assert.deepEqual(hits, [[enemies[0], 2], [enemies[1], 2]]);
});

test("Hücum kare atlasa da duvarda durur, arkadaki ve yandaki hedefleri etkilemez", () => {
  const { enemies, hits, special, player } = setup({}, 105);
  enemies.push(...[35, 72, 150].map(x => ({ x, y: 0, radius: 15 })), { x: 40, y: 30, radius: 15 });
  special.start("spear", 0, 2.5);
  special.update(600, false);
  assert.deepEqual(hits, [[enemies[0], 2.5], [enemies[1], 2.5]]);
  assert.equal(player.x, 104);
  assert.equal(special.active, null);
});

test("Bitiş alanı kapalıysa hücum düşmanların içine girip geri sıçramaz", () => {
  const { enemies, special, player } = setup({}, 105);
  enemies.push(...[35, 72, 120].map(x => ({ x, y: 0, radius: 15 })));
  special.start("spear", 0, 2.5);
  for (let ms = 0; ms <= 500; ms += 10) {
    const before = player.x;
    special.update(ms, false);
    assert.ok(player.x >= before && player.x <= 6);
  }
  assert.equal(player.x, 6);
});

test("Silah değişimi, ortak süre, kayıt ve duraklatma", () => {
  const { special, hud, counter, world } = setup();
  assert.equal(special.start("axe", 0, 0), false);
  special.start("sword", 0, 2);
  special.update(999, false);
  assert.equal(special.start("spear", 999, 2), false);
  assert.equal(special.start("spear", 1000, 2), true);
  special.update(2000, false);
  special.update(4000, true);
  special.updateHud("spear", true, false);
  assert.equal(counter.textContent, 11);
  special.updateHud("sword", true, false);
  assert.equal(counter.textContent, 13);
  assert.equal(hud.dataset.weapon, "sword");
  assert.equal(hud.dataset.state, "wait");
  const reload = setup(JSON.parse(JSON.stringify(world))).special;
  reload.update(0, false);
  reload.update(10999, false);
  assert.equal(reload.remaining("spear"), 1);
  reload.update(11000, false);
  assert.equal(reload.remaining("spear"), 0);
  reload.update(12999, false);
  assert.equal(reload.remaining("sword"), 1);
  reload.update(13000, false);
  assert.equal(reload.remaining("sword"), 0);
  special.update(17000, false);
  special.updateHud("sword", true, false);
  assert.equal(hud.dataset.state, "ready");
  special.start("bow", 17000);
  world.arrowRainMs = 30000;
  special.updateHud("bow", true, false);
  assert.equal(counter.textContent, 30);
  assert.equal(special.remaining("sword"), 1000);
});
