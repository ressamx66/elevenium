const { test } = require("node:test");
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { join } = require("node:path");
const { runInNewContext } = require("node:vm");

const window = {};
runInNewContext(readFileSync(join(__dirname, "../src/games/kervanci/ibadet.js"), "utf8"), { window });
const { create, prayers, settings } = window.KervanciIbadet;
const storage = () => ({
  getItem() { return this.record; },
  setItem(key, value) { this.record = value; }
});

function pray(book, index) {
  const { state } = book;
  book.advance(Math.max(0, prayers[index].hour * 60 - state.minute));
  for (let n = state.daily.progress[index]; n < prayers[index].parts.length; n++) {
    assert.equal(book.finishPart(state.day, index, n + 1), false);
    assert.ok(book.finishPart(state.day, index, n));
    assert.equal(book.finishPart(state.day, index, n), false);
  }
}

test("Namaz aşamaları kayıtla sürer, beş dua ve tek ekstra dua imsaka kadar korunur", () => {
  const save = storage();
  let book = create(save);
  assert.equal(settings.sectionMs, 2000);
  assert.ok(book.finishPart(1, 0, 0));
  book = create(save);
  assert.equal(book.state.daily.progress[0], 1);
  for (const [index, { stat }] of prayers.entries()) {
    pray(book, index);
    assert.equal(book.bonusReady(), false);
    assert.equal(book.claim("bonus", "health"), false);
    assert.ok(book.claim(index, stat));
    assert.equal(book.claim(index, stat), false);
    assert.equal(book.state.stats[stat].max, 51);
  }
  book = create(save);
  assert.ok(book.bonusReady());
  assert.equal(book.claim("bonus", "unknown"), false);
  assert.ok(book.claim("bonus", "health"));
  book = create(save);
  assert.equal(book.claim("bonus", "energy"), false);
  assert.equal(book.state.stats.health.max, 52);
  book.advance(539);
  assert.equal(book.state.daily.bonus, true);
  book.advance(1);
  assert.equal(book.state.daily.bonus, false);
  assert.equal(book.state.stats.health.max, 52);
  assert.ok(book.state.daily.progress.every(n => n === 0));
  assert.equal(book.bonusReady(), false);
});

test("Kaçırılmış vakit varsa ödül alınamaz, sonraki ibadet gününe eksik ilerleme taşınmaz", () => {
  const book = create(storage());
  for (const index of [0, 2, 3, 4]) {
    pray(book, index);
    assert.ok(book.claim(index, prayers[index].stat));
  }
  assert.equal(book.finishPart(1, 1, 0), false);
  assert.equal(book.claim("bonus", "strength"), false);
  book.advance(540);
  assert.equal(book.current(), 0);
  assert.ok(book.state.daily.rewards.every(done => !done));
});

test("Dua önizlemesi statları değiştirmez ve sınırda kaydedilen değerleri gösterir", () => {
  for (const [index, current, max, expectedCurrent, expectedMax] of [
    [0, 182, 199, 183, 200], [1, 199, 200, 200, 201], [2, 200, 200, 201, 201],
    [2, 45, 50, 46, 51], [0, 998, 1000, 999, 1000], [4, 1000, 1000, 1000, 1000],
    [3, 998, 999, 999, 1000], [3, 1000, 1000, 1000, 1000], [4, 49.5, 50, 50.5, 51]
  ]) {
    const book = create(storage());
    const key = prayers[index].stat;
    book.state.stats[key] = { current, max };
    pray(book, index);
    const preview = book.preview(key);
    assert.deepEqual(book.state.stats[key], { current, max });
    assert.deepEqual({ ...preview }, { current: expectedCurrent, max: expectedMax });
    assert.ok(book.claim(index, key));
    assert.deepEqual(book.state.stats[key], { ...preview });
  }
});

test("Sabah kazası ve geç ikindi farzı özellik puanı vermeden kaydedilir", () => {
  const save = storage();
  const book = create(save);
  book.advance(105);
  assert.ok(book.finishPart(1, 0, 0));
  assert.ok(book.claim(0, "energy"));
  assert.equal(book.state.stats.energy.max, 50);
  book.advance(570);
  assert.ok(book.finishPart(1, 2, 0));
  assert.equal(create(save).state.daily.afternoonFarzOnly, true);
  assert.equal(book.pending(2), false);
  assert.equal(book.state.stats.health.max, 50);
});

test("Geçmiş kazayı, kerahat farzını ve kaçırılan vakitleri gün değişiminde korur", () => {
  const save = storage();
  const b = create(save);
  b.advance(105);
  assert.equal(b.historyRows(1)[0], null);
  b.finishPart(1, 0, 0);
  assert.equal(b.historyRows(1)[0].kind, "pending");
  b.claim(0, "energy");
  b.advance(570);
  b.finishPart(1, 2, 0);
  pray(b, 3);
  b.advance(660);
  b.save();
  const loaded = create(save);
  assert.equal(loaded.historyRows(1).map(r => r.kind).join(), "makeup,missed,late,done,missed");
  assert.equal(loaded.historyRows(1)[2].time, 1035);
  assert.equal(loaded.historyRows(2).filter(Boolean).length, 0);
  loaded.advance(2880);
  assert.ok(loaded.historyRows(3).every(r => r.kind === "missed"));
});
