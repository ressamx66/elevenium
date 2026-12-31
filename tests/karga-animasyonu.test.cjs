const { test } = require("node:test");
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { join } = require("node:path");
const { runInNewContext } = require("node:vm");

function pngInfo(name) {
  const bytes = readFileSync(join(__dirname, "../assets/image/hayvan/karga", name));
  assert.equal(bytes.toString("hex", 0, 8), "89504e470d0a1a0a");
  return { width: bytes.readUInt32BE(16), height: bytes.readUInt32BE(20), colorType: bytes[25] };
}

test("Karga atlasları doğru kare sayısına sahip ve alfa saydamlığını korur", () => {
  for (const name of ["karga-kuzey.png", "karga-guney.png", "karga-kuzeydogu.png", "karga-guneydogu.png"])
    assert.deepEqual(pngInfo(name), { width: 1024, height: 128, colorType: 6 });
  assert.deepEqual(pngInfo("karga-dogu.png"), { width: 1280, height: 128, colorType: 6 });
});

test("Sekiz yön doğrulanmış kaynak satırlarını seçer ve eksik yönleri yatay aynalar", () => {
  class Image {
    constructor() { this.naturalWidth = 1280; this.naturalHeight = 128; }
  }
  const window = {};
  runInNewContext(readFileSync(join(__dirname, "../src/games/kervanci/yaban-cizimi.js"), "utf8"),
    { window, Image, Math }, { filename: "yaban-cizimi.js" });
  const animal = { type: "crow", x: 100, y: 300, bodyHeight: 224, radius: 10, hp: 1,
    row: 0, phase: 1.25, deadAt: null };
  window.KervanciWildlifeArt.bind([animal], {});
  const sources = [];
  const transforms = [];
  const ctx = {
    save() {}, restore() {}, beginPath() {}, ellipse() {}, fill() {},
    translate(...args) { transforms.push(["translate", ...args]); },
    scale(...args) { transforms.push(["scale", ...args]); },
    drawImage(...args) { sources.push(args); }
  };
  const expected = [
    ["karga-kuzey.png", false, 8], ["karga-kuzeydogu.png", false, 8],
    ["karga-dogu.png", false, 10], ["karga-guneydogu.png", false, 8],
    ["karga-guney.png", false, 8], ["karga-guneydogu.png", true, 8],
    ["karga-dogu.png", true, 10], ["karga-kuzeydogu.png", true, 8]
  ];
  for (let row = 0; row < 8; row++) {
    animal.row = row;
    sources.length = 0;
    transforms.length = 0;
    const body = animal.draw(ctx, 1000);
    const [image, sx, sy, sw, sh, dx, dy, dw, dh] = sources[0];
    const [name, mirrored, frames] = expected[row];
    assert.ok(image.src.endsWith("/" + name), `direction row ${row}`);
    assert.deepEqual([sx, sy, sw, sh], [256, 0, 128, 128]);
    assert.deepEqual([dx, dy, dw, dh], [36, 12, 128, 128]);
    assert.equal(body.y, 76);
    assert.equal(body.top, 36);
    assert.equal(body.size, 80);
    assert.equal(transforms.some(entry => entry[0] === "scale"), mirrored);
    assert.equal(frames, row === 2 || row === 6 ? 10 : 8);
  }
});

test("Ölen karga inişten sonra türüne ait yerde yatma görseline geçer", () => {
  class Image {
    constructor() { this.naturalWidth = 1280; this.naturalHeight = 128; }
    set src(value) { this._src = value; if (value.endsWith("dead-1.png") || value.endsWith("dead-2.png")) { this.naturalWidth = 1536; this.naturalHeight = 1024; } }
    get src() { return this._src; }
  }
  const window = {};
  runInNewContext(readFileSync(join(__dirname, "../src/games/kervanci/yaban-cizimi.js"), "utf8"),
    { window, Image, Math }, { filename: "yaban-cizimi.js" });
  const animal = { type: "crow", x: 80, y: 260, bodyHeight: 224, radius: 10, hp: 0,
    row: 2, phase: 6, deadAt: 100 };
  window.KervanciWildlifeArt.bind([animal], {});
  const calls = [];
  const ctx = { save() {}, restore() {}, translate() {}, scale() {}, beginPath() {}, ellipse() {}, fill() {},
    drawImage(...args) { calls.push(args); } };
  const landing = animal.draw(ctx, 600);
  assert.ok(landing.y < animal.y && landing.y > animal.y - 50);
  assert.equal(landing.grounded, true);
  assert.ok(calls[0][0].src.endsWith("/karga/dead-1.png"));
  assert.equal(calls[0].length, 5);
});
