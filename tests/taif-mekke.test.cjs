const { test } = require("node:test");
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { join } = require("node:path");
const { runInNewContext } = require("node:vm");

function load(search = "?d1=1") {
  const window = {};
  const writes = [];
  const context = {
    window, URLSearchParams, location: { search },
    document: { getElementById: () => ({}) },
    localStorage: {
      getItem: () => JSON.stringify({ day: 2, minute: 450, daily: {}, stats: {}, dirhem: 75,
        world: { map: "rural", region: "kirsal2", zones: {}, quick: [], bag: [],
          nodes: [{ kind: "wood" }], position: { x: 125, y: 711 }, spears: [{ x: 123 }] } }),
      setItem: (...args) => writes.push(args)
    }
  };
  function script(name) {
    runInNewContext(readFileSync(join(__dirname, "../src/games/kervanci", name + ".js"), "utf8"), context);
  }
  for (const file of ["taif", "ibadet", "yaban-hayati", "bolge-ayarlari", "arazi", "bolge-uretimi",
    "suruler", "taif-dunyasi"]) script(file);
  const town = window.KervanciMaps.taif;
  const before = JSON.stringify(town);
  script("taif-mekke");
  script("d1-harita");
  const shared = window.KervanciTaifWorld;
  const book = window.KervanciSave = window.KervanciIbadet.create(shared.storage);
  if (shared.desert) shared.prepare(book.state.world, { wood: { max: 10 } });
  return { town, before, shared, route: shared.desert, book, writes, context, script };
}

test("D1 is opt-in and the test profile cannot write back into the shared slot", () => {
  const normal = load("");
  assert.equal(normal.route, undefined);
  assert.equal(normal.book.state.world.region, "kirsal2");
  normal.book.save();
  assert.equal(normal.writes.length, 1);
  const { book, before, town, writes } = load();
  assert.equal(JSON.stringify(town), before);
  assert.equal(book.state.dirhem, 75);
  assert.equal(book.state.mounts.list[0].type, "camel");
  const world = book.state.world;
  assert.equal(world.map, "d1");
  assert.equal(world.spears.length, 0);
  assert.ok(world.nodes.every(n => n.id.startsWith("d1-") && n.kind === "wood"));
  book.state.dirhem++;
  book.save();
  assert.equal(writes.length, 0);
});

test("Six adjacent regions classify coordinates in either direction, without gates or spawns", () => {
  const { route, town } = load();
  const { map, areaAt, regions } = route;
  assert.equal(new Set(regions.map(r => r.id)).size, 6);
  assert.equal(map.exit, undefined);
  assert.equal(map.eastExit, undefined);
  assert.equal(regions[0].left, town.width);
  assert.equal(regions.at(-1).right, map.width - town.width);
  assert.equal(areaAt(town.width - 1).id, "taif");
  assert.equal(areaAt(map.width - town.width).id, "mekke");
  for (const [i, r] of regions.entries()) {
    if (i) assert.equal(regions[i - 1].right, r.left);
    assert.equal(areaAt(r.left), r);
    assert.equal(areaAt(r.right - .01), r);
    route.locate(r.left);
    assert.equal(map.area, r);
    assert.equal(map.name, "Taif–Mekke Çölü");
  }
  route.toggleDebug();
  route.locate(regions[2].left);
  assert.match(map.name, /3\/6/);
});

