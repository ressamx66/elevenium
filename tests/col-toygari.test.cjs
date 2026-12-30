const { test } = require("node:test");
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { join } = require("node:path");
const { runInNewContext } = require("node:vm");

const root = join(__dirname, "../assets/image/hayvan/col_toygari");

test("Çöl toygarı atlası 8 yön × 10 kare, 60 ms döngü ve saydam zemin içerir", () => {
  const bytes = readFileSync(join(root, "col-toygari-8y-10k-atlas.webp"));
  assert.equal(bytes.toString("ascii", 0, 4), "RIFF");
  assert.equal(bytes.toString("ascii", 8, 12), "WEBP");
  assert.equal(bytes.toString("ascii", 12, 16), "VP8L");
  const packed = bytes.readUInt32LE(21);
  assert.equal((packed & 0x3fff) + 1, 2000);
  assert.equal(((packed >>> 14) & 0x3fff) + 1, 1600);
  assert.equal((packed >>> 28) & 1, 1);

  const metadata = JSON.parse(readFileSync(join(root, "animasyon.json"), "utf8"));
  assert.equal(metadata.frameCount, 10);
  assert.equal(metadata.frameDurationMs, 60);
  assert.deepEqual(metadata.rowOrder,
    ["kuzey", "kuzeydogu", "dogu", "guneydogu", "guney", "guneybati", "bati", "kuzeybati"]);
  assert.equal(metadata.sourceRows.guneydogu.mirrored, true);
  assert.equal(metadata.sourceRows.bati.mirrored, true);
  assert.equal(metadata.sourceRows.kuzeybati.mirrored, true);
});

test("Oyun çizimi toygarın yön ve kare satırını atlasla eşler", () => {
  class Image {
    constructor() { this.naturalWidth = 2000; this.naturalHeight = 1600; }
  }
  const window = {};
  runInNewContext(readFileSync(join(__dirname, "../src/games/kervanci/yaban-cizimi.js"), "utf8"),
    { window, Image, Math }, { filename: "yaban-cizimi.js" });
  const lark = { type: "lark", x: 310, y: 500, bodyHeight: 176, radius: 8,
    hp: 1, row: 3, phase: 0, flightFrame: 6 };
  window.KervanciWildlifeArt.bind([lark], {});
  const sources = [];
  let shadows = 0;
  const ctx = { save() {}, restore() {}, beginPath() {}, ellipse() {}, fill() { shadows++; },
    drawImage(...args) { sources.push(args); } };
  const body = lark.draw(ctx, 1000);
  assert.ok(sources[0][0].src.endsWith("/assets/image/hayvan/col_toygari/col-toygari-8y-10k-atlas.webp"));
  assert.deepEqual([sources[0][1], sources[0][2], sources[0][3], sources[0][4]], [1200, 600, 200, 200]);
  assert.deepEqual([sources[0][5], sources[0][6], sources[0][7], sources[0][8]], [268, 282, 84, 84]);
  assert.deepEqual([body.y, body.top, body.size], [324, 282, 84]);
  assert.equal(shadows, 1);
});

test("İki Taif kırsal haritasında çöl toygarı sürüleri bulunur", () => {
  for (const file of ["taif-kirsali.js", "taif-cayirlari.js"]) {
    const source = readFileSync(join(__dirname, "../src/games/kervanci", file), "utf8");
    assert.match(source, /\["lark",\[\[3160,1480\],\[3230,1520\]\]\]/);
  }
});
