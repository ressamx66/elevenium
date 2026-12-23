const { test } = require("node:test");
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { join } = require("node:path");
const { runInNewContext } = require("node:vm");

function createBook() {
  const window = {};
  runInNewContext(readFileSync(join(__dirname, "../src/games/kervanci/ibadet.js"), "utf8"), { window });
  return window.KervanciIbadet.create({ getItem() {}, setItem() {} });
}

test("Yatsı ilerlemesi gece yarısını geçer ve imsakta yeni ibadet günü başlar", () => {
  const book = createBook();
  book.state.minute = 1439;
  assert.equal(book.finishPart(book.state.day, 4, 0), true);
  book.advance(121);
  assert.equal(book.current(), 4);
  assert.equal(book.state.daily.progress[4], 1);
  book.advance(180);
  assert.equal(book.current(), 0);
  assert.equal(book.state.daily.progress[4], 0);
});

test("Kerahat ve özel namazlar dua ödülü vermeden tamamlanır", () => {
  const book = createBook();
  book.state.minute = 420;
  assert.equal(book.current(), -1);
  book.advance(45);
  assert.equal(book.prayerMode(), "makeup");
  assert.equal(book.finishPart(book.state.day, 0, 0), true);
  assert.equal(book.complete(0), true);
  assert.equal(book.pending(0), true);
  assert.equal(book.claim(0, "energy"), true);
  assert.equal(book.pending(0), false);
  book.state.minute = 675;
  assert.equal(book.current(), -1);
  book.state.minute = 1035;
  assert.equal(book.current(), 2);
  assert.equal(book.finishPart(book.state.day, 2, 0), true);
  assert.equal(book.complete(2), true);
  assert.equal(book.pending(2), false);
});
