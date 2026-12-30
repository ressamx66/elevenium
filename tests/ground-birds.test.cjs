const { test } = require("node:test");
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { join } = require("node:path");
const { runInNewContext } = require("node:vm");

const asset = (...parts) => join(__dirname, "../assets/image/hayvan", ...parts);
function webpDimensions(file, width, height) {
  const bytes = readFileSync(file);
  assert.equal(bytes.toString("ascii", 0, 4), "RIFF");
  assert.equal(bytes.toString("ascii", 8, 12), "WEBP");
  assert.equal(bytes.toString("ascii", 12, 16), "VP8L");
  const packed = bytes.readUInt32LE(21);
  assert.equal((packed & 0x3fff) + 1, width);
  assert.equal(((packed >>> 14) & 0x3fff) + 1, height);
  assert.equal((packed >>> 28) & 1, 1);
}

test("Bıldırcın yürüyüş atlası şeffaf ve 8 yön × 16 kare", () => {
  webpDimensions(asset("bildircin", "bildircin-yuruyus-8yon-16k.webp"), 2048, 1440);
  const metadata = JSON.parse(readFileSync(asset("bildircin", "bildircin-yuruyus-8yon-16k.json"), "utf8"));
  assert.equal(metadata.frameCount, 16);
  assert.equal(metadata.frameDurationMs, 60);
  assert.equal(metadata.sourceRows.kuzeybati.mirrored, true);
  assert.equal(metadata.sourceRows.bati.mirrored, true);
  assert.equal(metadata.sourceRows.guneydogu.sourceDirection, "south");
});

test("Keklik yürüyüş ve uçuş atlasları şeffaf, kare sıraları tam", () => {
  webpDimensions(asset("keklik", "keklik-yuruyus-8yon-16k.webp"), 2048, 1440);
  webpDimensions(asset("keklik", "keklik-ucus-8yon-16k.webp"), 2048, 1024);
  const walk = JSON.parse(readFileSync(asset("keklik", "keklik-yuruyus-8yon-16k.json"), "utf8"));
  const flight = JSON.parse(readFileSync(asset("keklik", "keklik-ucus-8yon-16k.json"), "utf8"));
  assert.equal(walk.frameCount, 16);
  assert.equal(walk.frameDurationMs, 60);
  assert.equal(flight.frameCount, 16);
  assert.equal(flight.frameDurationMs, 40);
  assert.equal(flight.sourceRows.guneybati.sourceDirection, "southeast");
  assert.equal(flight.sourceRows.kuzeybati.sourceDirection, "northeast");
});

test("Bıldırcın yürüyüş karelerini, keklik ise yürüyüş/uçuş durumuna göre ayrı atlası çizer", () => {
  class Image {
    constructor() { this.naturalWidth = 2048; this.naturalHeight = 1440; }
  }
  const window = {};
  runInNewContext(readFileSync(join(__dirname, "../src/games/kervanci/yaban-cizimi.js"), "utf8"),
    { window, Image, Math }, { filename: "yaban-cizimi.js" });
  function context() {
    const calls = [];
    return { calls, save() {}, restore() {}, beginPath() {}, ellipse() {}, fill() {}, drawImage(...args) { calls.push(args); } };
  }
  const quail = { type: "quail", x: 100, y: 300, row: 6, phase: 1, moving: true, hp: 1, radius: 8 };
  window.KervanciWildlifeArt.bind([quail], {});
  const qc = context();
  const qb = quail.draw(qc, 0);
  assert.ok(qc.calls[0][0].src.endsWith("/assets/image/hayvan/bildircin/bildircin-yuruyus-8yon-16k.webp"));
  assert.deepEqual([qc.calls[0][1], qc.calls[0][2]], [256, 1080]);
  assert.deepEqual([qc.calls[0][7], qc.calls[0][8]], [36, 50]);
  assert.deepEqual([qb.y, qb.top, qb.size], [275, 255, 40]);

  const partridge = { type: "partridge", x: 100, y: 300, row: 2, phase: 1, moving: true,
    hp: 2, radius: 10, bodyHeight: 84, state: "roam", flightFrame: 5 };
  window.KervanciWildlifeArt.bind([partridge], {});
  const pc = context();
  const pb = partridge.draw(pc, 0);
  assert.ok(pc.calls[0][0].src.endsWith("/assets/image/hayvan/keklik/keklik-yuruyus-8yon-16k.webp"));
  assert.deepEqual([pc.calls[0][1], pc.calls[0][2]], [256, 360]);
  assert.deepEqual([pc.calls[0][7], pc.calls[0][8]], [42, 59]);
  assert.deepEqual([pb.y, pb.top, pb.size], [277, 247, 42]);
  partridge.state = "flight";
  const fc = context();
  const fb = partridge.draw(fc, 0);
  assert.ok(fc.calls[0][0].src.endsWith("/assets/image/hayvan/keklik/keklik-ucus-8yon-16k.webp"));
  assert.deepEqual([fc.calls[0][1], fc.calls[0][2]], [640, 256]);
  assert.deepEqual([fc.calls[0][7], fc.calls[0][8]], [44, 44]);
  assert.deepEqual([fb.y, fb.top, fb.size], [216, 194, 44]);
});

test("Savaş hitbox'ı kekliği yerdeyken yerde, uçarken havada hedefler", () => {
  const source = readFileSync(join(__dirname, "../src/games/kervanci/kervanci.js"), "utf8");
  const start = source.indexOf("  function wildlifeAirborne(enemy) {");
  const end = source.indexOf("\n  function pursue", start);
  const context = {};
  runInNewContext(source.slice(start, end) + "\nthis.airborne = wildlifeAirborne; this.offset = wildlifeBodyOffset; this.radiusX = wildlifeHitRadiusX; this.radiusY = wildlifeHitRadiusY;", context);
  const keklik = { type: "partridge", y: 500, bodyHeight: 84, state: "roam" };
  assert.equal(context.airborne(keklik), false);
  assert.equal(context.offset(keklik), 28);
  assert.equal(context.radiusX(keklik), 12);
  assert.equal(context.radiusY(keklik), 15);
  keklik.state = "flight";
  assert.equal(context.airborne(keklik), true);
  assert.equal(context.offset(keklik), 84);
  assert.equal(context.radiusX(keklik), 20);
  assert.equal(context.radiusY(keklik), 20);
});

test("İki Taif kırsal haritasında bıldırcın ve keklik yer alır", () => {
  for (const file of ["taif-kirsali.js", "taif-cayirlari.js"]) {
    const source = readFileSync(join(__dirname, "../src/games/kervanci", file), "utf8");
    assert.match(source, /\["quail",\[\[3010,1480\],\[3070,1525\]\]\]/);
    assert.match(source, /\["partridge",\[\[2920,1680\]\]\]/);
  }
});
