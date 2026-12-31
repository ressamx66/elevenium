const { test } = require("node:test");
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { join } = require("node:path");
const { runInNewContext } = require("node:vm");

function createGame() {
  const element = () => ({
    dataset: {}, style: {}, append() {}, before() {}, after() {}, addEventListener() {}, setAttribute() {}
  });
  const state = { dirhem: 1000, stats: { thirst: { current: 29, max: 100 } } };
  const events = [];
  const window = {
    KervanciSave: { state, save() {} },
    KervanciMaps: { rural: { width: 4000, height: 4000, exit: { x: 0, y: 0 }, enemySpawn: { x: 0, y: 0 } } },
    dispatchEvent(event) { events.push(event); }
  };
  runInNewContext(readFileSync(join(__dirname, "../src/games/kervanci/taif.js"), "utf8"), { window });
  runInNewContext(readFileSync(join(__dirname, "../src/games/kervanci/ibadet.js"), "utf8"), { window });
  runInNewContext(readFileSync(join(__dirname, "../src/games/kervanci/kaynak.js"), "utf8"), {
    window, document: { getElementById: element, createElement: element }, Event, CustomEvent
  });
  return { game: window.KervanciKaynak, state, events };
}

test("Kalkan Ustası yalnız istenen malzemeyi, ihtiyaç kadar teslim alır", () => {
  const { game, state } = createGame();
  game.world.quick.fill(null);
  game.world.bag.fill(null);
  game.toolOrders.shield6 = { wood6: 250, goldBar: 39 };
  game.toolOrders.sword6 = { wood6: 4 };
  game.world.bag[0] = { kind: "wood6", count: 3 };
  const cargo = [[{ kind: "wood6", count: 7 }, { kind: "goldBar", count: 2 }]];
  assert.equal(game.deliverTool("shield6", cargo, "wood6"), "partial");
  assert.deepEqual({ ...game.toolOrders.shield6 }, { wood6: 256, goldBar: 39 });
  assert.equal(game.count("wood6", cargo), 4);
  assert.equal(game.count("goldBar", cargo), 2);
  assert.equal(game.deliverTool("shield6", cargo), "partial");
  assert.equal(game.count("goldBar", cargo), 1);
  assert.equal(game.count("shield6"), 0);
  assert.equal(state.dirhem, 1000);
  assert.equal(game.previewTool("shield6", cargo), "ok");
  assert.equal(game.completeTool("shield6", cargo), "ok");
  assert.equal(game.completeTool("shield6", cargo), "missing");
  assert.equal(state.dirhem, 1000 - game.toolRecipes.shield6.price);
  assert.equal(game.count("shield6"), 1);
  assert.equal(game.toolOrders.shield6, undefined);
  assert.equal(game.toolOrders.sword6.wood6, 4);
});

test("Başarısız kalkan üretimi ve önizleme kayıtlı teslimatları ve envanteri değiştirmez", () => {
  const { game, state } = createGame();
  const { quick, bag } = game.world;
  quick.fill(null);
  bag.fill(null);
  game.toolOrders.shield1 = { wood1: 18 };
  const unchanged = reason => {
    const before = JSON.stringify(state);
    assert.equal(game.previewTool("shield1"), reason);
    assert.equal(game.completeTool("shield1"), reason);
    assert.equal(JSON.stringify(state), before);
  };
  bag[0] = { kind: "wood1", count: 1 };
  unchanged("missing");
  bag[0].count = 3;
  state.dirhem = 4;
  unchanged("money");
  state.dirhem = 5;
  quick.fill({ kind: "food", count: 1 });
  bag.fill({ kind: "food", count: 1 }, 1);
  unchanged("full");
  bag[0].count = 2; // Delivery itself frees the last inventory slot.
  assert.equal(game.previewTool("shield1"), "ok");
  assert.equal(game.completeTool("shield1"), "ok");
  assert.equal(game.count("shield1"), 1);
});

test("Sekiz yay aynı tier parçalarla hazırlanır ve Genel Pazar fiyatı vardır", () => {
  const { game, state } = createGame();
  state.dirhem = 10000;
  for (let tier = 1; tier <= 8; tier++) {
    const bow = tier === 1 ? "bow" : "bow" + tier;
    const parts = ["bowLimbs", "bowGrip", "bowString"].map(part => part + tier);
    const recipe = game.toolRecipes[bow];
    assert.equal(recipe.shop, "fletcher");
    assert.deepEqual(Object.keys(recipe.needs), parts);
    assert.ok(game.items[bow].marketPrice > 0);
    assert.equal(game.toolRecipes[parts[0]].shop, "carpenter");
    assert.equal(game.toolRecipes[parts[1]].shop, "fletcher");
    assert.equal(game.toolRecipes[parts[2]].shop, "fletcher");
    for (const part of parts) {
      assert.ok(readFileSync(join(__dirname, "../assets/image", game.items[part].icon)).length);
      for (const [material, amount] of Object.entries(game.toolRecipes[part].needs)) {
        assert.equal(game.addItem(material, amount), amount);
      }
      assert.equal(game.craftTool(part), "ok");
    }
    const before = game.count(bow);
    assert.equal(game.craftTool(bow), "ok");
    assert.equal(game.count(bow), before + 1);
  }
});

