const { test } = require("node:test");
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { join } = require("node:path");
const { runInNewContext } = require("node:vm");

function fixture(file) {
  let decodes = 0, paints = 0, created = 0, ticks = 0;
  const images = [], location = { protocol: "file:" };
  const fetch = url => window.fetch(url);
  class Image {
    constructor() { images.push(this); }
    async decode() { decodes++; }
  }
  const painter = {
    setTransform() {}, resetTransform() {}, save() {}, restore() {}, translate() {}, clearRect() { paints++; },
    fill() {}, beginPath() {}, ellipse() {}, stroke() {}, moveTo() {}, lineTo() {},
    createLinearGradient() { return { addColorStop() {} }; }
  };
  const document = { createElement(tag) {
    assert.equal(tag, "canvas");
    created++;
    const canvas = { getContext: () => ({ ...painter, drawImage(...args) { canvas.copy = args; } }) };
    return canvas;
  } };
  const window = {};
  runInNewContext(readFileSync(join(__dirname, "../src/games/kervanci", file + ".js"), "utf8"),
    { window, document, location, fetch, Image, requestAnimationFrame(resolve) { ticks++; resolve(); } });
  return { window, images, location, counts: () => ({ decodes, created, ticks, paints }) };
}

test("D1 tree fall rows are lazy, shared across repeated cuts and preserve all 48 source frames", async () => {
  const { window, counts } = fixture("agac-devrilme");
  assert.equal(counts().created, 0);
  for (const tier of [1, 2]) {
    const clip = window.KervanciTreeFalls[tier];
    await Promise.all([clip.prepareRows(), clip.prepareRows()]);
    await clip.prepareRows();
    const frames = clip.getFrames();
    assert.equal(new Set(frames.map(f => f.row)).size, 6);
    for (const [i, frame] of frames.entries()) {
      const [x, y, w, h] = frame.rect;
      assert.equal(x, i % 8 * w);
      assert.equal(y, Math.floor(i / 8) * h);
      assert.equal(frame.row.width, w * 8);
      assert.equal(frame.row.height, h);
      assert.ok(frame.row.copy[0].src.endsWith("atlas.webp"));
      assert.deepEqual(frame.row.copy.slice(1), [0, y, w * 8, h, 0, 0, w * 8, h]);
    }
  }
  assert.deepEqual(counts(), { decodes: 2, created: 12, ticks: 10, paints: 0 });
});

test("Failed fall decode leaves original frames usable and can be retried", async () => {
  const { window, counts } = fixture("agac-devrilme");
  const clip = window.KervanciTreeFalls[1], first = clip.getFrames()[0];
  first.image.decode = async () => { throw Error("Image unavailable"); };
  await clip.prepareRows();
  assert.equal(first.row, undefined);
  assert.equal(counts().created, 0);
  delete first.image.decode;
  await clip.prepareRows();
  assert.equal(clip.getFrames()[0].row.copy[0], first.image);
});

test("D1 HTTP cuts decode the shared sheet from bytes once and release it after copying", async () => {
  const { window, location, counts } = fixture("agac-devrilme");
  location.protocol = "http:";
  const bytes = {};
  let requests = 0, closes = 0;
  window.fetch = async url => {
    requests++;
    assert.ok(url.endsWith("atlas.webp"));
    return { ok: true, blob: async () => bytes };
  };
  const bitmap = { close() { closes++; } };
  window.createImageBitmap = async blob => { assert.equal(blob, bytes); return bitmap; };
  const clip = window.KervanciTreeFalls[1];
  await Promise.all([clip.prepareRows(), clip.prepareRows()]);
  await clip.prepareRows();
  assert.equal(requests, 1);
  assert.equal(counts().decodes, 0);
  assert.equal(closes, 1);
  assert.equal(clip.getFrames()[47].row.copy[0], bitmap);
});

test("D1 reuses a landed animal image, and redraws the animation after respawn", () => {
  const { window, counts } = fixture("yaban-cizimi");
  const rabbit = { x: 40000, y: 560, type: "rabbit", radius: 9, bodyHeight: 9,
    row: 1, phase: 4, hp: 0, pose: "fall", deadAt: 100 };
  const calls = [];
  const screen = { drawImage(...args) { calls.push(args); } };
  window.KervanciWildlifeArt.bind([rabbit], {}, { cacheFalls: true });
  assert.equal(counts().created, 0);
  for (const now of [100, 300, 600, 900]) rabbit.draw(screen, now);
  assert.equal(counts().created, 1);
  assert.equal(counts().paints, 3);
  assert.equal(calls.length, 4);
  assert.equal(calls[0][0], calls[3][0]);
  rabbit.deadAt = 35000;
  rabbit.draw(screen, 35010);
  assert.equal(counts().paints, 4);
});
