const { test } = require("node:test");
const assert = require("node:assert/strict");
const deer = require("../src/games/kervanci/geyik-animasyonu.js");

test("Sekiz hareket yönü sprite satırlarına sırasıyla eşlenir", () => {
  const vectors = [[0, -1], [1, -1], [1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1]];
  vectors.forEach(([x, y], row) => assert.equal(deer.rowForMovement(x, y), row));
  assert.equal(deer.rowForMovement(0, 0), null);
});

test("Geyik 8 FPS hızında altı kareyi döndürür ve durunca yönünü korur", () => {
  const walker = deer.createWalker();
  walker.update(-1, -1, 100);
  assert.deepEqual(walker.frame(224), { row: 7, column: 0, sx: 0, sy: 896 });
  assert.equal(walker.frame(225).column, 1);
  assert.equal(walker.frame(849).column, 5);
  assert.equal(walker.frame(850).column, 0);
  walker.update(0, 0, 900);
  assert.deepEqual(walker.frame(3000), { row: 7, column: 0, sx: 0, sy: 896 });
  walker.update(1, 0, 3100);
  assert.deepEqual(walker.frame(3100), { row: 2, column: 0, sx: 0, sy: 256 });
});

test("Kırsaldaki geyik hareket yönünü izler, duraklar ve engellerden geçmez", () => {
  const home = { x: 1600, y: 600 };
  const patrol = deer.createPatrol(home, (x, y) => x >= 1575 && y >= 575);
  patrol.update(.05, 50);
  assert.equal(patrol.walker.frame(50).row, 6);
  assert.ok(patrol.x < home.x);
  const frozen = { x: patrol.x, y: patrol.y };
  patrol.update(0, 500);
  assert.deepEqual({ x: patrol.x, y: patrol.y }, frozen);
  assert.equal(patrol.walker.frame(500).column, 0);
  for (let step = 1; step <= 160; step++) {
    patrol.update(.05, 500 + step * 50);
    assert.ok(patrol.x >= 1575 && patrol.y >= 575);
    assert.ok(Math.hypot(patrol.x - home.x, patrol.y - home.y) <= 125);
  }
});

test("Zemin hizası sabit kalır ve yan kareler gövde merkezine hizalanır", () => {
  const calls = [];
  const ctx = { drawImage(...args) { calls.push(args); } };
  const sprites = { atlas: "atlas", east: "east-strip" };
  for (let row = 0; row < deer.rows; row++) {
    for (let column = 0; column < deer.columns; column++) {
      deer.draw(ctx, sprites, { row, column, sx: column * 128, sy: row * 128 }, 320, 240);
    }
  }
  assert.equal(calls.length, 48);
  assert.deepEqual(calls.at(-1), ["atlas", 640, 896, 128, 128, 256, 116, 128, 128]);
  assert.ok(calls.every(call => call.slice(6).join() === "116,128,128"));
  assert.deepEqual(calls.slice(0, 6).map(call => call[5]), [256, 256, 256, 256, 256, 273]);
  calls.slice(12, 18).forEach((call, column) => {
    assert.deepEqual(call.slice(0, 5), ["east-strip", column * 128, 0, 128, 128]);
  });
  assert.deepEqual(calls.slice(36, 42).map(call => call[5]), [246, 248, 248, 247, 247, 249]);
});