test("Each D1 region has its own repeatable stone and scrub mix, with a clear central crossing", () => {
  const { route, town } = load();
  const again = load().route;
  assert.equal(new Set(route.regions.map(r => r.placements.length)).size, 6);
  for (const [i, region] of route.regions.entries()) {
    const items = region.placements;
    assert.equal(items.length, region.count);
    assert.equal(JSON.stringify(items), JSON.stringify(again.regions[i].placements));
    assert.ok(items.some(p => region.plants.includes(p.kind)));
    assert.ok(items.some(p => region.stones.includes(p.kind)));
    for (const p of items) {
      assert.ok(["sandstone", "splitStone", "basalt", "pebbles", "dryGrass", "shrub",
        "thorn", "deadShrub", "outcrop", "tallGrass", "slabs"].includes(p.kind));
      assert.ok(Object.hasOwn(route.props.frames, p.kind));
      assert.equal(route.areaAt(p.x), region);
      assert.ok(Math.abs(p.y - town.eastExit.y) > p.w / 2 + 42);
      assert.ok(p.y > p.w / 2 && p.y < route.map.height - p.w / 2);
    }
  }
  const all = route.regions.flatMap(r => r.placements).sort((a, b) => a.x - b.x);
  for (let i = 0; i < all.length; i++) {
    const a = all[i];
    for (let j = i + 1; j < all.length && all[j].x - a.x < 130; j++) {
      const b = all[j];
      assert.ok(Math.hypot(b.x - a.x, b.y - a.y) >= (a.w + b.w) / 2);
    }
  }
});

test("D1 tree clusters have independent budgets, clear approaches and indexed, spaced trunks", () => {
  const { route, town, book, shared } = load();
  const { nodes } = book.state.world;
  assert.equal(new Set(nodes.map(n => n.id)).size, nodes.length);
  assert.equal(new Set(route.regions.map(r => r.treeCount)).size, 6);
  for (const region of route.regions) {
    const trees = nodes.filter(n => route.areaAt(n.x) === region);
    assert.equal(trees.length, region.treeCount);
    for (const n of trees) {
      assert.ok(n.tier === 1 || n.tier === 2);
      assert.ok(n.x >= town.width + 360 && n.x <= route.map.width - town.width - 360);
      const dy = n.y - town.eastExit.y;
      assert.ok(dy <= -150 || dy >= 310);
      assert.ok(route.map.nodeIndex.query(n.x, n.y, n.x, n.y).includes(n));
      assert.ok(!region.placements.some(p => Math.hypot(p.x - n.x, p.y - n.y) < p.w / 2 + 30));
      assert.ok(nodes.every(b => b === n || Math.hypot(n.x - b.x, n.y - b.y) >= 129));
    }
    assert.ok(trees.some(a => trees.some(b => a !== b && Math.hypot(a.x - b.x, a.y - b.y) < 355)));
  }
  const changed = route.regions[2];
  changed.treeCount = 0;
  shared.prepare(book.state.world, { wood: { max: 10 } });
  assert.deepEqual(book.state.world.nodes, nodes.filter(n => route.areaAt(n.x) !== changed));
  assert.equal(route.map.nodeIndex.query(changed.left + 512, 0, changed.right - 512, route.map.height).length, 0);
});

test("D1 desert groups match independent species budgets and stay clear of roads, cities and trees", () => {
  const { route, book, shared, context } = load();
  const { map, regions, areaAt, wildlifeBlocked } = route;
  const { population } = map;
  const { species, profiles } = context.window.KervanciFauna;
  const trees = book.state.world.nodes;
  assert.equal(trees.length, 164);
  assert.equal(regions.reduce((n, r) => n + r.placements.length, 0), 1860);
  assert.equal(new Set(population.map(a => a.id)).size, population.length);
  assert.deepEqual(JSON.stringify(load().route.map.population), JSON.stringify(population));
  const totals = new Set();
  for (const r of regions) {
    const animals = population.filter(a => areaAt(a.x) === r);
    totals.add(animals.length);
    for (const [type, count] of Object.entries(r.animals)) {
      assert.ok(profiles.desert.flat().includes(type));
      assert.equal(animals.filter(a => a.type === type).length, count);
    }
    assert.equal(animals.length, Object.values(r.animals).reduce((n, c) => n + c, 0));
    for (const a of animals) {
      const def = species[a.type];
      const group = animals.filter(b => b.herd === a.herd);
      assert.ok(group.length <= def.herd && group.every(b => b.type === a.type));
      assert.ok(!wildlifeBlocked(a.x, a.y, def.radius));
      assert.ok(trees.every(n => Math.hypot(n.x - a.x, n.y - a.y) >= def.radius + 50));
      assert.ok(group.every(b => a === b || Math.hypot(b.x - a.x, b.y - a.y) >= 48));
      assert.ok(group.every(b => Math.hypot(b.x - a.x, b.y - a.y) < 212));
    }
  }
  assert.equal(totals.size, 6);
  regions[2].animals = { rabbit: 2 };
  shared.prepare(book.state.world, { wood: { max: 10 } });
  assert.deepEqual(book.state.world.nodes, trees);
  const outside = a => areaAt(a.x) !== regions[2];
  assert.deepEqual(map.population.filter(outside), population.filter(outside));
  assert.equal(map.population.filter(a => !outside(a) && a.type === "rabbit").length, 2);
});

