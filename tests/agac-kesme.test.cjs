const { test } = require("node:test");
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { join } = require("node:path");
const { runInNewContext } = require("node:vm");

function createGame() {
  const element = () => ({ dataset: {}, style: {}, append() {}, before() {}, after() {}, addEventListener() {}, setAttribute() {} });
  const state = { dirhem: 1000, stats: { thirst: { current: 100, max: 100 } } };
  const window = {
    KervanciSave: { state, save() {} },
    KervanciMaps: { rural: { width: 4000, height: 4000, exit: { x: 0, y: 0 }, enemySpawn: { x: 0, y: 0 } } },
    dispatchEvent() {}
  };
  const context = { window, location: { search: "" }, URLSearchParams,
    Image: class { set src(value) { this.url = value; } },
    document: { getElementById: element, createElement: element }, Event, CustomEvent };
  for (const file of ["ibadet.js", "cam-devrilme.js", "agac-devrilme.js", "kaynak.js"]) {
    runInNewContext(readFileSync(join(__dirname, "../src/games/kervanci", file), "utf8"), context);
  }
  return window.KervanciKaynak;
}

test("Normal oyunda çeyrek çam atlası seçilir, kareler ve kök paket verileriyle eşleşir", () => {
  const window = {};
  runInNewContext(readFileSync(join(__dirname, "../src/games/kervanci/cam-devrilme.js"), "utf8"), {
    window, location: { search: "" }, URLSearchParams
  });
  const clip = window.KervanciPineFall;
  const atlas = JSON.parse(readFileSync(join(__dirname,
    "../assets/image/agaclar/T4_Cam-48-Ceyrek/cam-48.json"), "utf8"));
  assert.equal(clip.variant, "quarter");
  assert.equal(clip.file, "agaclar/T4_Cam-48-Ceyrek/atlas.png");
  assert.equal(clip.fps, atlas.fps);
  assert.equal(clip.durationMs, atlas.durationMs);
  assert.equal(clip.frameCount, atlas.frameCount);
  assert.deepEqual([clip.width, clip.height], atlas.frameSize);
  assert.deepEqual([clip.rootX, clip.rootY], atlas.pivotPx);
  assert.equal(clip.drawScale, 2);
  assert.deepEqual(JSON.parse(JSON.stringify(clip.rects[47])), [1232, 720, 176, 144]);
});

test("İlk atlas test sayfasında karşılaştırma için seçilebilir", () => {
  const window = { KervanciMapTest: { pineTest: true } };
  runInNewContext(readFileSync(join(__dirname, "../src/games/kervanci/cam-devrilme.js"), "utf8"), {
    window, location: { search: "?haritaTest=1&camTest=1&camVar=original" }, URLSearchParams
  });
  const clip = window.KervanciPineFall;
  const atlas = JSON.parse(readFileSync(join(__dirname,
    "../assets/image/agaclar/T4_Cam-Devrilme/atlas/cam-48.json"), "utf8"));
  const sequence = JSON.parse(readFileSync(join(__dirname,
    "../assets/image/agaclar/T4_Cam-Devrilme/02-akici-48/cam-48.json"), "utf8"));
  assert.equal(clip.variant, "original");
  assert.equal(clip.file, "agaclar/T4_Cam-Devrilme/atlas/cam-48.png");
  assert.equal(clip.fps, atlas.fps);
  assert.equal(clip.fps, sequence.fps);
  assert.equal(clip.durationMs, sequence.durationMs);
  assert.deepEqual([clip.rootX, clip.rootY], atlas.pivotPx);
  assert.deepEqual(JSON.parse(JSON.stringify(clip.rects)), atlas.frameRects);
});