test("Taif kırsalındaki dört bitki yalnızca bıçakla bir kez toplanır ve sapı kalır", () => {
  const { game } = createGame();
  const plants = game.world.nodes.filter(node => game.kinds[node.kind].tool === "knife");
  assert.equal(plants.length, 4);
  assert.equal(new Set(plants.map(plant => plant.kind)).size, 4);
  for (const plant of plants) {
    const def = game.kinds[plant.kind];
    for (const asset of [def.image, def.stump, game.items[def.reward].icon]) {
      const png = readFileSync(join(__dirname, "../assets/image", asset));
      assert.equal(png.toString("ascii", 1, 4), "PNG");
      assert.equal(png[25], 6);
    }
    assert.equal(game.collect(plant, 1000, "axe"), false);
    assert.equal(game.collect(plant, 1000, "pickaxe"), false);
    assert.equal(game.collect(plant, 1000, "sword1"), false);
    assert.equal(game.collect(plant, 1000, "knife1"), true);
    assert.equal(plant.hp, 0);
    assert.equal(game.count(def.reward), 1);
    assert.equal(game.collect(plant, 2000, "knife1"), false);
    game.refill(120000);
    assert.equal(plant.hp, 0);
  }
});

test("Yetenek bildirimi yalnızca sonraki XP eşiği ilk kez geçildiğinde oluşur", () => {
  const { game, events } = createGame();
  game.miningProgress.xp.pickaxe = 199;
  assert.equal(game.collect({ kind: "stone", hp: 2 }, 1000, "pickaxe"), true);
  assert.equal(game.collect({ kind: "stone", hp: 2 }, 2000, "pickaxe"), true);
  const notices = events.filter(event => event.type === "kervanci-skill-ready");
  assert.equal(notices.length, 1);
  assert.equal(notices[0].detail.tool, "pickaxe");
  assert.equal(notices[0].detail.level, 1);
});

test("Biriken XP sonraki ara seviyeye yetiyorsa yükseltmede tekrar bildirilir", () => {
  const { game, events } = createGame();
  game.miningProgress.xp.pickaxe = 600;
  assert.equal(game.upgradeMiningSkill("pickaxe"), "ok");
  assert.equal(game.upgradeMiningSkill("pickaxe"), "ok");
  const notices = events.filter(event => event.type === "kervanci-skill-ready");
  assert.deepEqual(notices.map(event => event.detail.level), [2, 3]);
});

test("Binekler arası aktarım yarım yığını ve hedef ağırlığını korur", () => {
  const { game } = createGame();
  const donkey = [{ kind: "wood", count: 7 }, { kind: "waterskinSmall", count: 1, waterLiters: 3.5 }];
  const horse = [{ kind: "stone", count: 4 }, null, null];
  const source = { group: "mount", index: 0 };
  assert.equal(game.transferMount(source, horse, 1, true, 6000, donkey), true);
  assert.equal(horse[1].count, 2);
  assert.equal(donkey[0].count, 5);
  assert.equal(game.transferMount(source, horse, 1, false, 6000, donkey), false);
  assert.equal(horse[1].count, 2);
  assert.equal(donkey[0].count, 5);
  assert.equal(game.transferMount({ group: "mount", index: 1 }, horse, 2, true, 12000, donkey), true);
  assert.equal(horse[2].waterLiters, 3.5);
  assert.equal(donkey[1], null);
});

