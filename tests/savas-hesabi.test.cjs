"use strict";

const { test } = require("node:test");
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { join } = require("node:path");
const { runInNewContext } = require("node:vm");

const read = name => readFileSync(join(__dirname, "../src/games/kervanci", name + ".js"), "utf8");
const engine = read("kervanci");
const close = (actual, expected) => assert.ok(Math.abs(actual - expected) < 1e-8, `${actual} != ${expected}`);
const element = () => ({ dataset: {}, style: {}, append() {}, before() {}, after() {}, addEventListener() {}, setAttribute() {} });

function fixture() {
  const window = { dispatchEvent() {} };
  const context = { window, Event, CustomEvent, document: { getElementById: element, createElement: element } };
  for (const name of ["ibadet", "savas-hesabi", "taif"]) runInNewContext(read(name), context);
  const storage = { getItem: () => storage.raw, setItem: (_, value) => { storage.raw = value; } };
  const book = window.KervanciIbadet.create(storage);
  window.KervanciSave = book;
  runInNewContext(read("kaynak"), context);
  return { ...context, book, storage, state: book.state, harvest: window.KervanciKaynak, combat: window.KervanciSavasHesabi };
}

test("Beş barın sınırı 1000, özel yetenekler ilgili sınırı yükseltir", () => {
  const { window, state, book, storage, combat } = fixture();
  const { statLimit, create } = window.KervanciIbadet;
  state.statLimitBonuses = {};
  for (const key of Object.keys(state.stats)) {
    state.stats[key] = { current: 1000, max: 1000 };
    assert.equal(statLimit(state, key), 1000);
    assert.equal(book.preview(key).max, 1000);
    state.statLimitBonuses[key] = { first: 20, second: 30, invalid: -5 };
    assert.equal(statLimit(state, key), 1050);
    Object.assign(state.stats[key], book.preview(key));
  }
  book.save();
  const loaded = create(storage).state;
  for (const stat of Object.values(loaded.stats)) {
    assert.equal(stat.max, 1001);
    assert.equal(stat.current, 1001);
  }
  close(combat.attackDamage(12, 1001, null, loaded), 12 * (1 + 1001 / 600));
  close(combat.afterArmor(60, "sword", { slashArmor: 8 }, 1001, 100, loaded), 60 - 8 * (1 + 1001 / 600));
});

// Execute the actual game functions with rendering, audio and input replaced
// by fixtures. This catches regressions at the point attacks converge.
function bind(context, names) {
  const functions = names.map(name => {
    const start = engine.indexOf("  function " + name + "(");
    assert.ok(start >= 0, name);
    return engine.slice(start, engine.indexOf("\n  }", start) + 4);
  });
  return runInNewContext(functions.join("\n") + "\n({" + names.join(",") + "})", context);
}

test("T1 ve T8, dört güç noktası, kesici ve delici kalkan zırhı", () => {
  const { combat, harvest } = fixture();
  for (const strength of [50, 200, 500, 1000]) {
    const multiplier = 1 + strength / 600;
    close(combat.strengthMultiplier(strength), multiplier);
    for (const weaponTier of [1, 8]) for (const shieldTier of [1, 8]) {
      for (const [kind, base, piercing] of [["sword",12,false],["spear",8,true],["knife",6,false],["bow",4,true]]) {
        const item = harvest.items[harvest.combatTierItem(kind, weaponTier)];
        close(item.damage, base * 1.18 ** (weaponTier - 1));
        const raw = combat.attackDamage(item.damage, strength);
        close(raw, Math.min(100, item.damage * multiplier));
        const shield = harvest.items["shield" + shieldTier];
        assert.equal(shield.slashArmor, shieldTier * 2);
        assert.equal(shield.pierceArmor, shieldTier);
        close(harvest.damageAfterArmor(raw, kind, shieldTier, Infinity, strength),
          Math.max(1, raw - shieldTier * (piercing ? 1 : 2) * multiplier));
      }
    }
  }
});

