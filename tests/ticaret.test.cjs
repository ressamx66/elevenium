const { test } = require("node:test");
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { join } = require("node:path");
const { runInNewContext } = require("node:vm");

function setup() {
  const element = () => ({
    dataset: {}, style: {}, append() {}, before() {}, after() {}, addEventListener() {}, setAttribute() {}
  });
  const state = { day: 1, minute: 360, dirhem: 100 };
  let saved;
  const save = () => { saved = JSON.parse(JSON.stringify(state)); };
  const window = { KervanciSave: { state, save }, dispatchEvent() {} };
  const document = { getElementById: element, createElement: element };
  for (const name of ["taif", "kaynak", "gezgin-kervan", "ticaret"]) {
    runInNewContext(readFileSync(join(__dirname, "../src/games/kervanci/" + name + ".js"), "utf8"),
      { window, document, Event, CustomEvent });
  }
  const harvest = window.KervanciKaynak;
  const cargo = [[], []];
  const market = window.KervanciTrade.create({ state, save, harvest, getCargo: () => cargo });
  return { market, state, harvest, world: state.world, cargo, saved: () => saved };
}

test("Toplu alış envanteri, kaydı, stoğu ve dirhemi birlikte günceller", () => {
  const { market, state, harvest, world, saved } = setup();
  const arrows = harvest.count("arrow");
  const weight = harvest.weight();
  assert.equal(market.transact("buy", "arrow", 14), true);
  assert.equal(harvest.count("arrow"), arrows + 14);
  assert.equal(harvest.weight(), weight + 420);
  assert.equal(world.travelerStock.arrow, 6);
  assert.equal(state.dirhem, 86);
  assert.equal(saved().dirhem, 86);
  assert.equal(saved().world.travelerStock.arrow, 6);
  assert.equal(market.transact("buy", "arrow", 7), false);
  assert.equal(market.transact("buy", "arrow", 6), true);
  assert.equal(market.transact("buy", "arrow", 1), false);
  assert.equal(state.dirhem, 80);
});

test("Yetersiz dirhem, geçersiz miktar ve bilinmeyen ürün işlem oluşturmaz", () => {
  const { market, state, world } = setup();
  state.dirhem = 5;
  const before = JSON.stringify(state);
  assert.equal(market.quote("buy", "arrow").max, 5);
  assert.equal(market.transact("buy", "honey", 1), false);
  for (const amount of [6, 0, -1, 1.5, NaN, "2"]) assert.equal(market.transact("buy", "arrow", amount), false);
  assert.equal(market.transact("sell", "bow", 1), false);
  assert.equal(market.transact("buy", "wood", 1), false);
  assert.equal(world.travelerStock.honey, 2);
  assert.equal(JSON.stringify(state), before);
});

test("Çanta ağırlığı, Z yuvası ve dolu yığınlar alımı sınırlar", () => {
  const { market, harvest, world, state } = setup();
  world.quick.fill(null);
  world.bag[0] = { kind: "wood", count: 49 };
  world.honeySlot = 3;
  assert.equal(market.quote("buy", "arrow").max, 8);
  assert.equal(market.transact("buy", "arrow", 9), false);
  assert.equal(market.transact("buy", "honey", 1), true);
  assert.equal(harvest.weight(), 50000);
  assert.equal(market.transact("buy", "arrow", 1), false);
  world.honeySlot = 0;
  world.quick.fill({ kind: "food", count: 1 });
  world.bag.fill({ kind: "food", count: 1 });
  assert.equal(market.transact("buy", "chili", 1), false);
  assert.equal(world.travelerStock.chili, 2);
  world.bag[3] = { kind: "arrow", count: 99 };
  assert.equal(market.quote("buy", "arrow").max, 1);
  assert.equal(market.transact("buy", "arrow", 1), true);
  assert.equal(world.bag[3].count, 100);
  assert.equal(state.dirhem, 79);
});

test("Satış çantadan ve bineklerden sırayla düşer, günlük limiti aşmaz", () => {
  const { market, harvest, world, cargo, state } = setup();
  world.bag[0] = { kind: "copper", count: 2 };
  cargo[0].push({ kind: "copper", count: 3 });
  cargo[1].push({ kind: "copper", count: 9 });
  assert.equal(market.quote("sell", "copper").max, 10);
  assert.equal(market.transact("sell", "copper", 7), true);
  assert.equal(world.bag[0], null);
  assert.equal(cargo[0][0], null);
  assert.equal(cargo[1][0].count, 7);
  assert.equal(state.dirhem, 121);
  assert.equal(market.transact("sell", "copper", 4), false);
  assert.equal(market.transact("sell", "copper", 3), true);
  assert.equal(market.quote("sell", "copper").max, 0);
  assert.equal(harvest.count("copper", cargo), 4);
  assert.equal(state.dirhem, 130);
});

test("Alım limiti ve mal stoğu sabah namazında birlikte yenilenir", () => {
  const { market, world, state } = setup();
  world.bag[0] = { kind: "tin", count: 5 };
  assert.equal(market.transact("sell", "tin", 6), false);
  assert.equal(market.transact("sell", "tin", 3), true);
  assert.equal(market.quote("sell", "tin").remaining, 12);
  assert.equal(market.transact("buy", "chili", 2), true);
  state.day++;
  state.minute = 0;
  assert.equal(market.refresh(), false);
  assert.equal(market.quote("sell", "tin").remaining, 12);
  assert.equal(market.quote("buy", "chili").stock, 0);
  assert.equal(market.transact("sell", "tin", 1), true);
  state.minute = 299;
  assert.equal(market.refresh(), false);
  state.minute = 300;
  assert.equal(market.refresh(), true);
  assert.equal(market.quote("buy", "chili").stock, 2);
  assert.equal(market.quote("sell", "tin").remaining, 15);
  assert.equal(state.dirhem, 68);
});
