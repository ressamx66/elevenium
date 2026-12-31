const { test } = require("node:test");
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { join } = require("node:path");
const { runInNewContext } = require("node:vm");

const window = {};
for (const name of ["yaban-hayati", "bolge-ayarlari", "arazi", "yol-uretimi", "bolge-uretimi", "suruler"]) {
  runInNewContext(readFileSync(join(__dirname, "../src/games/kervanci", name + ".js"), "utf8"), { window, Math }, { filename: name });
}
const { KervanciRegionGenerator: generator, KervanciRegionConfig: config, KervanciHerds, KervanciFauna: fauna } = window;
function spawn(type, x, y, herd = type, tier = fauna.species[type].tier) {
  const def = fauna.species[type];
  return { type, x, y, herd, tier, species: def.name, group: def.group };
}

function simulate(population, options = {}) {
  const map = { width: 1700, height: 1200, seed: 721, population, terrain: { relief: [], water: options.water || [] } };
  const player = { x: 1300, y: 700, radius: 14, hp: 100 };
  const loot = {};
  const herds = KervanciHerds.create(map, {
    blocked: options.blocked || (() => false),
    inView: options.inView,
    damagePlayer(damage) { player.hp -= damage; },
    collect(kind, count) { loot[kind] = (loot[kind] || 0) + count; return count; }
  });
  let now = 0;
  function step(seconds, minute = 720) {
    for (let n = 0; n < Math.round(seconds * 20); n++) herds.update(.05, now += 50, player, minute);
  }
  return { map, player, herds, animals: herds.animals, step, loot };
}

test("Popülasyon planı bireyleri yaşam alanına, Tier tavanına ve sürü kapasitesine göre dağıtır", () => {
  const options = { width: 1600, height: 1200, tier: 6, biome: "mountain", seed: 23,
    density: { trees: 0, rocks: 0, ores: 0, shrubs: 0, bandits: 0, herbivores: 100, predators: 100 } };
  const plan = generator.generate(options, { grades: {} });
  assert.deepEqual(plan.population, generator.generate(options, { grades: {} }).population);
  assert.equal(new Set(plan.population.map(a => a.id)).size, plan.population.length);
  for (const a of plan.population) {
    const def = fauna.species[a.type];
    assert.ok(a.tier <= 6 && a.tier >= def.tier);
    assert.ok(plan.population.filter(b => b.type === a.type).length <= def.max);
    const herd = plan.population.filter(b => b.herd === a.herd);
    assert.ok(herd.length <= def.herd);
    assert.ok(herd.every(b => b.type === a.type && Math.hypot(b.x - herd[0].x, b.y - herd[0].y) <= 170));
  }
  assert.ok(plan.population.filter(a => a.type === "wolf").length >= 2);
  assert.ok(plan.population.filter(a => a.type === "ibex").length >= 2);
  assert.equal(Object.keys(fauna.species).length, 20);
  assert.equal(fauna.species.stork.name, "Leylek");
  assert.equal(fauna.species.crow.name, "Karga");
  assert.equal(fauna.species.hawk.name, "Kızıl şahin");
  assert.equal(fauna.species.hawk.group, "predators");
  assert.equal(fauna.species.oriole.name, "Sarıasma");
  assert.equal(fauna.species.kingfisher.name, "Yalıçapkını");
  assert.equal(fauna.species.lark.name, "Çöl toygarı");
  assert.ok(fauna.profiles.desert[0].includes("lark"));
  assert.equal(fauna.species.quail.name, "Bıldırcın");
  assert.equal(fauna.species.partridge.name, "Keklik");
  assert.ok(fauna.profiles.desert[0].includes("quail"));
  assert.ok(fauna.profiles.desert[0].includes("partridge"));
  assert.ok(fauna.profiles.farms[0].includes("crow"));
  assert.ok(config.profileDensity("sidr", 8).predators > config.profileDensity("sidr", 1).predators);
  assert.equal(config.settings({ tier: 8, density: { predators: 0 } }).density.predators, 0);
  assert.throws(() => config.settings({ tier: 1, predatorsType: "lion" }));
  const { animals: [low, high] } = simulate([spawn("wolf", 200, 200, "a", 2), spawn("wolf", 900, 500, "b", 8)]);
  assert.ok(high.maxHp > low.maxHp && high.damage > low.damage && high.sight > low.sight);
});