test("Çam kütüğe geçtiğinde odun düşer ve eski devrilme kayıtları kendi sürelerini korur", () => {
  const game = createGame();
  const [pine] = [...game.treeTiers].find(([, tier]) => tier === 4);
  const axe = "axe4";
  const start = 1000000;
  const { interval, fallWood } = game.treeCutProfile(pine, axe);
  for (let i = 0; i < 40; i++) assert.equal(game.collect(pine, start + i * interval, axe), true);
  const landedAt = pine.tree.fallAt + 2000;
  game.updateTrees(landedAt - 1);
  assert.equal(pine.tree.state, "FALLING");
  assert.equal(game.treeDrops.length, 0);
  game.updateTrees(landedAt);
  assert.equal(pine.tree.state, "STUMP");
  assert.equal(game.treeDrops.reduce((total, drop) => total + drop.count, 0), fallWood);
  assert.ok(game.treeDrops.every(drop => drop.kind === "wood4" && drop.landed === landedAt));
  const point = game.treeDrops[0];
  const before = game.count("wood4");
  game.updateTrees(landedAt + 400, () => false, () => true, point);
  assert.ok(game.count("wood4") > before);
  game.updateTrees(pine.respawnAt);
  assert.equal(pine.tree.state, "STANDING");
  assert.equal(pine.tree.fallDurationMs, undefined);

  pine.tree.state = "FALLING";
  pine.tree.fallAt = landedAt + 100000;
  game.updateTrees(pine.tree.fallAt + 2000);
  assert.equal(pine.tree.state, "FALLING");
  game.updateTrees(pine.tree.fallAt + game.treeSettings.fallMs);
  assert.equal(pine.tree.state, "STUMP");
});

test("Tier 1–5 yeni atlas kareleri 24 FPS kullanır ve kesim iki saniyede kütüğe geçer", () => {
  const window = {};
  runInNewContext(readFileSync(join(__dirname, "../src/games/kervanci/agac-devrilme.js"), "utf8"), {
    window, Image: class { set src(value) { this.url = value; } }, URLSearchParams
  });
  const sizes = [[256,224,8,78,190,1],[224,176,8,68,146,1],[256,192,8,78,160,1],
    [176,144,8,44,124,2],[640,512,6,196,436,.5]];
  for (let tier = 1; tier <= 5; tier++) {
    const clip = window.KervanciTreeFalls[tier];
    const [width,height,columns,rootX,rootY,drawScale] = sizes[tier-1];
    assert.equal(clip.fps, 24);
    assert.equal(clip.frameCount, 48);
    assert.equal(clip.durationMs, 2000);
    assert.equal(clip.impactFrame, 24);
    assert.equal(clip.impactMs, 1000);
    assert.equal(clip.drawScale, drawScale);
    const frames = clip.getFrames();
    assert.equal(frames.length, 48);
    assert.deepEqual(Array.from(frames[47].rect), [(columns === 6 ? 5 : 7) * width, (columns === 6 ? 7 : 5) * height, width, height]);
    assert.deepEqual([frames[0].rootX, frames[0].rootY], [rootX, rootY]);
  }
  for (let tier = 1; tier <= 5; tier++) {
    const game = createGame();
    const tree = [...game.treeTiers].find(([, value]) => value === tier)[0];
    const start = 2000000;
    const tool = "axe" + (tier === 1 ? "" : tier);
    const { interval } = game.treeCutProfile(tree, tool);
    for (let hit = 1; hit <= 40; hit++) assert.equal(game.collect(tree, start + hit * interval, tool), true);
    assert.equal(tree.tree.fallDurationMs, 2000);
    game.updateTrees(tree.tree.fallAt + 1999, () => false);
    assert.equal(tree.tree.state, "FALLING");
    game.updateTrees(tree.tree.fallAt + 2000, () => false);
    assert.equal(tree.tree.state, "STUMP");
  }
});

test("Ekipmanı hazır et komutu için tier ustalığının XP hedeflerini doldurur", () => {
  const game = createGame();
  const cases = [
    ["axe8", "axe", 8], ["pickaxe5", "pickaxe", 5],
    [game.combatTierItem("knife", 7), "knife", 7], [game.combatTierItem("spear", 4), "spear", 4],
    [game.combatTierItem("sword", 6), "sword", 6], [game.combatTierItem("bow", 8), "bow", 8]
  ];
  for (const [kind, family, tier] of cases) {
    const prepared = game.prepareEquipmentForUse(kind);
    assert.equal(prepared.family, family);
    assert.equal(prepared.tier, tier);
    assert.equal(prepared.unlockedTiers, tier - 1);
    const item = game.items[kind];
    if (item.tool === "axe" || item.tool === "pickaxe") {
      const skillId = family + (tier === 1 ? "" : tier);
      const skill = game.toolSkills.find(entry => entry.id === skillId);
      assert.ok(game.miningProgress.xp[skillId] >= game.skillXpTarget(skill, 1));
      assert.equal(game.skillLevel(skillId), 0);
      if (family === "pickaxe") assert.equal(game.canUsePickaxe(skillId), true);
      if (tier > 1) assert.equal(game.skillLevel(family + (tier - 1 === 1 ? "" : tier - 1)), 6);
    } else {
      assert.equal(game.combatUnlocked(family, tier), true);
      assert.ok(game.combatXp(family, tier) >= game.combatGoal(1, tier));
      assert.equal(game.combatLevel(family, tier), 0);
      if (tier > 1) assert.equal(game.combatLevel(family, tier - 1), 6);
    }
  }
});

