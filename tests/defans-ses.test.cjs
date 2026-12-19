const { test } = require("node:test");
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { join } = require("node:path");
const { runInNewContext } = require("node:vm");

test("Kalkan sesi kısa ve sonlandırılan ses katmanları üretir", () => {
  const tones = [];
  const param = () => ({ setValueAtTime() {}, exponentialRampToValueAtTime() {} });
  class AudioContext {
    constructor() { this.currentTime = 4; this.state = "running"; this.destination = {}; }
    createOscillator() {
      const tone = { frequency: param(), connect(node) { return node; }, disconnect() {},
        start(t) { this.startTime = t; }, stop(t) { this.stopTime = t; } };
      tones.push(tone);
      return tone;
    }
    createGain() { return { gain: param(), connect(node) { return node; }, disconnect() {} }; }
  }
  const window = { AudioContext };
  runInNewContext(readFileSync(join(__dirname, "../src/games/kervanci/ozel-ses.js"), "utf8"), { window });
  window.KervanciSpecialAudio.shield();
  assert.equal(tones.length, 4);
  for (const tone of tones) {
    assert.ok(tone.startTime >= 4 && tone.stopTime <= 4.5);
    assert.ok(tone.stopTime > tone.startTime);
  }
});