test("Kazma kullanımı önceki ustalıkla açılır, XP ilgili kazmaya yazılır", () => {
  const { game, state } = createGame();
  const rock = { kind: "stone", hp: 3 };
  assert.equal(game.skillLevel("pickaxe"), 0);
  assert.equal(game.canUsePickaxe("pickaxe"), true);
  assert.equal(game.craftTool("pickaxe2"), "locked");
  assert.equal(game.collect(rock, 1000, "pickaxe2"), false);
  assert.equal(rock.hp, 3);
  assert.equal(game.upgradeMiningSkill("pickaxe"), "xp");

  game.miningProgress.xp.pickaxe = 1200;
  for (const reduction of [.98, .96, .93, .9, .86, .82]) {
    assert.equal(game.upgradeMiningSkill("pickaxe"), "ok");
    assert.ok(Math.abs(game.miningMultiplier("pickaxe") - reduction) < 1e-9);
  }
  assert.equal(state.dirhem, 850);
  assert.equal(game.miningProgress.xp.pickaxe, 1200);
  assert.equal(game.canUsePickaxe("pickaxe2"), true);
  assert.equal(game.skillLevel("pickaxe2"), 0);
  assert.equal(game.collect(rock, 2000, "pickaxe2"), true);
  assert.equal(game.miningProgress.xp.pickaxe2, 4);
  assert.equal(game.upgradeMiningSkill("pickaxe2"), "xp");
});

test("T1 kişisel, T2 çadır üretimi ve eski siparişlerin iadesi korunur", () => {
  const { game, state } = createGame();
  game.toolOrders.axe2 = { wood: 20, stone: 20, axe: 1 };
  for (const family of ["axe", "pickaxe"]) {
    for (const tier of [1, 2]) {
      const tool = family + (tier === 1 ? "" : tier);
      assert.ok(game.items[tool].marketPrice > 0);
      if (tier === 1) {
        assert.ok(game.selfToolRecipes[tool]);
        assert.equal(game.craftTool(tool), "invalid");
      } else {
        assert.equal(game.toolRecipes[tool].shop, "fieldworkshop");
      }
      for (const kind of [family + "Head" + tier, family + "Handle" + tier])
        assert.equal(game.craftTool(kind), "invalid");
    }
  }
  assert.equal(game.refundTool("axe2"), "ok");
  assert.equal(game.toolOrders.axe2, undefined);
  assert.equal(game.count("wood"), 20);
  assert.equal(state.dirhem, 1000);
});

test("T3–T8 baş ve sapları doğru atölyelerde üretilir ve parçaların görselleri bulunur", () => {
  const { game } = createGame();
  for (const family of ["axe", "pickaxe"]) {
    for (const tier of [3, 4, 5, 6, 7, 8]) {
      const head = family + "Head" + tier;
      const handle = family + "Handle" + tier;
      const assembly = game.toolRecipes[family + tier];
      assert.equal(game.toolRecipes[head].shop, tier >= 7 ? "jeweler" : "blacksmith");
      assert.equal(game.toolRecipes[handle].shop, "carpenter");
      assert.equal(assembly.shop, family === "axe" ? "carpenter" : "miner");
      assert.equal(assembly.needs[head], 1);
      assert.equal(assembly.needs[handle], 1);
      for (const kind of [head, handle]) {
        const png = readFileSync(join(__dirname, "../assets/image", game.items[kind].icon));
        assert.equal(png.toString("ascii", 1, 4), "PNG");
        assert.equal(png[25], 6);
      }
    }
  }
  const cargo = [[{ kind: "bronzeBar", count: 4 }, { kind: "wood3", count: 32 }]];
  assert.equal(game.craftTool("axeHead3", cargo), "ok");
  assert.equal(game.craftTool("axeHandle3", cargo), "ok");
  assert.equal(game.craftTool("axe3", cargo), "ok");
});

test("Bal su ihtiyacını artırır ve süresi dolana kadar yeniden yenemez", () => {
  const { game, state } = createGame();
  game.world.honeySlot = 2;
  assert.equal(game.eatHoney(1000), "thirst");
  state.stats.thirst.current = 30;
  assert.equal(game.eatHoney(1000), "ok");
  assert.equal(state.stats.thirst.current, 10);
  assert.equal(game.world.honeySlot, 1);
  assert.equal(game.axeInterval(1000), 400);
  assert.ok(Math.abs(game.miningMultiplier("pickaxe", 6, 1000) - .656) < 1e-9);
  assert.equal(game.eatHoney(2000), "active");
  assert.equal(game.axeInterval(601000), 500);
  assert.ok(Math.abs(game.miningMultiplier("pickaxe", 6, 601000) - .82) < 1e-9);
});

test("Bal susuzluğu maksimuma bağlı olmadan 20 puan azaltır", () => {
  const { game, state } = createGame();
  game.world.honeySlot = 1;
  state.stats.thirst.max = 150;
  state.stats.thirst.current = 45;
  assert.equal(game.eatHoney(1000), "ok");
  assert.equal(state.stats.thirst.current, 25);
});