test("Ağaçların balta hedef alanı geniş, fiziksel yarıçapı değişmeden kalır", () => {
  const game = createGame();
  const tree = { kind: "wood", scale: 1 };
  assert.equal(game.resourceRadius(tree), 7);
  assert.equal(game.resourceHitRadius(tree), 34);
  assert.equal(Math.round(game.resourceHitRadius({ ...tree, scale: 1.08 }) * 100) / 100, 36.72);
});

test("Ağaç aralıklı kesilir, ödüller bir kez oluşur ve kısmi toplanır", () => {
  const game = createGame();
  const tree = [...game.treeTiers].find(([, tier]) => tier === 1)[0];
  let now = 1000000;
  for (let hit = 1; hit <= 40; hit++) {
    assert.equal(game.collect(tree, now, "axe", [], { x: tree.x - 10 }), true);
    assert.equal(game.collect(tree, now + 1, "axe"), false);
    now += 500;
    if (hit === 19) assert.equal(game.count("wood"), 0);
    if (hit === 20) assert.equal(game.count("wood"), 1);
  }
  assert.equal(tree.tree.state, "FALLING");
  assert.equal(game.miningProgress.xp.axe, 27);
  assert.equal(game.miningProgress.uses.axe, 1);
  game.updateTrees(now + game.treeSettings.fallMs);
  assert.equal(tree.tree.state, "STUMP");
  assert.equal(game.treeDrops.reduce((sum, drop) => sum + drop.count, 0), 3);
  game.updateTrees(now + game.treeSettings.fallMs + 200);
  assert.equal(game.treeDrops.length, 3);
  game.world.bag.fill({ kind: "stone", count: 100 });
  game.world.quick.fill({ kind: "stone", count: 1 });
  game.world.quick[0] = { kind: "wood", count: 46 };
  game.world.bag.fill(null);
  game.updateTrees(now + game.treeSettings.fallMs + 700, () => false, () => true, game.treeDrops.at(-1));
  assert.equal(game.count("wood") <= 50, true);
  game.updateTrees(now + 200000);
  assert.equal(tree.tree.state, "STANDING");
  assert.equal(game.treeDrops.length, 0);
  assert.equal(game.miningProgress.xp.axe, 27);
  assert.equal(game.upgradeMiningSkill("axe2"), "locked");
  game.changeMiningXp("axe", 180);
  assert.equal(game.upgradeMiningSkill("axe"), "ok");
  assert.equal(game.axeInterval(now, tree, "axe"), 490);
  assert.equal(game.treeCutProfile(tree, "axe").fallWood, 3);
});

test("Ağacı deviren vuruş yere düşecek odunların aşınmasını da düşer", () => {
  const game = createGame();
  const tree = [...game.treeTiers].find(([, tier]) => tier === 8)[0];
  const axe = { kind: "axe8", count: 1 };
  game.world.quick[0] = axe;
  game.select(0);
  const { interval, cutWood, fallWood } = game.treeCutProfile(tree, axe.kind);
  const start = 1000000;
  for (let i = 0; i < game.treeSettings.hits - 1; i++) {
    assert.equal(game.collect(tree, start + i * interval, axe.kind), true);
  }
  const before = game.durability(axe);
  const lastHit = start + (game.treeSettings.hits - 1) * interval;
  assert.equal(game.collect(tree, lastHit, axe.kind), true);
  assert.equal(before - game.durability(axe), fallWood);
  assert.equal(game.items.axe8.maxDurability - game.durability(axe), cutWood + fallWood);

  const landed = lastHit + game.treeSettings.fallMs;
  game.updateTrees(landed);
  const drop = game.treeDrops.find(entry => entry.id.startsWith(tree.tree.id + "-fall-"));
  assert.ok(drop);
  const after = game.durability(axe);
  game.updateTrees(landed + 400, () => true, () => true, { x: drop.x, y: drop.y });
  assert.ok(!game.treeDrops.includes(drop));
  assert.equal(game.durability(axe), after);
});