test("Dinamik tavan yalnızca saldırıya uygulanır, bonuslar kaynak bazında toplanır", () => {
  const { combat } = fixture();
  const bonuses = { stone: 10, quest: 20, wrong: -50, broken: Infinity };
  assert.equal(combat.currentMaxDamage(bonuses), 130);
  bonuses.stone = 30;
  assert.equal(combat.currentMaxDamage(bonuses), 150);
  assert.equal(combat.attackDamage(95, 1000), 100);
  assert.equal(combat.attackDamage(95, 1000, bonuses), 150);
  close(combat.afterArmor(150, "sword", { slashArmor: 16 }, 1000), 150 - 16 * (1 + 1000/600));
  assert.equal(combat.afterArmor(12, "arrow", { pierceArmor: 8 }, 1000, 3), 9);
  assert.equal(combat.afterArmor(0, "arrow", { pierceArmor: 8 }, 1000), 0);
});

test("Eski kayıt korunur, namaz ve bonus seçilen statın değerini ve kapasitesini +1 yapar", () => {
  const { window, book, state, storage } = fixture();
  assert.equal(state.stats.strength.current, 50);
  state.stats.strength = { current: 50, max: 190 };
  state.stats.health = { current: 47, max: 52 };
  state.daily.progress = window.KervanciIbadet.prayers.map(p => p.parts.length);
  state.daily.rewards = [true, true, true, false, true];
  book.save();
  const loaded = window.KervanciIbadet.create(storage);
  assert.equal(loaded.state.stats.strength.max, 190);
  assert.equal(loaded.state.stats.strength.current, 50);
  assert.ok(loaded.claim(3, "strength"));
  assert.equal(loaded.claim(3, "strength"), false);
  assert.ok(loaded.claim("bonus", "strength"));
  assert.equal(loaded.state.stats.strength.current, 52);
  assert.equal(loaded.state.stats.strength.max, 192);
  assert.equal(loaded.state.stats.health.current, 47);
  assert.equal(loaded.state.stats.health.max, 52);
  loaded.state.stats.strength = { current: 998, max: 999 };
  loaded.state.daily.rewards[3] = false;
  assert.ok(loaded.claim(3, "strength"));
  assert.equal(loaded.state.stats.strength.current, 999);
  assert.equal(loaded.state.stats.strength.max, 1000);
  loaded.state.daily.rewards[3] = false;
  assert.ok(loaded.claim(3, "strength"));
  assert.equal(loaded.state.stats.strength.current, 1000);
  assert.equal(loaded.state.stats.strength.max, 1000);
  loaded.state.stats.strength = { current: 0, max: 1001 };
  loaded.save();
  const corrected = window.KervanciIbadet.create(storage);
  assert.equal(corrected.state.stats.strength.current, 50);
  assert.equal(corrected.state.stats.strength.max, 1000);
});

