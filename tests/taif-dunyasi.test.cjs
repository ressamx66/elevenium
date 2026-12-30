const { test } = require("node:test");
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { join } = require("node:path");
const { runInNewContext } = require("node:vm");

function load(slots, search = "") {
  const window = { dispatchEvent() {} };
  const element = () => ({ dataset: {}, style: {}, append() {}, before() {}, after() {}, addEventListener() {}, setAttribute() {} });
  const context = { window, location: { protocol: "https:", hostname: "elevenium.com", search },
    document: { getElementById: element, createElement: element }, Event, CustomEvent,
    URLSearchParams, performance, Image: class {}, localStorage: {
      getItem: k => slots.get(k) ?? null, setItem: (k, v) => slots.set(k, v)
    } };
  function script(name) {
    runInNewContext(readFileSync(join(__dirname, "../src/games/kervanci", name + ".js"), "utf8"),
      context, { filename: name });
  }
  for (const name of ["taif", "ibadet", "yaban-hayati", "bolge-ayarlari", "arazi", "bolge-uretimi",
    "suruler", "hicaz", "kirsal-cevre", "taif-cayirlari", "taif-kirsali", "taif-dunyasi", "harita-testi"]) script(name);
  const shared = window.KervanciTaifWorld;
  if (!shared) return window;
  assert.equal(window.KervanciMapTest, undefined);
  const book = window.KervanciSave = window.KervanciIbadet.create(shared.storage);
  script("kaynak");
  const { world, kinds, bindTrees } = window.KervanciKaynak;
  world.spears ||= [];
  world.dirhemDrops ||= [];
  function cross(side) {
    const map = window.KervanciMaps[world.map];
    const gate = side === "east" && world.map === "taif" ? map.eastExit : map.exit;
    assert.equal(gate.x > map.width / 2, side === "east");
    shared.move(world, gate.region, kinds, world.spears);
    world.position = { ...gate.spawn, facing: gate.facing };
    bindTrees();
    const next = window.KervanciMaps[world.map];
    assert.equal(gate.spawn.x > next.width / 2, side === "west");
    assert.ok(!next.landscape?.obstacleAt(gate.spawn.x, gate.spawn.y, 14));
    assert.ok(!world.nodes.some(n => Math.hypot(n.x - gate.spawn.x, n.y - gate.spawn.y) < 32));
    book.save();
    return next.name;
  }
  return { book, shared, cross, world, window };
}

test("Taif kapıları karşılıklı çalışır, eşya ve XP ortaktır, ağaçlar ve ganimet bölgeye aittir", () => {
  const slots = new Map();
  const first = load(slots);
  assert.equal(first.cross("west"), "Taif Kırsalı");
  first.world.nodes[0].tree.hits = 3;
  first.world.spears.push({ x: 750, y: 640 });
  first.world.treeDrops.push({ kind: "wood", count: 4 });
  first.world.quick[3] = { kind: "wood", count: 6 };
  first.world.combatProgress.xp.bow = 135;
  assert.equal(first.cross("east"), "Taif Şehri");
  assert.equal(first.world.nodes.length, 0);
  assert.equal(first.cross("east"), "Taif Çayırları");
  assert.equal(first.world.nodes[0].tree.hits, 0);
  assert.equal(first.world.spears.length + first.world.treeDrops.length, 0);
  first.world.nodes[0].tree.hits = 1;
  first.book.state.dirhem = 361;
  first.book.save();
  const second = load(slots);
  assert.equal(second.world.region, "kirsal3");
  assert.equal(second.world.nodes[0].tree.hits, 1);
  assert.equal(second.cross("west"), "Taif Şehri");
  assert.equal(second.cross("west"), "Taif Kırsalı");
  assert.equal(second.world.nodes[0].tree.hits, 3);
  assert.equal(second.world.treeDrops[0].count, 4);
  assert.equal(second.world.spears[0].x, 750);
  assert.equal(second.world.quick[3].count, 6);
  assert.equal(second.world.combatProgress.xp.bow, 135);
  assert.equal(second.book.state.dirhem, 361);
});

test("Eski kayıtlar yerinde kalır, Sefer karakteri yalnızca ilk girişte alınır", () => {
  const { book } = load(new Map());
  const hero = book.state;
  hero.world.map = "homes";
  hero.stats.strength.current = hero.stats.strength.max = 521;
  hero.world.quick[1] = { kind: "axe3", count: 1 };
  const slots = new Map([
    ["kervanci.sefer.v1", JSON.stringify({ hero })],
    ["kervanci.taif.v1", JSON.stringify({ ...hero, dirhem: 119 })],
    ["kervanci.taif.kirsal2.v1", "demo2"], ["kervanci.taif.kirsal3.v1", "demo3"]
  ]);
  const old = new Map(slots);
  const first = load(slots);
  assert.equal(first.world.map, "taif");
  assert.equal(first.book.state.stats.strength.current, 521);
  assert.equal(first.world.quick[1].kind, "axe3");
  first.book.state.dirhem = 555;
  first.book.save();
  assert.equal(load(slots).book.state.dirhem, 555);
  for (const [key, value] of old) assert.equal(slots.get(key), value);
  assert.equal(load(new Map([["kervanci.taif.v1", old.get("kervanci.taif.v1")]])).book.state.dirhem, 119);
  assert.ok(load(slots, "?sefer=1").KervanciMapTest.expedition);
  for (const query of ["?eski=1", "?kirsal2=1", "?kirsal3=1"]) {
    assert.equal(load(slots, query).KervanciTaifWorld, undefined);
  }
});

test("İkinci sekme ve bozuk kayıt ortak ilerlemeyi ezmez", () => {
  const slots = new Map();
  const a = load(slots);
  a.book.save();
  const b = load(slots);
  a.book.state.dirhem = 451;
  a.book.save();
  b.book.save();
  assert.ok(b.shared.error);
  assert.equal(load(slots).book.state.dirhem, 451);
  const key = "kervanci.hicaz.taif.v1";
  slots.set(key, "{");
  const broken = load(slots);
  broken.book.save();
  assert.ok(broken.shared.error);
  assert.equal(slots.get(key), "{");
});