test("D1 suspends distant AI, preserves loot and respawns hunted animals off camera", () => {
  const { context, route, writes } = load();
  const { map, wildlifeBlocked, regions } = route;
  const player = { x: map.spawn.x, y: map.spawn.y, radius: 14 };
  let meat = 0;
  const herd = context.window.KervanciHerds.create(map, {
    blocked: (x, y, r) => wildlifeBlocked(x, y, r) || map.nodeIndex.query(x-32, y-32, x+32, y+32)
      .some(n => Math.hypot(n.x - x, n.y - y) < r + 7),
    awake: a => Math.abs(a.x - player.x) < 1200,
    damagePlayer() {},
    collect(kind, n) { if (kind === "gameMeat") meat += n; return n; }
  });
  const rabbit = herd.animals.find(a => a.type === "rabbit" && route.areaAt(a.x) === regions[4]);
  const sleeping = herd.animals.find(a => a.type === "lark" && route.areaAt(a.x) === regions[0]);
  const snapshot = JSON.stringify(sleeping);
  const targets = herd.nearby;
  let now = 0;
  function step() { herd.update(.05, now += 50, player, 500); }
  step();
  assert.equal(targets.length, 0);
  Object.assign(player, rabbit.home);
  step();
  assert.ok(targets.includes(rabbit) && targets.length < herd.animals.length);
  assert.ok(herd.hit(rabbit, 1, "arrow", now));
  assert.equal(rabbit.state, "down");
  for (let i = 0; i < 35; i++) step();
  assert.equal(meat, 1);
  assert.equal(rabbit.drops, null);
  Object.assign(player, map.spawn);
  for (let i = 0; i < 650; i++) step();
  assert.equal(rabbit.hp, rabbit.maxHp);
  assert.equal(rabbit.state, "idle");
  assert.equal(targets.length, 0);
  assert.equal(JSON.stringify(sleeping), snapshot);
  assert.equal(writes.length, 0);
  for (const region of regions) {
    for (let i = 0; i < 400; i++) {
      player.x = region.left + i * 20;
      step();
      for (const a of targets) assert.ok(!wildlifeBlocked(a.x, a.y, a.radius));
    }
  }
});

test("D1 prepares each bird sheet once and scales source rectangles without shrinking the bird", async () => {
  const { context, script, route } = load();
  let decodes = 0;
  context.Image = class {
    constructor() { this.naturalWidth = 2048; this.naturalHeight = 1440; }
    async decode() { decodes++; }
  };
  context.window.createImageBitmap = async (image, options) => ({ src: image.src, ...options });
  script("yaban-cizimi");
  const art = context.window.KervanciWildlifeArt;
  await art.prepareBirds(route.map.population);
  await art.prepareBirds(route.map.population);
  assert.equal(decodes, 4);
  const quail = { type: "quail", x: 100, y: 300, row: 6, phase: 1, moving: true, hp: 1, radius: 8 };
  art.bind([quail], {});
  let call;
  quail.draw({ save() {}, restore() {}, beginPath() {}, ellipse() {}, fill() {},
    drawImage(...args) { call = args; } }, 0);
  assert.equal(call[0].resizeWidth, 1024);
  assert.deepEqual(call.slice(1), [128, 540, 64, 90, 82, 254, 36, 50]);
});

