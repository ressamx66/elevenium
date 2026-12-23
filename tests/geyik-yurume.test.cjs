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

test("Koşu sekiz kareyi 12 FPS hızında oynatır ve doğuda koşu atlasını kullanır", () => {
  const walker = deer.createWalker();
  walker.update(1, 0, 100, true);
  assert.equal(walker.frame(183).column, 0);
  assert.equal(walker.frame(184).column, 1);
  const lastFrame = walker.frame(766);
  assert.equal(lastFrame.column, 7);
  assert.equal(walker.frame(767).column, 0);

  const calls = [];
  const ctx = { drawImage(...args) { calls.push(args); } };
  deer.draw(ctx, { east: "east-walk", run: "run-atlas" }, lastFrame, 320, 240);
  assert.deepEqual(calls[0], ["run-atlas", 896, 256, 128, 128, 256, 126, 128, 128]);
  walker.update(1, 0, 800);
  assert.deepEqual(walker.frame(800), { row: 2, column: 0, sx: 0, sy: 256 });
});

test("Yeni yürüyüş, duruş ve koşu aynı doğu satırını ve zemin hizasını kullanır", () => {
  const walker = deer.createWalker({ useNewWalk: true });
  const sprites = { walk: "walk", idle: "idle", run: "run" };
  const calls = [];
  const ctx = { drawImage(...args) { calls.push(args); } };
  walker.update(1, 0, 0);
  for (let i = 0; i <= 16; i++) {
    const frame = walker.frame(i * 62.5);
    deer.draw(ctx, sprites, frame, 320, 240);
    assert.deepEqual(calls.at(-1), ["walk", i % 16 * 128, 256, 128, 128, 256, 126, 128, 128]);
  }
  walker.update(0, 0, 1100);
  deer.draw(ctx, sprites, walker.frame(3000), 320, 240);
  assert.deepEqual(calls.at(-1), ["idle", 0, 256, 128, 128, 256, 126, 128, 128]);
  walker.update(1, 0, 3100, true);
  deer.draw(ctx, sprites, walker.frame(3100), 320, 240);
  assert.deepEqual(calls.at(-1), ["run", 0, 256, 128, 128, 256, 126, 128, 128]);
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

test("Yaklaşan oyuncudan kaçar, engeli dolanır ve güvenli mesafede yürür", () => {
  const home = { x: 1600, y: 600 };
  const player = { x: 1510, y: 600 };
  const canMove = (x, y) => x <= 1800 && !(x > home.x && Math.abs(y - home.y) < 5);
  const patrol = deer.createPatrol(home, canMove);
  patrol.update(.05, 50, player);
  assert.equal(patrol.walker.frame(50).running, true);
  assert.equal(patrol.walker.frame(50).row, 3);
  assert.ok(patrol.x > home.x && patrol.y > home.y);
  let now = 50;
  while (Math.hypot(patrol.x - player.x, patrol.y - player.y) < 220 && now < 2000) {
    patrol.update(.05, now += 50, player);
    assert.equal(patrol.walker.frame(now).running, true);
    assert.ok(canMove(patrol.x, patrol.y));
  }
  assert.ok(Math.hypot(patrol.x - player.x, patrol.y - player.y) >= 220);
  patrol.update(.05, now += 50, player);
  assert.equal(patrol.walker.frame(now).pose, "walk");
  const frozen = [patrol.x, patrol.y];
  patrol.update(0, now + 50, patrol);
  assert.deepEqual([patrol.x, patrol.y], frozen);
  assert.equal(patrol.walker.frame(now + 50).pose, "idle");
});

test("Geyik devriye alanına dönerken engel boyunca seçtiği yönü korur", () => {
  const canMove = (x, y) => y >= .45 * (150 - x);
  const patrol = deer.createPatrol({ x: 0, y: 0 }, canMove);
  patrol.x = 150;
  const rows = new Set();
  for (let frame = 1; frame <= 90; frame++) {
    const now = frame * 1000 / 60;
    patrol.update(1 / 60, now);
    rows.add(patrol.frame(now).row);
    assert.ok(canMove(patrol.x, patrol.y));
  }
  assert.deepEqual([...rows], [5]);
  assert.ok(Math.hypot(patrol.x, patrol.y) < 125);
});

test("Geyik her silah ve yön için doğru düşüş karelerini oynatır, son karede kalır", () => {
  const arms = { arrow: 18, sword: 12, spear: 15 };
  const directions = [[0,-1],[1,-1],[1,0],[1,1],[0,1],[-1,1],[-1,0],[-1,-1]];
  for (const [weapon, count] of Object.entries(arms)) {
    for (const [row, [dx, dy]] of directions.entries()) {
      const patrol = deer.createPatrol({ x: 150, y: 150 }, () => false);
      patrol.walker.update(dx, dy, 0, true);
      assert.equal(patrol.hit(weapon, 0), true);
      assert.equal(patrol.hit("arrow", 0), false);
      patrol.update(0, 2000);
      assert.equal(patrol.frame(2000).column, 0);
      for (let i = 0; i < count; i++) {
        assert.deepEqual(patrol.frame(2000), {
          pose: weapon, row, column: i, sx: i * 128, sy: row * 128
        });
        patrol.update((i === 0 ? 1.01 : 1) / 12, 2000);
      }
      patrol.update(2, 4000);
      assert.equal(patrol.frame(4000).column, count - 1);
      assert.deepEqual([patrol.x, patrol.y], [150, 150]);
    }
  }
});

test("Düşüşten sonra geyik oyuncu uzaklaştığında yeniden doğar", () => {
  const home = { x: 150, y: 150 };
  const patrol = deer.createPatrol(home, () => true);
  patrol.walker.update(1, 0, 0, true);
  assert.equal(patrol.hit("spear", 0), true);
  patrol.update(1.25, 1250, home);
  assert.ok(patrol.x < home.x);
  patrol.update(30, 31250, home);
  assert.ok(patrol.fall);
  patrol.update(.05, 31300, { x: 10, y: 150 });
  assert.equal(patrol.fall, null);
  assert.deepEqual([patrol.x, patrol.y], [150, 150]);
  assert.equal(patrol.frame(31300).pose, "idle");
});