test("Kesim tablosu tüm balta ve ağaç eşleşmelerine uygulanır", () => {
  const game = createGame();
  const durations = [20000, 18000, 16200, 14580, 13122, 11810, 10629, 9566];
  const rewards = [[1, 3], [2, 5], [3, 7], [3, 9], [4, 11], [4, 13], [5, 15], [5, 20]];
  for (let treeTier = 1; treeTier <= 8; treeTier++) {
    const tree = [...game.treeTiers].find(([, tier]) => tier === treeTier)[0];
    for (let axeTier = 1; axeTier <= 8; axeTier++) {
      const tool = axeTier === 1 ? "axe" : "axe" + axeTier;
      const advantage = axeTier - treeTier;
      const start = 1000000;
      Object.assign(tree.tree, { hits: 0, cutWoodGranted: 0, state: "STANDING" });
      tree.hp = game.treeSettings.hits;
      game.world.lastHit = 0;
      game.treeDrops.length = 0;
      if (advantage < -1) {
        assert.equal(game.treeCutProfile(tree, tool), null);
        assert.equal(game.collect(tree, start, tool), false);
        assert.equal(tree.tree.hits, 0);
        assert.equal(game.world.lastHit, 0);
        continue;
      }
      const duration = advantage === -1 ? 30000 : durations[advantage];
      const [during, after] = advantage === -1 ? [1, 1] : rewards[advantage];
      const profile = game.treeCutProfile(tree, tool);
      assert.equal(profile.duration, duration);
      game.world.bag.fill(null);
      game.world.quick.fill(null);
      for (let hit = 1; hit <= 40; hit++) {
        assert.equal(tree.tree.state, "STANDING");
        assert.equal(game.collect(tree, start + hit * duration / 40, tool), true);
      }
      assert.equal(tree.tree.fallAt, start + duration);
      assert.equal(game.count("wood" + treeTier), during);
      const landedAt = tree.tree.fallAt + (treeTier <= 5 ? 2000 : game.treeSettings.fallMs);
      game.updateTrees(landedAt - 1, () => false);
      assert.equal(game.treeDrops.length, 0);
      game.updateTrees(landedAt, () => false);
      assert.equal(game.treeDrops.reduce((total, drop) => total + drop.count, 0), after);
    }
  }
});

test("Çantaya sığmayan kesim odunu yere düşer ve türünü korur", () => {
  const game = createGame();
  const tree = [...game.treeTiers].find(([, tier]) => tier === 1)[0];
  game.world.bag[0] = { kind: "wood", count: 50 };
  for (let hit = 1; hit <= 20; hit++) assert.equal(game.collect(tree, 1000000 + hit * 500, "axe"), true);
  assert.equal(game.count("wood1"), 0);
  assert.equal(game.treeDrops.length, 1);
  assert.equal(game.treeDrops[0].kind, "wood1");
  assert.equal(game.treeDrops[0].count, 1);
});

test("Her ağacın odunu kendi görseliyle toplanır ve odun olarak harcanır", () => {
  const game = createGame();
  const trees = game.world.nodes.filter(node => node.kind === "wood").slice(0, 8);
  const now = 1000000;
  assert.equal(trees.length, 8);
  trees.forEach((node, index) => {
    const x = index * 100;
    Object.assign(node.tree, {
      state: "FALLING", fallAt: now - game.treeSettings.fallMs,
      dropPositions: [{ x, y: 0 }, { x, y: 0 }, { x, y: 0 }, { x, y: 0 }]
    });
  });
  game.updateTrees(now);
  const expected = ["sidre", "akasya", "hurma", "cam", "salkim", "sakura", "boabap", "zeytin"];
  const tiers = [3, 2, 1, 4, 6, 7, 8, 5];
  for (const [index, family] of expected.entries()) {
    const tier = tiers[index];
    const kind = "wood" + tier;
    const x = index * 100;
    assert(game.treeDrops.some(drop => drop.x === x && drop.kind === kind));
    assert(readFileSync(join(__dirname, "../assets/image", game.items[kind].icon)).length > 0);
    assert.equal(game.items[kind].icon, "kaynak/odun/T" + tier + "od_" + family + ".png");
    game.updateTrees(now + 400, () => false, () => true, { x, y: 0 });
    assert.equal(game.count(kind), 7);
    assert.equal(game.count("wood"), 7);
    assert.equal(game.consume({ wood: 7 }), true);
    assert.equal(game.count(kind), 0);
  }
});