test("D1 palm and acacia use the existing axe, fall, wood pickup and safe regrowth rules", () => {
  const { context, script, route, writes } = load();
  const element = () => ({ dataset: {}, style: {}, append() {}, before() {}, after() {},
    addEventListener() {}, setAttribute() {} });
  Object.assign(context, { Event, CustomEvent, performance, Image: class {},
    document: { getElementById: element, createElement: element } });
  context.window.dispatchEvent = () => {};
  context.window.KervanciSave.state.world.quick = [{ kind: "axe", count: 1 }, ...Array(7).fill(null)];
  script("agac-devrilme");
  script("kaynak");
  const h = context.window.KervanciKaynak;
  let now = Date.now();
  for (const tier of [1, 2]) {
    const node = h.world.nodes.find(n => n.tier === tier && n.x > route.regions[4].left);
    const profile = h.treeCutProfile(node, "axe");
    const kind = "wood" + tier;
    const before = h.count(kind);
    assert.equal(node.tree.state, "STANDING");
    for (let i = 0; i < h.treeSettings.hits; i++) {
      now += 1000;
      assert.ok(h.collect(node, now, "axe"));
    }
    assert.equal(node.tree.state, "FALLING");
    assert.equal(node.hp, 0);
    assert.equal(h.count(kind), before + profile.cutWood);
    now += node.tree.fallDurationMs;
    h.updateTrees(now - 1);
    assert.equal(node.tree.state, "FALLING");
    h.updateTrees(now);
    assert.equal(node.tree.state, "STUMP");
    assert.ok(h.treeDrops.length > 0);
    for (const drop of h.treeDrops.slice()) h.updateTrees(now + 400, undefined, undefined, drop);
    assert.equal(h.treeDrops.length, 0);
    assert.equal(h.count(kind), before + profile.cutWood + profile.fallWood);
    now = node.respawnAt;
    h.updateTrees(now, () => false);
    assert.equal(node.tree.state, "STUMP");
    h.updateTrees(now);
    assert.equal(node.tree.state, "STANDING");
    assert.equal(node.hp, h.treeSettings.hits);
    assert.equal(node.tree.hits, 0);
  }
  assert.equal(writes.length, 0);
});

test("Journey distances and progress follow position in both directions and finish at the city boundary", () => {
  const { route: { journey, regions, map } } = load();
  const start = regions[0].left, finish = regions.at(-1).right;
  const length = finish - start;
  const read = x => {
    const { label, fromTaif, toMecca, tenths } = journey(x);
    assert.equal(fromTaif + toMecca, length);
    return [label, fromTaif, toMecca, tenths];
  };
  assert.deepEqual(read(960), ["Taif", 0, length, 0]);
  for (const [i, r] of regions.entries()) {
    assert.equal(read(r.left)[0], "Çöl " + (i + 1) + "/6");
    assert.equal(read(r.right - .01)[0], read(r.left)[0]);
  }
  assert.deepEqual(read(finish), ["Mekke", length, 0, 1000]);
  assert.deepEqual(read(map.width - 1), read(finish));
  assert.deepEqual(read(finish - .01), ["Çöl 6/6", length - 1, 1, 999]);
  assert.deepEqual(read(start + length / 2), ["Çöl 4/6", length / 2, length / 2, 500]);
  assert.deepEqual(read(start + length / 4), ["Çöl 2/6", length / 4, length * .75, 250]);
  assert.deepEqual(read(start), ["Çöl 1/6", 0, length, 0]);
});

