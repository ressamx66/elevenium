const { test } = require("node:test");
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { join } = require("node:path");
const { runInNewContext } = require("node:vm");

const atlasPath = join(__dirname, "../assets/image/hayvan/kizil_sahin/kizil-sahin-64-atlas.webp");

test("Kızıl şahin atlası 64 kareyi ve alfa kanalını tek WebP dokusunda taşır", () => {
  const bytes = readFileSync(atlasPath);
  assert.equal(bytes.toString("ascii", 0, 4), "RIFF");
  assert.equal(bytes.toString("ascii", 8, 12), "WEBP");
  assert.equal(bytes.toString("ascii", 12, 16), "VP8L");
  const packed = bytes.readUInt32LE(21);
  assert.equal((packed & 0x3fff) + 1, 2560);
  assert.equal(((packed >>> 14) & 0x3fff) + 1, 2160);
  assert.equal((packed >>> 28) & 1, 1);
});

test("Oyun çizimi doğru atlas karesini, gölgeyi ve doğu-batı aynasını kullanır", () => {
  class Image {
    constructor() { this.naturalWidth = 2560; this.naturalHeight = 2160; }
  }
  const window = {};
  runInNewContext(readFileSync(join(__dirname, "../src/games/kervanci/yaban-cizimi.js"), "utf8"),
    { window, Image, Math }, { filename: "yaban-cizimi.js" });
  const hawk = { type: "hawk", x: 200, y: 500, bodyHeight: 224, radius: 16,
    hp: 2, row: 0, phase: 0, flightFrame: 30, flightFlip: false };
  window.KervanciWildlifeArt.bind([hawk], {});
  const sources = [], transforms = [];
  let shadowCount = 0;
  const ctx = { save() {}, restore() {}, beginPath() {}, ellipse() {}, fill() { shadowCount++; },
    translate(...args) { transforms.push(["translate", ...args]); },
    scale(...args) { transforms.push(["scale", ...args]); },
    drawImage(...args) { sources.push(args); } };

  const body = hawk.draw(ctx, 1000);
  assert.ok(sources[0][0].src.endsWith("/assets/image/hayvan/kizil_sahin/kizil-sahin-64-atlas.webp"));
  assert.deepEqual([sources[0][1], sources[0][2], sources[0][3], sources[0][4]], [1920, 810, 320, 270]);
  assert.deepEqual([sources[0][5], sources[0][6], sources[0][7], sources[0][8]], [136, 222, 128, 108]);
  assert.equal(body.y, 276);
  assert.equal(body.top, 222);
  assert.equal(body.size, 108);
  assert.equal(shadowCount, 1);

  hawk.flightFrame = 63;
  hawk.flightFlip = true;
  sources.length = 0;
  transforms.length = 0;
  hawk.draw(ctx, 1000);
  assert.deepEqual([sources[0][1], sources[0][2]], [2240, 1890]);
  assert.deepEqual(transforms, [["translate", 400, 0], ["scale", -1, 1]]);
});

test("Şahin görünürken de 64. kareyi bırakıp kanat döngüsüne devam eder", () => {
  const source = readFileSync(join(__dirname, "../src/games/kervanci/suruler.js"), "utf8");
  const start = source.indexOf("    function advanceHawkFlight(a, dt) {");
  const end = source.indexOf("\n    function findShore", start);
  const context = { time: .79, inView: () => true };
  runInNewContext(source.slice(start, end) + "\nthis.advanceHawkFlight = advanceHawkFlight;", context);
  const hawk = { type: "hawk", hp: 2, flightFrame: 63, flightElapsed: 0, flightEndAt: 0 };
  context.advanceHawkFlight(hawk, .01);
  assert.equal(hawk.flightFrame, 63);
  context.time = .8;
  context.advanceHawkFlight(hawk, .01);
  assert.equal(hawk.flightFrame, 0);
  assert.equal(hawk.flightElapsed, 0);
  assert.equal(hawk.flightEndAt, null);

  const patrol = source.slice(source.indexOf("      // Hawks stay in the air"), source.indexOf("      // Storks are airborne"));
  assert.match(patrol, /if \(a\.type === "hawk"\)/);
  assert.match(patrol, /roam\(a\)/);
});

test("Hedef seçimi ve ok çarpışması şahin sprite'ının uçan gövdesini kapsar", () => {
  const source = readFileSync(join(__dirname, "../src/games/kervanci/kervanci.js"), "utf8");
  const hawk = { type: "hawk", x: 100, y: 300, bodyHeight: 224, radius: 16, hp: 2 };
  const targetStart = source.indexOf("  function targetAt(point) {");
  const targetEnd = source.indexOf("\n  function updateArrows", targetStart);
  const targetContext = { combatTargets: [hawk], targetVisible: () => true,
    wildlifeAirborne: a => ["stork", "crow", "hawk", "lark"].includes(a.type) || (a.type === "partridge" && a.state === "flight"),
    wildlifeBodyOffset: a => a.bodyHeight ?? 12,
    deer: {}, deerBody: { height: 22, radiusX: 14, radiusY: 20 } };
  runInNewContext(source.slice(targetStart, targetEnd) + "\nthis.targetAt = targetAt;", targetContext);
  assert.equal(targetContext.targetAt({ x: 150, y: 76 }).enemy, hawk);

  const arrowStart = source.indexOf("  function firstArrowEnemyContact(ray) {");
  const arrowEnd = source.indexOf("\n  function spearAimPoint", arrowStart);
  let radii;
  const arrowContext = { combatTargets: [hawk], wildlife: [hawk], targetVisible: () => true,
    wildlifeBodyOffset: a => a.bodyHeight ?? 12,
    wildlifeHitRadiusX: a => a.type === "hawk" ? 46 : a.radius,
    wildlifeHitRadiusY: a => a.type === "hawk" ? 46 : 20,
    deer: {}, deerRayContact: () => 1,
    window: { KervanciArrowDrops: { contact(_ray, _x, _y, radiusX, radiusY) {
      radii = [radiusX, radiusY]; return 1;
    }}} };
  runInNewContext(source.slice(arrowStart, arrowEnd) + "\nthis.firstArrowEnemyContact = firstArrowEnemyContact;", arrowContext);
  assert.equal(arrowContext.firstArrowEnemyContact({ x: 100, y: 76 }).target, hawk);
  assert.deepEqual(radii, [46, 46]);
});