test("Yakın vuruş, mızrak saplama, ok, fırlatma ve özel vuruş aynı hesabı bir kez kullanır", () => {
  const context = fixture();
  const { state, harvest } = context;
  const target = { x: 15, y: 0, radius: 5, hp: 500, strength: 200 };
  const path = { distance: 20, stop: 1, blocked: false, dx: 20, dy: 0 };
  const xp = [];
  harvest.awardCombatXp = (weapon, amount, tier) => xp.push({ weapon, amount, tier });
  Object.assign(context, { target, world: harvest.world, player: {x:0,y:0}, meleeReach: {sword:40,spear:58},
    city: {}, arrows: [], thrownSpears: [], arrowDrops: { drop() {} }, arrowSpeed: 300,
    combatTargets: [target], wildlife: [target], targetVisible: () => true,
    attachWildlifeArrow() {}, herds: null, localHerd: null, deer: {}, fox: {}, pars: {}, lion: {},
    spearImpact: null, swordImpact: null, arrowImpact: null, bowRelease: null, rain: {}, save() {}, playOneShot() {},
    bowAim: () => ({x:0,y:0,angle:0}), bowStringX: () => 0, arrowLength: 15,
    selectedCharacter: "default", special: { start() {} }, rainWear: null,
    modalOpen: () => false, changing: false, swordArcContains: () => true,
    firstEnemyContact: () => ({ target, distance: 10 }), firstResourceContact: () => Infinity,
    firstArrowEnemyContact: () => ({ target, distance: 10 }),
    actionClips: { spear: { contactPhase: .5 } }, spearPose: () => ({x:0,y:0,angle:0}),
    selectedItem: () => context.swingItem,
    equipment: { sword: { specialMultiplier: 2 }, spear: { specialMultiplier: 2.5, chargedMultiplier: 2 }, bow: {} },
    bowTrajectory: { point: (_,t) => ({x:20*t,y:0,groundY:0,angle:0}), damageMultiplier: () => .75 }
  });
  harvest.consume = () => true;
  harvest.render = () => {};
  harvest.wearRecord = () => ({remaining:20,weaponTier:1});
  harvest.wearEquipment = () => {};
  harvest.spendWear = () => {};
  const flow = bind(context, ["strikeTarget", "thrustEnemy", "hitWithWeapon", "hitCombatTarget",
    "applyCombatDamage", "specialDamage", "looseArrow", "updateArrows", "hitRainArea", "wildlifeAirborne"]);
  context.rain.release = (now, _, damage) => flow.hitRainArea(target, 20, damage, now);
  for (const strength of [50,200,500,1000]) {
    state.stats.strength.current = strength;
    const multiplier = 1 + strength / 600;
    const hit = (amount, invoke) => {
      target.hp = 500;
      invoke();
      close(500 - target.hp, Math.min(100, amount * multiplier));
      close(xp.at(-1).amount, amount);
    };
    for (const kind of ["sword", "knife", "axe", "pickaxe"]) {
      context.swingItem = harvest.combatTierItem(kind, 1);
      hit(harvest.items[context.swingItem].damage, () => flow.strikeTarget(target, 1));
    }
    context.swingItem = "spear";
    hit(8, () => flow.thrustEnemy(1));
    hit(16, () => {
      context.arrows.push({ path, progress: 0, spear:true, stack:{kind:"spear"}, damage:8 });
      flow.updateArrows(.1, 1);
    });
    context.swingItem = "bow";
    hit(3, () => { flow.looseArrow(1, path); flow.updateArrows(.1, 1); });
    for (const [kind, amount] of [["sword",24],["spear",20]]) {
      context.swingItem = kind;
      hit(amount, () => flow.hitWithWeapon(target, kind, 1, null, flow.specialDamage(kind)));
    }
    context.swingItem = "bow";
    context.rain.pending = true;
    hit(4, () => flow.looseArrow(1));
    context.rain.pending = false;
  }
  target.hp = 500;
  target.shieldTier = 8;
  context.world.maxDamageBonuses = { stone: 20 };
  flow.hitCombatTarget(target, "sword", 1, null, 60);
  close(500 - target.hp, 120 - 16 * (1 + 200/600));
  close(xp.at(-1).amount, 44);
});

test("Düşman ham hasarı kendi gücünü, oyuncu kalkanı savunanın gücünü kullanır", () => {
  const context = fixture();
  const { state, harvest } = context;
  Object.assign(context, { defense:{damage:n=>n}, save() {}, playOneShot() {}, playerDamage:null, banditHit:null, playerHitAt:0 });
  const flow = bind(context, ["damagePlayer"]);
  for (const strength of [50,200,500,1000]) {
    state.stats.strength.current = strength;
    for (const tier of [1,8]) for (const weaponType of ["sword","spear"]) {
      state.world.quick[1] = {kind:"shield"+tier,count:1};
      state.stats.health.current = 1000;
      flow.damagePlayer(1, 50, {type:"enemy",attacker:{strength:500,weaponType}});
      const armor = tier * (weaponType === "sword" ? 2 : 1) * (1 + strength/600);
      close(state.stats.health.current, Math.round((1000 - (50 * (1 + 500/600) - armor))*100)/100);
    }
  }
});
