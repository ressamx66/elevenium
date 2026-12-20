const { test } = require("node:test");
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { join } = require("node:path");
const { runInNewContext } = require("node:vm");
const window = {};
runInNewContext(readFileSync(join(__dirname, "../src/games/kervanci/ibadet.js"), "utf8"), { window });

test("Ardışık vakitler AP ve kırk vakit hediyesi kazandırır", () => {
  const book = window.KervanciIbadet.create({ getItem() {}, setItem() {} });
  for (let ordinal = 0; ordinal < 40; ordinal++) {
    const day = Math.floor(ordinal / 5) + 1;
    const index = ordinal % 5;
    book.state.day = day;
    book.state.minute = window.KervanciIbadet.prayers[index].hour * 60;
    book.state.daily.progress = [0, 0, 0, 0, 0];
    for (let part = 0; part < window.KervanciIbadet.prayers[index].parts.length; part++) {
      assert.equal(book.finishPart(day, index, part), true);
    }
  }
  assert.equal(book.state.resolvePoints.balance, 10);
  assert.equal(book.state.resolvePoints.streak, 40);
});