test("Yakın maden bulma şansı kazma ve maden derecesi farkına göre düşer", () => {
  const { game } = createGame();
  assert.equal(game.nearbyFindChance("pickaxe4", "iron"), .03);
  assert.equal(game.nearbyFindChance("pickaxe4", "silver"), .02);
  assert.equal(game.nearbyFindChance("pickaxe4", "gold"), .02);
  assert.equal(game.nearbyFindChance("pickaxe4", "agate"), .01);
  assert.equal(game.nearbyFindChance("pickaxe4", "diamond"), .01);
  assert.equal(game.nearbyFindChance("pickaxe4", "wood"), 0);
});

test("Yakın buluntu yalnızca canlı farklı madenden, şans ve kapasite uygunsa verilir", () => {
  const { game } = createGame();
  const source = { kind: "iron", hp: 8, x: 0, y: 0 };
  const diamond = { kind: "diamond", hp: 8, x: 100, y: 0 };
  game.world.nodes.splice(0, game.world.nodes.length, source, diamond,
    { kind: "gold", hp: 0, x: 10, y: 0 }, { kind: "silver", hp: 8, x: 500, y: 0 });
  assert.equal(game.tryNearbyFind(source, "pickaxe4", [], () => .01), null);
  const result = game.tryNearbyFind(source, "pickaxe4", [], () => 0);
  assert.equal(result.kind, "diamond");
  assert.equal(result.xp, 45);
  assert.equal(game.count("diamond"), 1);
  assert.equal(game.miningProgress.xp.pickaxe4, 45);
  assert.equal(diamond.hp, 8);
});

test("Yakın buluntu mesafesi oyuncudan değil kazılan öbekten ölçülür", () => {
  const { game } = createGame();
  const source = { kind: "stone", hp: 8, x: 100, y: 100 };
  const neighbor = { kind: "lead", hp: 8, x: 250, y: 100 };
  game.world.nodes.splice(0, game.world.nodes.length, source, neighbor);
  assert.equal(game.tryNearbyFind(source, "pickaxe", [], () => 0).kind, "lead");
  neighbor.x = 251;
  assert.equal(game.tryNearbyFind(source, "pickaxe", [], () => 0), null);
});

test("Z yuvası tek tür kabul eder ve biber hareket hızını 20 saniye artırır", () => {
  const { game } = createGame();
  game.world.honeySlot = 2;
  assert.equal(game.canLoadZ("honey"), true);
  assert.equal(game.canLoadZ("chili"), false);
  game.world.honeySlot = 0;
  assert.equal(game.canLoadZ("chili"), true);
  assert.equal(game.canLoadZ("wood"), false);
  game.world.zSlotKind = "chili";
  game.world.honeySlot = 5;
  assert.equal(game.canLoadZ("chili"), false);
  assert.equal(game.useZItem(1000), "ok");
  assert.equal(game.world.honeySlot, 4);
  assert.equal(game.movementSupplyMultiplier(20999), 1.25);
  assert.equal(game.useZItem(20999), "active");
  assert.equal(game.movementSupplyMultiplier(21000), 1);
  assert.equal(game.useZItem(21000), "ok");
  assert.equal(game.world.honeySlot, 3);
});

test("Z yuvası çantaya sürüklenir ve bal ile biber kayıpsız değiştirilir", () => {
  const { game } = createGame();
  const { world } = game;
  world.honeySlot = 3;
  world.zSlotKind = "honey";
  world.bag[0] = { kind: "chili", count: 2 };
  const initialWeight = game.weight();
  assert.equal(game.loadZ({ group: "bag", index: 0 }), true);
  assert.equal(world.zSlotKind, "chili");
  assert.equal(world.honeySlot, 2);
  assert.equal(game.count("honey"), 3);
  assert.equal(game.weight(), initialWeight);
  assert.equal(game.unloadZ({ group: "bag", index: 1 }), true);
  assert.equal(world.bag[1].kind, "chili");
  assert.equal(world.bag[1].count, 2);
  assert.equal(world.honeySlot, 0);
  assert.equal(game.weight(), initialWeight);
});

test("Z değişimi için yer yoksa envanter korunur", () => {
  const { game } = createGame();
  const { world } = game;
  world.quick.fill({ kind: "wood", count: 1 });
  world.bag.fill({ kind: "wood", count: 1 });
  world.bag[0] = { kind: "chili", count: 10 };
  world.honeySlot = 5;
  world.zSlotKind = "honey";
  assert.equal(game.loadZ({ group: "bag", index: 0 }), false);
  assert.equal(world.bag[0].count, 10);
  assert.equal(world.honeySlot, 5);
  assert.equal(world.zSlotKind, "honey");
});