test("Minimap reuses each chart, follows facing and suspends drawing while closed", () => {
  const { route, context } = load();
  let builds = 0, draws = 0, angle;
  const ink = {
    save() {}, restore() {}, scale() {}, translate() {}, rotate(value) { angle = value; },
    fillRect() {}, fillText() {}, setLineDash() {}, beginPath() {}, moveTo() {}, lineTo() {},
    stroke() {}, closePath() {}, fill() {}, strokeRect() {}, drawImage() { draws++; }
  };
  const controls = { strong: {}, b: {}, i: { style: {} }, canvas: { getContext: () => ink },
    ".d1-zoom": { setAttribute() {} }, ".d1-toggle": { setAttribute() {} } };
  const hud = {
    classList: { toggle() {}, remove() {} }, setAttribute() {}, getBoundingClientRect: () => ({}),
    querySelector: key => controls[key], querySelectorAll: () => [{}, {}]
  };
  context.document.createElement = tag => {
    if (tag === "aside") return hud;
    builds++;
    return controls.canvas;
  };
  context.document.querySelector = () => ({ append() {} });
  context.window.addEventListener = () => {};
  context.performance = { now: () => 0 };
  const player = { x: 20480, y: 800, facing: 0 };
  const camera = { x: 20000, y: 400, width: 960, height: 800, zoom: 1 };
  const update = route.mountMap(player, camera);
  update(0);
  update(50);
  assert.equal(draws, 1);
  assert.equal(controls.strong.textContent, "Çöl 3/6");
  player.facing = 4;
  update(100);
  assert.equal(angle, Math.PI);
  assert.equal(draws, 2);
  controls[".d1-zoom"].onclick();
  camera.x += 2;
  update(150);
  controls[".d1-zoom"].onclick();
  assert.equal(builds, 2);
  assert.equal(draws, 5);
  controls[".d1-toggle"].onclick();
  player.x = route.regions.at(-1).right;
  update(200);
  assert.equal(draws, 5);
  controls[".d1-toggle"].onclick();
  assert.equal(controls.b.textContent, "%100");
  assert.equal(controls.strong.textContent, "Mekke");
  assert.equal(builds, 2);
});

test("The street stays clear and both bazaars have matching services and mirrored footprints", () => {
  const { route: { map }, town, book } = load();
  const { x, y } = book.state.world.position;
  for (const b of [...map.walls, ...map.places]) {
    if (b.x + b.w < x || b.x > map.width - x) continue;
    assert.ok(y + 14 <= b.y || y - 14 >= b.y + b.h);
  }
  assert.equal(map.places.length, town.places.length * 2);
  for (const p of town.places) {
    const other = map.places.find(q => q.id === p.id && q.x > map.width / 2);
    assert.equal(other.x + other.w, map.width - p.x);
    assert.equal(other.y, p.y);
    assert.doesNotMatch(other.description, /Taif/);
  }
});

test("Ground cache is bounded, reuses nearby tiles and never allocates a world-sized canvas", () => {
  const { route, context } = load();
  let allocations = 0, paints = 0, draws = 0, stamps = 0;
  const requests = [];
  const gradient = () => ({ addColorStop() {} });
  const mock = {
    createLinearGradient: gradient, createRadialGradient: gradient,
    save() {}, restore() {}, translate() {}, scale() {}, rotate() {},
    drawImage(source) { if (source.width === 160) stamps++; },
    fillRect() { paints++; }
  };
  context.document.createElement = () => {
    allocations++;
    const canvas = { getContext: () => ({ ...mock, canvas }) };
    return canvas;
  };
  context.Image = class { set src(url) { requests.push(url); this.onload(); } };
  route.load("");
  const prepared = allocations;
  const camera = { width: 1280, height: 800, x: 2500, y: 200 };
  const screen = { ...mock, drawImage(tile) { assert.ok(tile.width <= 520); draws++; } };
  const draw = () => route.map.drawGround(screen, camera, 1, 1);
  for (let i = 0; i < 30; i++) draw();
  assert.ok(stamps > 0);
  const initialStamps = stamps;
  const initial = paints;
  draws = 0;
  draw();
  assert.equal(paints, initial);
  assert.equal(stamps, initialStamps);
  assert.equal(draws, 8);
  for (; camera.x < 49000; camera.x += 32) draw();
  assert.equal(requests.length, 2);
  assert.equal(requests.filter(url => url === route.props.src).length, 1);
  assert.ok(allocations - prepared <= 26, String(allocations));
});