test("Kargalar leyleklerle aynı yükseklikte uçar ve kendi küçük sürülerinde gezinir", () => {
  const { animals: [crow], step } = simulate([spawn("crow", 600, 500)]);
  assert.equal(crow.bodyHeight, 224);
  assert.equal(crow.def.loot.featherCrow, 1);
  step(.15);
  assert.equal(crow.state, "roam");
  const start = { x: crow.x, y: crow.y };
  step(.35);
  assert.ok(Math.hypot(crow.x - start.x, crow.y - start.y) > 0);
});

test("Kızıl şahinin süzülme kareleri uzar, diğer kareler normal hızda ilerler", () => {
  const { animals: [hawk], step } = simulate([spawn("hawk", 600, 500)]);
  assert.equal(hawk.bodyHeight, 224);
  assert.equal(hawk.def.loot.featherHawk, 2);
  step(.15);
  assert.equal(hawk.state, "roam");
  const start = { x: hawk.x, y: hawk.y };
  step(.35);
  assert.ok(Math.hypot(hawk.x - start.x, hawk.y - start.y) > 0);
  hawk.flightFrame = 30; // Frame 31 in the source, one of the two glide poses.
  hawk.flightElapsed = 0;
  step(.25);
  assert.equal(hawk.flightFrame, 30);
  step(.1);
  assert.equal(hawk.flightFrame, 31);
  hawk.flightElapsed = 0;
  step(.3);
  assert.equal(hawk.flightFrame, 31);
  step(.1);
  assert.equal(hawk.flightFrame, 32);
  hawk.flightElapsed = 0;
  step(.15);
  assert.ok(hawk.flightFrame > 32 && hawk.flightFrame < 36);
});

test("Çöl toygarı 10 karelik döngüyle uçar ve devriye gezer", () => {
  const { animals: [lark], step } = simulate([spawn("lark", 600, 500)]);
  assert.equal(lark.bodyHeight, 176);
  step(.15);
  assert.equal(lark.state, "roam");
  const start = { x: lark.x, y: lark.y };
  step(.35);
  assert.ok(Math.hypot(lark.x - start.x, lark.y - start.y) > 0);
  lark.flightFrame = 9;
  lark.flightElapsed = 50;
  step(.05);
  assert.equal(lark.flightFrame, 0);
});

test("Sarıasma ve yalıçapkını 16 karelik döngüyle havada devriye gezer", () => {
  const sim = simulate([spawn("oriole", 600, 500), spawn("kingfisher", 900, 500)]);
  for (const bird of sim.animals) {
    assert.equal(bird.bodyHeight, 150);
    assert.equal(bird.def.loot[bird.type === "oriole" ? "featherOriole" : "featherKingfisher"], 1);
    sim.step(.15);
    assert.equal(bird.state, "roam");
    const start = { x: bird.x, y: bird.y };
    sim.step(.35);
    assert.ok(Math.hypot(bird.x - start.x, bird.y - start.y) > 0);
    bird.flightFrame = 15;
    bird.flightElapsed = 0;
    sim.step(.05);
    assert.equal(bird.flightFrame, 0);
    sim.step(.04);
    assert.equal(bird.flightFrame, 1);
  }
});

test("Bıldırcın yerde yürür, keklik kısa uçuşlarla tekrar yürümeye döner", () => {
  const sim = simulate([spawn("quail", 600, 500), spawn("partridge", 900, 500)]);
  const quail = sim.animals[0], partridge = sim.animals[1];
  let sawFlight = false, sawWalk = false, lastState = "";
  for (let i = 0; i < 300; i++) {
    sim.step(.05);
    assert.notEqual(quail.state, "flight");
    if (partridge.state === "flight") sawFlight = true;
    if (sawFlight && partridge.state === "roam") sawWalk = true;
    if (partridge.state === "flight") assert.equal(partridge.pose, "fly");
    lastState = partridge.state;
  }
  assert.ok(sawFlight, `Keklik uçuşuna geçemedi, son durum ${lastState}`);
  assert.ok(sawWalk, "Keklik uçuş sonrası yürüyüşe dönmedi");
});

test("Kızıl şahin son kareyi süzülürken tutar ve ekran dışındayken döngüyü yeniler", () => {
  const { animals: [hawk], herds, step } = simulate([spawn("hawk", 600, 500)], { inView: () => false });
  hawk.flightFrame = 63;
  hawk.flightEndAt = herds.time;
  step(1.1);
  assert.equal(hawk.flightFrame, 63);
  step(.2);
  assert.equal(hawk.flightFrame, 1);
  assert.equal(hawk.flightEndAt, null);
});

