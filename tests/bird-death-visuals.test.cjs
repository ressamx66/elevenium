const { test } = require("node:test");
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { join } = require("node:path");
const { runInNewContext } = require("node:vm");

const root = join(__dirname, "../assets/image/hayvan");
const species = ["bildircin", "col_toygari", "kizil_sahin", "keklik", "leylek", "sari_asma", "karga", "yali_capkini"];

test("Sekiz kuş türünde ikişer şeffaf yerde-yatma görseli vardır", () => {
  for (const folder of species) for (const variant of [1, 2]) {
    const bytes = readFileSync(join(root, folder, `dead-${variant}.png`));
    assert.equal(bytes.toString("hex", 0, 8), "89504e470d0a1a0a", `${folder} dead-${variant} PNG`);
    assert.equal(bytes[25], 6, `${folder} dead-${variant} RGBA alpha`);
    assert.ok(bytes.readUInt32BE(16) > 0 && bytes.readUInt32BE(20) > 0);
  }
});

test("Kuşlar iniş/ölüm geçişi sonrası yere yatma görselini seçip sabit çizer", () => {
  class Image {
    constructor() { this.naturalWidth = 0; this.naturalHeight = 0; this._src = ""; }
    set src(value) {
      this._src = value;
      if (value.endsWith(".png")) { this.naturalWidth = 1254; this.naturalHeight = 1254; }
      else { this.naturalWidth = 2048; this.naturalHeight = 1024; }
    }
    get src() { return this._src; }
  }
  const window = {};
  runInNewContext(readFileSync(join(__dirname, "../src/games/kervanci/yaban-cizimi.js"), "utf8"),
    { window, Image, Math }, { filename: "yaban-cizimi.js" });
  const types = ["quail", "lark", "hawk", "partridge", "stork", "oriole", "crow", "kingfisher"];
  for (const [index, type] of types.entries()) {
    const bird = { type, x: 100 + index * 37, y: 400 + index * 29, row: index, phase: 3,
      hp: 0, deadAt: 100, bodyHeight: 150, radius: 8, state: "roam" };
    window.KervanciWildlifeArt.bind([bird], {});
    const calls = [];
    const ctx = { save() {}, restore() {}, beginPath() {}, ellipse() {}, fill() {}, translate() {}, scale() {}, drawImage(...args) { calls.push(args); } };
    assert.equal(!!calls.length, false);
    bird.draw(ctx, 50);
    assert.ok(!calls.some(call => call[0].src?.includes("dead-")), `${type} keeps its fall transition`);
    calls.length = 0;
    const landed = bird.draw(ctx, 1000);
    assert.equal(landed.grounded, true, `${type} lands`);
    assert.ok(calls.some(call => call[0].src?.includes(`/assets/image/hayvan/`) && call[0].src.endsWith(".png")), `${type} draws corpse PNG`);
    assert.ok(Number.isInteger(bird.deadImageIndex));
    const selected = bird.deadImageIndex;
    calls.length = 0;
    bird.draw(ctx, 1500);
    assert.equal(bird.deadImageIndex, selected, `${type} keeps selected variant stable`);
  }
});

test("Uçan kuşun son düşüş merkezi ölü görselin yer tabanıyla hizalanır", () => {
  class Image {
    set src(value) { this._src = value; this.naturalWidth = 1254; this.naturalHeight = 1254; }
    get src() { return this._src; }
  }
  const window = {};
  runInNewContext(readFileSync(join(__dirname, "../src/games/kervanci/yaban-cizimi.js"), "utf8"), { window, Image, Math });
  const bird = { type: "stork", x: 100, y: 400, row: 0, phase: 1, hp: 0, deadAt: 100, bodyHeight: 224 };
  window.KervanciWildlifeArt.bind([bird], {});
  const ctx = { save() {}, restore() {}, beginPath() {}, ellipse() {}, fill() {}, translate() {}, scale() {}, drawImage() {} };
  const almost = bird.draw(ctx, 599);
  const contact = bird.draw(ctx, 600);
  assert.equal(contact.grounded, true);
  assert.ok(contact.y < 400 && contact.y > 350);
  assert.ok(Math.abs(almost.y - contact.y) < 1);
});
