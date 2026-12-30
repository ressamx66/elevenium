const { test } = require("node:test");
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { join } = require("node:path");
const { runInNewContext } = require("node:vm");

const root = join(__dirname, "../assets/image/hayvan");

function assertTransparentAtlas(file, expectedWidth, expectedHeight) {
  const bytes = readFileSync(file);
  assert.equal(bytes.toString("ascii", 0, 4), "RIFF");
  assert.equal(bytes.toString("ascii", 8, 12), "WEBP");
  assert.equal(bytes.toString("ascii", 12, 16), "VP8L");
  const packed = bytes.readUInt32LE(21);
  assert.equal((packed & 0x3fff) + 1, expectedWidth);
  assert.equal(((packed >>> 14) & 0x3fff) + 1, expectedHeight);
  assert.equal((packed >>> 28) & 1, 1);
}

test("Sarıasma ve yalıçapkını atlasları şeffaf, 8 yön ve 16 kare içerir", () => {
  const birds = [
    ["sari_asma", "sari-asma-flight-8yon-16k"],
    ["yali_capkini", "yalicapkini-t8-flight-8yon-16k"]
  ];
  const directions = ["kuzey", "kuzeydogu", "dogu", "guneydogu", "guney", "guneybati", "bati", "kuzeybati"];
  for (const [folder, name] of birds) {
    const base = join(root, folder);
    assertTransparentAtlas(join(base, name + ".webp"), 2048, 1024);
    const metadata = JSON.parse(readFileSync(join(base, name + ".json"), "utf8"));
    assert.deepEqual(metadata.rowOrder, directions);
    assert.deepEqual(metadata.dimensions, [2048, 1024]);
    assert.equal(metadata.frameCount, 16);
    assert.equal(metadata.frameDurationMs, 40);
    assert.equal(metadata.loop, true);
    assert.equal(metadata.sourceRows.guneybati.mirrored, true);
    assert.equal(metadata.sourceRows.bati.mirrored, true);
    assert.equal(metadata.sourceRows.kuzeybati.mirrored, true);
  }
});

test("İki küçük uçan kuş yön satırı ve kare numarasını çizime aktarır", () => {
  class Image {
    constructor() { this.naturalWidth = 2048; this.naturalHeight = 1024; }
  }
  const window = {};
  runInNewContext(readFileSync(join(__dirname, "../src/games/kervanci/yaban-cizimi.js"), "utf8"),
    { window, Image, Math }, { filename: "yaban-cizimi.js" });
  function context() {
    const calls = [];
    return { calls, save() {}, restore() {}, beginPath() {}, ellipse() {}, fill() {}, drawImage(...args) { calls.push(args); } };
  }
  for (const [type, suffix] of [
    ["oriole", "/sari_asma/sari-asma-flight-8yon-16k.webp"],
    ["kingfisher", "/yali_capkini/yalicapkini-t8-flight-8yon-16k.webp"]
  ]) {
    const bird = { type, x: 200, y: 400, bodyHeight: 150, row: 7, flightFrame: 5, hp: 1 };
    window.KervanciWildlifeArt.bind([bird], {});
    const ctx = context();
    bird.draw(ctx, 0);
    assert.ok(ctx.calls[0][0].src.endsWith(suffix));
    assert.deepEqual([ctx.calls[0][1], ctx.calls[0][2], ctx.calls[0][3], ctx.calls[0][4]], [640, 896, 128, 128]);
    assert.deepEqual([ctx.calls[0][7], ctx.calls[0][8]], [68, 68]);
  }
});

test("Sarıasma ve yalıçapkını havada hedeflenir ve yakın dövüşten korunur", () => {
  const source = readFileSync(join(__dirname, "../src/games/kervanci/kervanci.js"), "utf8");
  const start = source.indexOf("  function wildlifeAirborne(enemy) {");
  const end = source.indexOf("\n  function pursue", start);
  const context = {};
  runInNewContext(source.slice(start, end) + "\nthis.airborne = wildlifeAirborne; this.offset = wildlifeBodyOffset;", context);
  for (const type of ["oriole", "kingfisher"]) {
    const bird = { type, y: 500, bodyHeight: 150 };
    assert.equal(context.airborne(bird), true);
    assert.equal(context.offset(bird), 150);
  }
  const strikeStart = source.indexOf("  function strikeTarget(enemy, now) {");
  const strikeEnd = source.indexOf("\n  function ", strikeStart + 3);
  const strike = source.slice(strikeStart, strikeEnd);
  assert.match(strike, /enemy\.type === "oriole"/);
  assert.match(strike, /enemy\.type === "kingfisher"/);
  assert.match(strike, /\) return;/);
});

test("Havadaki kuşlar yalnızca mızrak veya ok hasarı alır", () => {
  const source = readFileSync(join(__dirname, "../src/games/kervanci/kervanci.js"), "utf8");
  const start = source.indexOf("  function hitWithWeapon(target, weapon, now, sound, amount,");
  const end = source.indexOf("\n  function hitCombatTarget", start);
  const hits = [];
  const context = {
    wildlifeAirborne: target => ["oriole", "kingfisher"].includes(target.type),
    harvest: { wearEquipment() {} },
    hitCombatTarget: (_target, weapon) => hits.push(weapon)
  };
  runInNewContext(source.slice(start, end) + "\nthis.hitWithWeapon = hitWithWeapon;", context);
  const bird = { type: "kingfisher" }, wear = { remaining: 4, weaponTier: 1 };
  context.hitWithWeapon(bird, "sword", 1, null, 5, wear);
  context.hitWithWeapon(bird, "axe", 1, null, 5, wear);
  assert.deepEqual(hits, []);
  context.hitWithWeapon(bird, "spear", 1, null, 5, wear);
  context.hitWithWeapon(bird, "arrow", 1, null, 5, wear);
  assert.deepEqual(hits, ["spear", "arrow"]);
});

test("İki yeni kuş Taif Kırsalı II ve Taif Çayırları popülasyonunda bulunur", () => {
  for (const file of ["taif-kirsali.js", "taif-cayirlari.js"]) {
    const source = readFileSync(join(__dirname, "../src/games/kervanci", file), "utf8");
    assert.match(source, /\["oriole",\[\[[0-9]+,[0-9]+\]\]\]/);
    assert.match(source, /\["kingfisher",\[\[[0-9]+,[0-9]+\]\]\]/);
  }
});