test("Sürü tehlikeyi paylaşır, uzaklaşınca geri toplanır ve gece dinlenir", () => {
  const { animals, player, step } = simulate([spawn("gazelle", 400, 400), spawn("gazelle", 530, 400)]);
  Object.assign(player, { x: 320, y: 400 });
  step(.6);
  assert.ok(animals.every(a => a.state === "flee" && a.x > a.home.x));
  player.x = 1500;
  step(3);
  animals[1].x = animals[0].x + 250;
  step(.35);
  assert.equal(animals[1].state, "return");
  step(7, 1260);
  assert.ok(animals.some(a => a.state === "rest"));
});

test("Su arayan otçul kıyıya ulaşır ama suya girmez", () => {
  const water = [{ x: 420, y: 460, radius: 50, points: [[390, 430], [450, 430], [450, 490], [390, 490]] }];
  const { animals: [a], step } = simulate([spawn("ibex", 240, 460)], { water });
  a.thirstyAt = 0;
  step(.35);
  assert.equal(a.state, "drink");
  step(3);
  assert.equal(a.state, "rest");
  assert.ok(a.x < 390 - a.radius && a.x > 340);
});

test("Kurtlar gece sürü halinde kovalar. Duraklamada zaman, konum ve saldırı değişmez", () => {
  const { animals, step, herds, player } = simulate([spawn("wolf", 550, 450), spawn("wolf", 620, 450)]);
  Object.assign(player, { x: 455, y: 450 });
  step(3.4, 1260);
  assert.ok(animals.some(a => a.state === "chase" || a.state === "attack"));
  const before = [herds.time, animals[0].x, player.hp];
  herds.update(0, 9999999, player, 1260);
  assert.deepEqual([herds.time, animals[0].x, player.hp], before);
  step(2, 1260);
  assert.ok(player.hp < 100);
  herds.resetAggro();
  const health = player.hp;
  step(3, 1260);
  assert.equal(player.hp, health);
});

test("Yırtıcı hayvanın avı oyuncuya ganimet vermez, oyuncunun avı yalnızca bir kez toplanır", () => {
  const pack = simulate([spawn("leopard", 250, 300), spawn("rabbit", 283, 300)]);
  pack.step(.9);
  assert.equal(pack.animals[1].hp, 0);
  assert.equal(pack.animals[1].drops, null);
  const { player, herds, step, loot, animals: [a], map } = simulate([spawn("deer", 450, 450)]);
  Object.assign(player, { x: 475, y: 450 });
  assert.equal(herds.hit(a, 1, "arrow", 0), true);
  assert.equal(a.hp, a.maxHp - 1);
  assert.equal(herds.hit(a, 90, "spear", 1), true);
  assert.equal(herds.hit(a, 1, "arrow", 2), false);
  a.attachedArrows.push({});
  step(3);
  assert.deepEqual(loot, { gameMeat: 3, hide: 1 });
  step(62);
  assert.equal(a.hp, 0);
  assert.deepEqual(loot, { gameMeat: 3, hide: 1 });
  player.x = 1100;
  step(.1);
  assert.equal(a.hp, a.maxHp);
  assert.equal(a.attachedArrows.length, 0);
  assert.equal(map.population[0].hp, undefined);
});

test("Kayalık ve ağaç çarpışmaları kovalamayı ve yakın saldırıyı sınırlar", () => {
  const { animals: [a], player, step } = simulate([spawn("leopard", 350, 400)],
    { blocked: (x, y, r) => Math.abs(x - 380) <= r + 2 });
  Object.assign(player, { x: 402, y: 400 });
  for (let i = 0; i < 100; i++) {
    step(.1);
    assert.ok(a.x < 380 - a.radius);
  }
  assert.equal(player.hp, 100);
});

test("Hasar zamanı bir sonraki çizim zamanının önündeyse ilk düşüş karesi kullanılır", () => {
  const browser = {};
  for (const name of ["pars-animasyonu", "tilki-animasyonu", "aslan-govde"]) {
    runInNewContext(readFileSync(join(__dirname, "../src/games/kervanci", name + ".js"), "utf8"), { window: browser });
  }
  const home = { x: 400, y: 300 };
  const leopard = browser.KervanciParsAnimation.createPars(home, () => true);
  const lion = browser.KervanciParsAnimation.createPars(home, () => true, () => [], { torso: browser.KervanciLionTorso });
  const fox = browser.KervanciFoxAnimation.createFox(home, () => true);
  for (const a of [fox, leopard, lion]) {
    a.hp = 0;
    a.deadAt = 400;
    for (let row = 0; row < 8; row++) {
      a.row = row;
      assert.equal(a.frame(390).col, 0);
      assert.ok(Number.isFinite(a.frame(900).x));
      assert.equal(a.frame(2100).grounded, true);
    }
  }
});
