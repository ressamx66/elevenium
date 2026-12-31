"use strict";

(() => {
  const { state, save } = window.KervanciSave;
  const settings = { capacityGrams: 50000, stack: 100, interval: 500, respawnMs: 60000, reach: 42, swingMs: 260, shakeMs: 220 };
  const treeSettings = {
    hits: 40, beforeFallMs: 3480, fallMs: 9504, respawnMs: 60000, dropMs: 120000, fadeMs: 200
  };
  // Pairs of wood rewards during cutting and after the fall, indexed by tier advantage.
  const treeCutRewards = [[1, 3], [2, 5], [3, 7], [3, 9], [4, 11], [4, 13], [5, 15], [5, 20]];
  const assetRoot = "../../../assets/image/";
  const items = {
    honey: { name: "Petek bal", grams: 250, icon: "uretim/bal_petek.png" },
    chili: { name: "Acı biber", grams: 100, icon: "uretim/biber_aci.png" },
    miningOutfit: { name: "Madenci kıyafeti", grams: 1500, icon: "madenci-kiyafeti.svg", price: 150 },
    waterskinSmall: { name: "Küçük kırba", grams: 5500, icon: "ekipman/kirba_5.png", liters: 5, price: 5 },
    waterskinMedium: { name: "Orta kırba", grams: 10500, icon: "ekipman/kirba_10.png", liters: 10, price: 20 },
    waterskinLarge: { name: "Büyük kırba", grams: 25500, icon: "ekipman/kirba_25.png", liters: 25, price: 200 },
    sword: { name: "Demir kılıç", grams: 1200, icon: "silah/sword-demir_01.png" },
    bow: { name: "Ahşap yay", grams: 800, icon: "silah/yays/T1-yay-ahsap.png", tool: "bow", bowTier: 1 },
    arrow: { name: "Ahşap ok", grams: 30, icon: "silah/ok-ahsap.png" },
    spear: { name: "Ahşap mızrak", grams: 1100, icon: "silah/mizrak-ahsap.png" },
    lasso: { name: "Kement", weapon: "lasso", grams: 500, icon: "davranis/kement/kement.png" },
    wood: { name: "Odun", grams: 1000, icon: "kaynak/odun.png" },
    food: { name: "Berry", grams: 100, icon: "kaynak/berry.png" }
  };
  const birdFeathers = [
    ["featherQuail", "Bıldırcın", "bildircin"],
    ["featherLark", "Çöl toygarı", "col-toygari"],
    ["featherPartridge", "Keklik", "keklik"],
    ["featherCrow", "Karga", "karga"],
    ["featherStork", "Leylek", "leylek"],
    ["featherOriole", "Sarıasma", "sariasma"],
    ["featherHawk", "Kızıl şahin", "kizil-sahin"],
    ["featherKingfisher", "Yalıçapkını", "yalicapkini"]
  ];
  birdFeathers.forEach(([id, name, file], index) => {
    const tier = index + 1;
    items[id] = { name: name + " teleği", tier, grams: 15,
      icon: "kaynak/kus_tuyler/T" + tier + "-" + file + ".png" };
  });
  const bowMaterials = [
    ["Taş", "stone"], ["Tunç", "tunc"], ["Demir", "demir"], ["Gümüş", "gumus"],
    ["Altın", "gold"], ["Akik", "akik"], ["Elmas", "dia"]
  ];
  for (const [index, [material, file]] of bowMaterials.entries()) {
    const tier = index + 2;
    items["bow" + tier] = {
      name: material + " yay", grams: items.bow.grams, tool: "bow", bowTier: tier,
      icon: "silah/yays/T" + tier + "-yay-" + file + ".png"
    };
  }
  const treeWoodKinds = [
    ["Hurma", "hurma"], ["Akasya", "akasya"], ["Sidre", "sidre"], ["Çam", "cam"],
    ["Zeytin", "zeytin"], ["Salkım", "salkim"], ["Sakura", "sakura"], ["Boabap", "boabap"]
  ]
    .map(([name, file], index) => {
      const tier = index + 1;
      const kind = "wood" + tier;
      items[kind] = {
        ...items.wood, name: "T" + tier + " " + name + " odunu",
        icon: "kaynak/odun/T" + tier + "od_" + file + ".png", material: "wood"
      };
      return kind;
    });
  const treeTierOrder = [3, 2, 1, 4, 6, 7, 8, 5];
  const toolTiers = [
    ["Ahşap", "agac"], ["Taş", "stone"], ["Tunç", "tunc"], ["Demir", "demir"],
    ["Gümüş", "gumus"], ["Altın", "altin"], ["Akik", "akik"], ["Elmas", "dia"]
  ];
  for (const [index, [material, file]] of toolTiers.entries()) {
    const tier = index + 1;
    const suffix = tier === 1 ? "" : tier;
    items["axe" + suffix] = {
      name: material + " balta", grams: 1000, icon: "alet/balta_" + tier + "-" + file + ".png", tool: "axe", axeTier: tier
    };
    items["pickaxe" + suffix] = {
      name: material + " kazma", grams: 1000,
      icon: "alet/kazma_" + Math.min(tier, 7) + "-" + file + ".png", tool: "pickaxe", tier
    };
  }
  const miningSeconds = {
    sandstone: [1, .9, .8, .7, .6, .5, .4, .3],
    limestone: [1.5, 1, .9, .8, .7, .6, .5, .4],
    rockSalt: [2, 1.5, 1, .9, .8, .7, .6, .5],
    stone: [3, 2, 1.5, 1, .9, .8, .7, .6],
    lead: [5, 3, 2, 1.5, 1, .9, .8, .7],
    tin: [10, 5, 3, 2, 1.5, 1, .9, .8],
    copper: [null, 10, 5, 3, 2, 1.5, 1, .9],
    iron: [null, null, 10, 5, 3, 2, 1.5, 1],
    silver: [null, null, null, 10, 5, 3, 2, 1.5],
    gold: [null, null, null, null, 10, 5, 3, 2],
    agate: [null, null, null, null, null, 10, 5, 3],
    diamond: [null, null, null, null, null, null, 10, 5]
  };
  function miningDuration(kind, tool) {
    const seconds = miningSeconds[kind]?.[items[tool]?.tier - 1];
    return seconds == null ? null : Math.round(seconds * 1000);
  }
  const kinds = {
    wood: { tool: "axe", count: 40, max: 10, image: "kaynak/k-agac.png", w: 56, h: 57 },
    food: { tool: "axe", count: 12, max: 5, image: "kaynak/k-berry.png", w: 64, h: 34, sound: "topla_berry.mp3" }
  };
  const wildPlantAssets = "kaynak/T1-4_Yabani_Bitkiler/";
  const bowFibers = [];
  for (const [tier, id, name, body, fiber, w, h] of [
    [1, "wildPalm", "Yabani Hurma Çalısı", "T1-yabani_hurma_calisi", "t1-lif_hurma", 100, 100],
    [2, "oasisFlax", "Vaha Keteni", "T2-vaha_keteni", "t2-lif_keten", 71, 88],
    [3, "desertHemp", "Çöl Keneviri", "T3-col_keneviri", "t3-lif_kenevir", 75, 96],
    [4, "wildHemp", "Yabani Kendir", "T4-yabani_kendir", "t4-lif_kendir", 76, 96]
  ]) {
    const reward = id + "Fiber";
    items[reward] = { name: name + " lifi", tier, grams: 50, icon: wildPlantAssets + fiber + ".png" };
    bowFibers.push(reward);
    kinds[id] = {
      name, tier,
      tool: "knife", max: 1, image: wildPlantAssets + body + ".png",
      stump: wildPlantAssets + body + "_kok.png", reward, w, h
    };
  }
  const animalIntestines = {};
  for (const [tier, type, name, file] of [
    [5, "gazelle", "Ceylan", "ceylan"], [6, "fox", "Tilki", "tilki"],
    [7, "leopard", "Pars", "pars"], [8, "lion", "Aslan", "aslan"]
  ]) {
    const id = "intestine" + tier;
    animalIntestines[type] = id;
    items[id] = { name: name + " bağırsağı", tier, grams: 150, knifeLoot: true,
      icon: "kaynak/bagirsak/t" + tier + "-bgs_" + file + ".png" };
  }
  // Stable resource IDs keep existing map nodes and inventory stacks compatible.
  // Each row pairs the inventory icon with the map sprite and its world dimensions.
  const minerals = [
    ["sandstone", "Kumtaşı", "01_kumtasi.png", "01_h-kumtasi.png", 2, 55, 45],
    ["limestone", "Kireçtaşı", "02_kirectasi.png", "02_h-kirectasi.png", 2, 56, 39],
    ["rockSalt", "Kaya tuzu", "03_kayatuzu.png", "03_h-kaya_tuzu.png", 2, 53, 37],
    ["stone", "Taş", "04_stone.png", "04_h-stone.png", 8, 62, 41],
    ["lead", "Kurşun cevheri", "05_kursun.png", "05_h-kursun.png", 2, 55, 35],
    ["tin", "Kalay cevheri", "06_kalay.png", "06_h-kalay.png", 2, 54, 37],
    ["copper", "Bakır cevheri", "07_bakir.png", "07_h-bakir.png", 5, 54, 38],
    ["iron", "Demir cevheri", "08_demir.png", "08_h-demir.png", 4, 54, 39, 1000, "topla_demir.mp3"],
    ["silver", "Gümüş cevheri", "09_gumus.png", "09_h-gumus.png", 2, 53, 44],
    ["gold", "Altın cevheri", "10_gold.png", "10_h-gold.png", 3, 55, 38],
    ["agate", "Akik", "11_akik.png", "11_h-akik.png", 2, 50, 35, 250],
    ["diamond", "Elmas", "12_dia.png", "12_h-dia.png", 2, 50, 45, 250, "topla_elmas.mp3"]
  ];
  for (const [id, name, icon, image, count, w, h, grams = 1000, sound = "topla_tas.mp3"] of minerals) {
    items[id] = { name, grams, icon: "kaynak/" + icon };
    kinds[id] = { tool: "pickaxe", count, max: 8, image: "kaynak/" + image, w, h, sound };
  }
  const processing = {
    copperBar: { name: "Bakır külçe", icon: "islenme_bakir.png", needs: { copper: 3 }, station: "blacksmith" },
    tinBar: { name: "Kalay külçe", icon: "islenme_kalay.png", needs: { tin: 3 }, station: "blacksmith" },
    leadBar: { name: "Kurşun külçe", icon: "islenme_kursun.png", needs: { lead: 3 }, station: "blacksmith" },
    ironBar: { name: "Demir külçe", icon: "islenme_demir.png", needs: { iron: 4 }, station: "blacksmith" },
    silverBar: { name: "Gümüş külçe", icon: "islenme_gumus.png", needs: { silver: 5 }, station: "blacksmith" },
    goldBar: { name: "Altın külçe", icon: "islenme_gold.png", needs: { gold: 6 }, station: "blacksmith" },
    bronzeBar: { name: "Tunç külçe", icon: "islenme_tunc.png", needs: { copperBar: 3, tinBar: 1 }, station: "blacksmith", workshop: "foundry" },
    cutAgate: { name: "İşlenmiş akik", icon: "islenme_akik.png", needs: { agate: 3 }, station: "jeweler" },
    cutDiamond: { name: "İşlenmiş elmas", icon: "islenme_elmas.png", needs: { diamond: 5 }, station: "jeweler" }
  };
  for (const [id, recipe] of Object.entries(processing)) {
    if (recipe.station === "blacksmith") recipe.needs.wood = 10;
    items[id] = {
      name: recipe.name,
      grams: recipe.station === "jeweler" ? 250 : Object.entries(recipe.needs)
        .reduce((total, [material, amount]) => total + (material === "wood" ? 0 : items[material].grams * amount), 0),
      icon: "kaynak/" + recipe.icon + (["copperBar", "bronzeBar"].includes(id) ? "?v=20261220" : "")
    };
  }
  const slots = length => Array(length).fill(null);
  const world = state.world ||= { map: "taif", position: null, quick: slots(8), bag: slots(15), selected: 0 };
  const miningProgress = world.miningProgress ||= { uses: {}, outfit: false, honeyUntil: 0 };
  const honeyCapacity = 5;
  const honeyDurationMs = 600000;
  const chiliDurationMs = 20000;
  const chiliSpeedMultiplier = 1.25;
  world.honeySlot ??= 0;
  world.zSlotKind ??= "honey";
  world.chiliUntil ??= 0;
  const lastMiningXp = {};
  const toolOrders = world.toolOrders ||= {};
  const toolRecipes = {};
  const selfToolRecipes = {};
  const fieldToolRecipes = {};
  const toolPrices = [10, 25, 60, 120, 250, 500, 900, 1800];
  const axeMaterials = [
    { wood1: 10 },
    { wood2: 20, stone: 50 },
    { wood3: 32, bronzeBar: 4 },
    { wood4: 40, ironBar: 30 },
    { wood5: 120, silverBar: 36 },
    { wood6: 240, goldBar: 60 },
    { wood7: 480, cutAgate: 240 },
    { wood8: 960, cutDiamond: 288 }
  ];
  for (const [index, price] of toolPrices.entries()) {
    const tier = index + 1;
    const suffix = tier === 1 ? "" : tier;
    const wood = "wood" + tier;
    const { [wood]: woodAmount, ...headMaterials } = axeMaterials[index];
    const headFee = Math.round(price * .5);
    const handleFee = Math.round(price * .2);
    for (const family of ["axe", "pickaxe"]) {
      const kind = family + suffix;
      const head = family + "Head" + tier;
      const handle = family + "Handle" + tier;
      const tool = items[kind];
      const label = family === "axe" ? "balta" : "kazma";
      tool.marketPrice = price * 4;
      items[head] = { name: tool.name + " başı", grams: 650, icon: "alet/parcalar/" + head + ".png" };
      items[handle] = { name: "T" + tier + " " + label + " sapı", grams: 350, icon: "alet/parcalar/handle" + tier + ".png" };
      if (tier === 1) selfToolRecipes[kind] = { needs: { wood1: 15 }, price: 3 };
      if (tier === 2) toolRecipes[kind] = {
        category: "Aletler", family, shop: "fieldworkshop", needs: { wood2: 30, stone: 75 }, price: 7
      };
      if (tier <= 2) continue;
      toolRecipes[head] = {
        category: "Aletler", family, shop: tier >= 7 ? "jeweler" : "blacksmith",
        needs: headMaterials, price: headFee
      };
      toolRecipes[handle] = {
        category: "Saplar", shop: "carpenter", needs: { [wood]: woodAmount }, price: handleFee
      };
      toolRecipes[kind] = {
        category: "Aletler", shop: family === "axe" ? "carpenter" : "miner",
        needs: { [head]: 1, [handle]: 1 }, price: price - headFee - handleFee
      };
    }
  }
  const equipmentTiers = [
    ["Ahşap", 1000, 65, 5, { wood1: 20 }],
    ["Taş", 1700, 140, 15, { wood2: 20, stone: 20 }],
    ["Tunç", 2000, 320, 35, { wood3: 40, bronzeBar: 3 }],
    ["Demir", 2300, 640, 70, { wood4: 120, ironBar: 15 }],
    ["Gümüş", 2400, 1250, 140, { wood5: 172, silverBar: 28 }],
    ["Altın", 2500, 2400, 280, { wood6: 256, goldBar: 40 }],
    ["Akik", 2600, 4400, 500, { wood7: 528, cutAgate: 80 }],
    ["Elmas", 2800, 8200, 900, { wood8: 600, cutDiamond: 111 }]
  ];
  const knifeWeights = [250, 350, 400, 450, 500, 550, 600, 650];
  const bowGripMaterials = ["wood1", "stone", "bronzeBar", "ironBar", "silverBar", "goldBar", "cutAgate", "cutDiamond"];
  for (const [index, price] of toolPrices.entries()) {
    const tier = index + 1;
    const bow = tier === 1 ? "bow" : "bow" + tier;
    const limbs = "bowLimbs" + tier;
    const grip = "bowGrip" + tier;
    const string = "bowString" + tier;
    const wood = "wood" + tier;
    const gripMaterial = bowGripMaterials[index];
    const stringMaterial = bowFibers[index] ?? "intestine" + tier;
    const category = "Yay ve Oklar";
    items[bow].marketPrice = price * 4;
    const partArt = "silah/yays/govde/ty" + tier;
    items[limbs] = { name: "T" + tier + " Yay kolu çifti", grams: 500, icon: partArt + "-kol.png" };
    items[grip] = { name: "T" + tier + " Yay kabzası", grams: 250, icon: partArt + "-kabza.png" };
    items[string] = { name: "T" + tier + " Yay kirişi", grams: 50, icon: partArt + "-kiris.png" };
    toolRecipes[limbs] = { category, shop: "carpenter", needs: { [wood]: tier * 2 }, price: Math.ceil(price / 4) };
    toolRecipes[grip] = { category, shop: "fletcher",
      needs: { [gripMaterial]: tier }, price: Math.ceil(price / 4) };
    toolRecipes[string] = { category, shop: "fletcher", needs: { [stringMaterial]: 1 }, price: Math.ceil(price / 4) };
    toolRecipes[bow] = { category, shop: "fletcher", needs: { [limbs]: 1, [grip]: 1, [string]: 1 }, price: Math.ceil(price / 4) };
  }
  // Arrow parts are game inventory items. Each matching set produces a stack
  // of five arrows, consistent with the legacy wooden-arrow recipe.
  const arrowPartMaterials = ["wood1", "stone", "bronzeBar", "ironBar",
    "silverBar", "goldBar", "cutAgate", "cutDiamond"];
  const arrowMaterials = ["Ahşap", "Taş", "Tunç", "Demir", "Gümüş", "Altın", "Akik", "Elmas"];
  const arrowRecipes = [];
  for (let tier = 1; tier <= 8; tier++) {
    const tip = "arrowTip" + tier, shaft = "arrowShaft" + tier;
    const feather = "arrowFletching" + tier, endam = "endam" + tier;
    const art = "silah/oks/parcalar/t" + tier + "-";
    const telek = birdFeathers[tier - 1][0];
    const selfCraft = tier <= 2;
    const fee = selfCraft ? 0 : Math.ceil(toolPrices[tier - 1] / 20);
    items[tip] = { name: "T" + tier + " " + arrowMaterials[tier - 1] + " temren", tier, grams: 8, icon: art + "temren.png" };
    items[shaft] = { name: "T" + tier + " şaft", tier, grams: 12, icon: art + "saft.png" };
    items[feather] = { name: "T" + tier + " tüy", tier, grams: 3, icon: art + "tuy.png" };
    items[endam] = { name: "T" + tier + " " + arrowMaterials[tier - 1] + " endam", tier,
      grams: 30, icon: art + "endam.png", material: "arrow", arrowMarket: true,
      marketPrice: Math.max(1, Math.ceil((tier * tier) / 2)) };
    const common = { category: "Yay ve Oklar", price: fee };
    toolRecipes[tip] = { ...common, shop: selfCraft ? "inventory" : tier >= 7 ? "jeweler" : "blacksmith",
      needs: { [arrowPartMaterials[tier - 1]]: 1 } };
    toolRecipes[shaft] = { ...common, shop: selfCraft ? "inventory" : "carpenter", needs: { ["wood" + tier]: 1 } };
    toolRecipes[feather] = { ...common, shop: selfCraft ? "inventory" : "fletcher", needs: { [telek]: 1 } };
    toolRecipes[endam] = { ...common, shop: selfCraft ? "inventory" : "fletcher",
      needs: { [tip]: 1, [shaft]: 1, [feather]: 1 }, amount: 5 };
    arrowRecipes.push({ tier, tip, shaft, feather, endam, selfCraft });
  }
  const knifeIconMaterials = ["ahsap", "stone", "tunc", "demir", "gumus", "altin", "akik", "dia"];
  const selfShieldRecipes = {};
  const spearWeights = [800, 1100, 1300, 1450, 1550, 1650, 1750, 1850];
  const swordWeights = [650, 900, 1100, 1200, 1300, 1400, 1500, 1600];
  for (const [index, [material, shieldWeight, price, fee, needs]] of equipmentTiers.entries()) {
    const tier = index + 1;
    const shield = "shield" + tier;
    const sword = "sword" + tier;
    const spear = "spear" + tier;
    const knife = "knife" + tier;
    items[shield] = { name: "T" + tier + " " + material + " kalkan", grams: shieldWeight, price, marketGroup: "shield",
      icon: "silah/kalkanlar/kalkan-t" + tier + ".png" };
    items[sword] = { name: "T" + tier + " " + material + " kılıç", grams: swordWeights[index], price, marketGroup: "sword",
      icon: "silah/kiliclar/kilic-t" + tier + ".png" };
    items[spear] = { name: "T" + tier + " " + material + " mızrak", grams: spearWeights[index], price, marketGroup: "spear",
      icon: "silah/mizraklar/mizrak-t" + tier + ".png" };
    items[knife] = { name: "T" + tier + " " + material + " bıçak", grams: knifeWeights[index], price, marketGroup: "knife",
      icon: "silah/knife/T" + tier + "-knife_" + knifeIconMaterials[index] + ".png" };
    const knifeNeeds = Object.fromEntries(Object.entries(needs).map(([resource, amount]) =>
      [resource, Math.round(amount / 2)]));
    toolRecipes[shield] = { category: "Kalkanlar", shop: "shieldmaster", needs, price: fee };
    // Hand crafting uses extra supplies and a small consumables cost.
    selfShieldRecipes[shield] = {
      needs: Object.fromEntries(Object.entries(needs).map(([id, amount]) => [id, Math.ceil(amount * 1.5)])),
      price: Math.ceil(fee / 4)
    };
    toolRecipes[sword] = { category: "Yakın Dövüş Silahları", shop: "swordmaster", needs, price: fee };
    toolRecipes[spear] = { category: "Yakın Dövüş Silahları", shop: "spearmaster", needs, price: fee };
    toolRecipes[knife] = { category: "Yakın Dövüş Silahları", shop: "knifemaster", needs: knifeNeeds, price: fee };
  }
  // Alternative game recipes keep the city workshops available.
  // Personal and field recipes spend extra resources compared with the city.
  const extraCost = needs => Object.fromEntries(Object.entries(needs).map(([id, n]) => [id, Math.ceil(n * 1.5)]));
  for (const family of ["sword", "spear", "knife", "bow", "shield"]) {
    const first = family === "bow" ? "bow" : family === "shield" ? "shield1" : family + "1";
    const second = family + "2";
    const cityFirst = toolRecipes[first], citySecond = toolRecipes[second];
    const baseFirst = family === "bow" ? { wood1: 12, wildPalmFiber: 2 } : cityFirst.needs;
    const baseSecond = family === "bow" ? { wood2: 20, stone: 12, oasisFlaxFiber: 2 } : citySecond.needs;
    if (family !== "shield") selfToolRecipes[first] = {
      needs: extraCost(baseFirst), price: Math.max(1, Math.ceil((cityFirst.price || 0) / 2))
    };
    fieldToolRecipes[second] = {
      category: citySecond.category, shop: "fieldworkshop",
      needs: extraCost(baseSecond), price: Math.max(1, (citySecond.price || 0) * 2)
    };
  }
  toolRecipes.lasso = { category: "Av Malzemeleri", shop: "hunter", needs: { wildPalmFiber: 20 }, price: 0 };
  const weaponUses = { sword: 240, knife: 360, spear: 200, bow: 200 };
  // Keep full precision through tier scaling, distance and armor.
  for (const [kind, item] of Object.entries(items)) {
    const family = item.marketGroup || item.tool || kind;
    const tier = item.marketGroup ? Number(kind.slice(item.marketGroup.length))
      : item.bowTier ?? item.axeTier ?? item.tier ?? 1;
    if (family === "shield") {
      item.shieldTier = tier;
      item.maxDurability = 100 + 100 * tier;
      item.slashArmor = tier * 2;
      item.pierceArmor = tier;
      continue;
    }
    const baseDamage = { sword: 12, spear: 8, bow: 4, knife: 6 }[family];
    if (baseDamage) item.damage = baseDamage * 1.18 ** (tier - 1);
    else if (family === "axe") item.damage = 5 + tier - 1;
    else if (family === "pickaxe") item.damage = 6 + 2 * (tier - 1);
    else continue;
    item.weapon = family;
    item.weaponTier = tier;
    item.maxDurability = weaponUses[family] ?? Math.round(240 * 1.1 ** (tier - 1));
  }

  // Indices address the existing quick slots first, then the bag.
  function inventoryStack(index) {
    if (!Number.isInteger(index) || index < 0) return null;
    return index < world.quick.length ? world.quick[index] : world.bag[index - world.quick.length];
  }

  function equippedWeapon() {
    const stack = inventoryStack(world.selected);
    return items[stack?.kind]?.weapon ? stack : null;
  }

  const combatProgress = world.combatProgress ||= { xp: {}, levels: {} };
  const combatSkills = [
    { id: "sword", name: "K\u0131l\u0131\u00e7 Ustal\u0131\u011f\u0131", x: 110, y: 200, reduction: .12 },
    { id: "spear", name: "M\u0131zrak Ustal\u0131\u011f\u0131", x: 290, y: 200, reduction: .15 },
    { id: "bow", name: "Yay Ustal\u0131\u011f\u0131", x: 470, y: 200, uses: 36 },
    { id: "knife", name: "B\u0131\u00e7ak Ustal\u0131\u011f\u0131", x: 650, y: 200, uses: 65 }
  ];
  const combatSkill = id => combatSkills.find(skill => skill.id === id);
  const combatKey = (id, tier = 1) => tier === 1 ? id : id + ":" + tier;
  const combatLevel = (id, tier = 1) => combatProgress.levels[combatKey(id, tier)] || 0;
  const combatUnlocked = (id, tier) => tier <= 1 || combatLevel(id, tier - 1) >= 6;
  function weaponUsable(stack) {
    const item = items[stack?.kind];
    return !combatSkill(item?.weapon) || combatUnlocked(item.weapon, item.weaponTier);
  }
  function equippedCombatTier(id) {
    const item = items[equippedWeapon()?.kind];
    return item?.weapon === id ? item.weaponTier : 1;
  }
  const combatXp = (id, tier = 1) => combatProgress.xp[combatKey(id, tier)] || 0;
  const combatGoal = (level, tier = 1) => {
    const base = [0, 300, 750, 1500, 2600, 4000, 6000][level];
    return base === undefined ? undefined : Math.round(base * 1.5 ** (tier - 1));
  };
  const combatCost = level => [0, 15, 30, 60, 100, 150, 220][level];
  const combatTime = (id, ms, level = combatLevel(id, equippedCombatTier(id))) =>
    Math.round(ms * (1 - (combatSkill(id)?.reduction || 0) * level / 6));
  const extraUses = (id, level = combatLevel(id, equippedCombatTier(id))) => Math.round((combatSkill(id)?.uses || 0) * level / 6);
  const maxDurability = (kind, level) => {
    const item = items[kind];
    return item?.maxDurability ? item.maxDurability + extraUses(item.weapon, level ?? combatLevel(item.weapon, item.weaponTier)) : 0;
  };

  function awardCombatXp(id, healthLost, tier = 1) {
    if (!combatSkill(id) || !(healthLost > 0)) return;
    if (!combatUnlocked(id, tier)) return;
    const key = combatKey(id, tier);
    const previous = combatXp(id, tier);
    const total = combatProgress.xp[key] = previous + healthLost;
    const level = combatLevel(id, tier) + 1;
    save();
    if (level <= 6 && previous < combatGoal(level, tier) && total >= combatGoal(level, tier)) notifySkillReady(key, level);
  }

  function upgradeCombatSkill(id, tier = 1) {
    const key = combatKey(id, tier);
    const level = combatLevel(id, tier) + 1;
    if (!combatUnlocked(id, tier)) return "locked";
    if (!combatSkill(id) || level > 6) return "max";
    if (combatXp(id, tier) < combatGoal(level, tier)) return "xp";
    if (state.dirhem < combatCost(level)) return "money";
    state.dirhem -= combatCost(level);
    combatProgress.levels[key] = level;
    save();
    render();
    if (level < 6 && combatXp(id, tier) >= combatGoal(level + 1, tier)) notifySkillReady(key, level + 1);
    return "ok";
  }

  function notifySkillReady(tool, level) {
    window.dispatchEvent(new CustomEvent("kervanci-skill-ready", { detail: { tool, level } }));
  }

  function durability(stack) {
    if (!stack?.wear) return maxDurability(stack?.kind);
    // A mastery upgrade adds capacity while preserving wear on usable gear.
    if (stack.wear.remaining <= 0) return 0;
    const bonus = extraUses(items[stack.kind]?.weapon, combatLevel(items[stack.kind]?.weapon, items[stack.kind]?.weaponTier));
    return stack.wear.remaining + bonus - (stack.wear.masteryBonus || 0);
  }

  // Only the first item in a stack can have wear. The rest are unused.
  function wearRecord(stack) {
    const remaining = durability(stack);
    const record = stack.wear ||= { remaining };
    record.weaponTier = items[stack.kind]?.weaponTier;
    record.remaining = remaining;
    const bonus = extraUses(items[stack.kind]?.weapon, combatLevel(items[stack.kind]?.weapon, items[stack.kind]?.weaponTier));
    if (bonus) record.masteryBonus = bonus;
    return record;
  }

  function spendWear(record, amount) {
    if (!record || !(amount > 0) || record.remaining <= 0) return false;
    record.remaining = Math.max(0, record.remaining - amount);
    return true;
  }

  function wearEquipment(record, amount) {
    if (!spendWear(record, amount)) return;
    save();
    render();
  }

  function equippedShield() {
    // Existing saves use the strongest quick-slot shield until the player chooses one.
    if (world.shieldSlot === undefined) {
      const shields = world.quick.filter(stack => items[stack?.kind]?.shieldTier);
      const strongest = (candidates) => candidates.reduce((best, stack) =>
        items[stack.kind].shieldTier > (items[best?.kind]?.shieldTier || 0) ? stack : best, null);
      return strongest(shields.filter(stack => durability(stack) > 0)) ?? strongest(shields);
    }
    const stack = inventoryStack(world.shieldSlot);
    return items[stack?.kind]?.shieldTier ? stack : null;
  }

  function activeShieldTier() {
    const stack = equippedShield();
    return durability(stack) > 0 ? items[stack.kind].shieldTier : 0;
  }

  function damageAfterArmor(amount, weapon, shieldTier, remaining = Infinity, strength, owner) {
    return window.KervanciSavasHesabi.afterArmor(amount, weapon, items["shield" + shieldTier], strength, remaining, owner);
  }

  function blockWithShield(amount, weapon) {
    const stack = equippedShield();
    const tier = items[stack?.kind]?.shieldTier;
    const damage = damageAfterArmor(amount, weapon, tier, durability(stack), state.stats.strength?.current, state);
    if (tier && damage < amount) wearEquipment(wearRecord(stack), amount - damage);
    return damage;
  }

  miningProgress.uses ||= {};
  miningProgress.xp ||= { ...miningProgress.uses };
  const miningXp = {
    sandstone: 1, limestone: 2, rockSalt: 3, stone: 4,
    lead: 6, tin: 8, copper: 10, iron: 14,
    silver: 18, gold: 24, agate: 32, diamond: 45
  };
  const treeXp = [27, 40, 40, 56, 72, 96, 128, 180];
  // Bonus-find grades describe mineral rarity independently of the minimum mining tool.
  const nearbyFindGrades = {
    sandstone: 1, limestone: 1, rockSalt: 1, stone: 1, lead: 2, tin: 2,
    copper: 3, iron: 4, silver: 5, gold: 6, agate: 7, diamond: 8
  };
  const nearbyFindRadius = 150;
  function nearbyFindChance(tool, kind) {
    const tier = items[tool]?.tier;
    const grade = nearbyFindGrades[kind];
    if (!tier || !grade) return 0;
    const difference = grade - tier;
    return difference >= 3 ? .01 : difference >= 1 ? .02 : .03;
  }
  const skillTimeReduction = [0, 2, 4, 7, 10, 14, 18];
  const miningSkills = [
    ["pickaxe", null, 25, 51, 200], ["pickaxe2", "pickaxe", 75, 145, 200],
    ["pickaxe3", "pickaxe2", 150, 239, 200], ["pickaxe4", "pickaxe3", 250, 333, 200],
    ["pickaxe5", "pickaxe4", 400, 427, 200], ["pickaxe6", "pickaxe5", 650, 521, 200],
    ["pickaxe7", "pickaxe6", 900, 615, 200], ["pickaxe8", "pickaxe7", 1400, 709, 200]
  ].map(([id, parent, cost, x, y], index) => ({ id, parent, cost, x, y, stepXp: 200 * 2 ** index }));
  const axeSkills = miningSkills.map(({ id, parent, ...skill }) => ({
    ...skill, id: id.replace("pickaxe", "axe"), parent: parent?.replace("pickaxe", "axe")
  }));
  const toolSkills = [...miningSkills, ...axeSkills];
  // Preserve the levels earned through gathering before paid upgrades existed.
  if (!miningProgress.levels) {
    miningProgress.levels = {};
    for (const skill of miningSkills) {
      const uses = miningProgress.uses[skill.id] || 0;
      miningProgress.levels[skill.id] = uses ? Math.min(6, Math.floor(uses / 100) + 1) : 0;
    }
    save();
  }
  function skillLevel(id) { return miningProgress.levels[id] || 0; }
  function skillCost(skill) { return skill.cost; }
  function skillXpTarget(skill, level) { return skill.stepXp * level; }
  function pickaxeRequirement(id) { return miningSkills.find(skill => skill.id === id)?.parent; }
  function canUsePickaxe(id) {
    const parent = pickaxeRequirement(id);
    return !parent || skillLevel(parent) >= 6;
  }
  function canUpgradeToolSkill(id) {
    const parent = toolSkills.find(skill => skill.id === id)?.parent;
    return !parent || skillLevel(parent) >= 6;
  }
  function prepareEquipmentForUse(kind) {
    const item = items[kind];
    const family = item?.tool || item?.weapon;
    if (!item || !["axe", "pickaxe", "knife", "spear", "sword", "bow"].includes(family)) return null;
    const tier = item.axeTier ?? item.bowTier ?? item.weaponTier ?? item.tier ?? 1;
    if (family === "axe" || family === "pickaxe") {
      const id = family + (tier === 1 ? "" : tier);
      const skill = toolSkills.find(entry => entry.id === id);
      if (!skill) return null;
      const parents = [];
      let parent = skill.parent;
      while (parent) {
        const entry = toolSkills.find(candidate => candidate.id === parent);
        if (!entry) return null;
        parents.unshift(entry);
        parent = entry.parent;
      }
      for (const entry of parents) {
        miningProgress.xp[entry.id] = Math.max(miningProgress.xp[entry.id] || 0, skillXpTarget(entry, 6));
        miningProgress.levels[entry.id] = 6;
      }
      const level = skillLevel(id);
      const readyXp = skillXpTarget(skill, Math.min(6, level + 1));
      const previousXp = miningProgress.xp[id] || 0;
      miningProgress.xp[id] = Math.max(previousXp, readyXp);
      if (level < 6 && previousXp < readyXp && canUpgradeToolSkill(id)) notifySkillReady(id, level + 1);
      save();
      return { family, tier, xp: miningProgress.xp[id], unlockedTiers: parents.length };
    }

    const skill = combatSkill(family);
    if (!skill) return null;
    for (let previousTier = 1; previousTier < tier; previousTier++) {
      const key = combatKey(family, previousTier);
      combatProgress.xp[key] = Math.max(combatXp(family, previousTier), combatGoal(6, previousTier));
      combatProgress.levels[key] = 6;
    }
    const level = combatLevel(family, tier);
    const readyLevel = Math.min(6, level + 1);
    const readyXp = combatGoal(readyLevel, tier);
    const previousXp = combatXp(family, tier);
    combatProgress.xp[combatKey(family, tier)] = Math.max(previousXp, readyXp);
    if (level < 6 && previousXp < readyXp && combatUnlocked(family, tier)) {
      notifySkillReady(combatKey(family, tier), level + 1);
    }
    save();
    return { family, tier, xp: combatXp(family, tier), unlockedTiers: Math.max(0, tier - 1) };
  }
  function upgradeMiningSkill(id) {
    const skill = toolSkills.find(entry => entry.id === id);
    if (!skill || skillLevel(id) >= 6) return "max";
    if (!canUpgradeToolSkill(id)) return "locked";
    if ((miningProgress.xp[id] || 0) < skillXpTarget(skill, skillLevel(id) + 1)) return "xp";
    const cost = skillCost(skill);
    if (state.dirhem < cost) return "money";
    state.dirhem -= cost;
    miningProgress.levels[id] = skillLevel(id) + 1;
    save();
    const nextLevel = skillLevel(id) + 1;
    if (nextLevel <= 6 && (miningProgress.xp[id] || 0) >= skillXpTarget(skill, nextLevel)) {
      window.dispatchEvent(new CustomEvent("kervanci-skill-ready", { detail: { tool: id, level: nextLevel } }));
    }
    return "ok";
  }
  function miningMultiplier(tool, level = skillLevel(tool), now = Date.now(), supplies = true) {
    const tier = items[tool]?.tier;
    if (!tier) return 1;
    const skill = 1 - skillTimeReduction[Math.max(0, Math.min(6, level))] / 100;
    const outfit = supplies && miningProgress.outfit ? .8 : 1;
    return Math.max(.5, skill * outfit) * (supplies ? honeyMultiplier(now) : 1);
  }
  const honeyMultiplier = now => miningProgress.honeyUntil > now ? .8 : 1;
  const axeMultiplier = (tool, level = skillLevel(tool)) => 1 - skillTimeReduction[level] / 100;
  const axeInterval = (now = Date.now(), node, tool) => {
    const profile = treeCutProfile(node, tool);
    return (profile ? profile.interval * axeMultiplier(tool) : settings.interval) * honeyMultiplier(now);
  };
  function eatHoney(now = Date.now()) {
    const thirst = state.stats.thirst;
    if (miningProgress.honeyUntil > now) return "active";
    if (!world.honeySlot || world.zSlotKind !== "honey") return "empty";
    if (thirst.current < thirst.max * .3) return "thirst";
    world.honeySlot--;
    thirst.current = window.KervanciIbadet.roundStat(Math.max(0, thirst.current - 20));
    miningProgress.honeyUntil = now + honeyDurationMs;
    save();
    render();
    window.dispatchEvent(new CustomEvent("kervanci-stat-change", { detail: "thirst" }));
    return "ok";
  }
  function eatChili(now = Date.now()) {
    if (world.chiliUntil > now) return "active";
    if (!world.honeySlot || world.zSlotKind !== "chili") return "empty";
    world.honeySlot--;
    world.chiliUntil = now + chiliDurationMs;
    save();
    render();
    return "ok";
  }
  const movementSupplyMultiplier = (now = Date.now()) => world.chiliUntil > now ? chiliSpeedMultiplier : 1;
  function useZItem(now = Date.now()) {
    return world.zSlotKind === "chili" ? eatChili(now) : eatHoney(now);
  }
  const miningKinds = Object.keys(miningSeconds);
  function effectiveMiningDuration(kind, tool, level) {
    const base = miningDuration(kind, tool);
    return base === null ? null : base * miningMultiplier(tool, level);
  }
  function requiredPickaxe(kind) {
    return miningSkills.find(skill => miningDuration(kind, skill.id) !== null)?.id;
  }
  function useMiningSupply(kind) {
    if (kind === "miningOutfit") {
      if (miningProgress.outfit) {
        miningProgress.outfit = false;
      } else {
        if (!miningProgress.outfitOwned) {
          if (!consume({ miningOutfit: 1 })) return false;
          miningProgress.outfitOwned = true;
        }
        miningProgress.outfit = true;
      }
    } else return false;
    save();
    render();
    return true;
  }
  const rural = window.KervanciMaps.rural;
  function resourceRadius(node) {
    const def = kinds[node.kind];
    return node.kind === "wood" ? 7 : Math.min(def.w, def.h) * .32;
  }
  function resourceHitRadius(node) {
    // Tree art is much wider than its physical trunk point. Keep movement and
    // collision at the small radius, while giving axe aim a forgiving trunk area.
    return node.kind === "wood" ? 34 * (node.scale ?? 1) : resourceRadius(node) + 5;
  }
  if (window.KervanciTaifWorld || window.KervanciMapTest || rural.landscape) {
    Object.assign(items, {
      gameMeat: { name: "Av eti", grams: 500, icon: "kaynak/av-eti.svg" },
      hide: { name: "Ham deri", grams: 450, icon: "kaynak/av-deri.svg" },
      plume: { name: "Akbaba teleği", grams: 15, icon: "kaynak/av-tuy.svg" },
      venom: { name: "Zehir kesesi", grams: 50, icon: "kaynak/av-zehir.svg" }
    });
  }
  if (window.KervanciTaifWorld) {
    window.KervanciTaifWorld.prepare(world, kinds);
  } else if (window.KervanciMapTest) {
    window.KervanciMapTest.prepare(world, rural, { kinds, grades: nearbyFindGrades, resourceRadius }, miningProgress);
  } else if (rural.landscape) {
    if (!world.nodes) {
      // One node per planned slot. The tier order, health and respawn rules
      // stay in this catalogue, shared with the original rural map.
      world.nodes = Object.entries(rural.landscape.config.resources).flatMap(([kind, slots]) =>
        slots.map(([x, y]) => ({ kind, x, y, hp: kinds[kind].max, respawnAt: 0 })));
      save();
    }
    rural.landscape.place(world.nodes);
  } else {
    // Taif kırsalında her ağaç tier'ı ve her maden türü bir kez bulunur.
    kinds.wood.count = treeTierOrder.length;
    for (const [kind] of minerals) kinds[kind].count = 1;
    if (!world.nodes) {
      world.quick[0] = { kind: "axe", count: 1 };
      world.nodes = [];
      populate(rural, world.nodes, Object.keys(kinds).filter(kind => kinds[kind].count));
      save();
    } else {
      // Keep old saves' resource positions, damage and respawn timers.
      const dormantRocks = world.nodes.filter(node => node.kind === "stone" && node.hp === null);
      for (const rock of dormantRocks) rock.hp = kinds.stone.max;
      const present = new Set(world.nodes.map(node => node.kind));
      const missingMinerals = minerals.map(([id]) => id).filter(id => !present.has(id));
      populate(rural, world.nodes, missingMinerals);
      if (dormantRocks.length || missingMinerals.length) save();
    }

    // Apply the same distribution to existing saves, retaining the first node
    // of each mineral and the first complete set of tree tiers.
    const mineralIds = new Set(minerals.map(([id]) => id));
    const seenMinerals = new Set();
    let treeCount = 0;
    const originalNodeCount = world.nodes.length;
    world.nodes = world.nodes.filter(node => {
      if (node.kind === "wood") return treeCount++ < treeTierOrder.length;
      if (!mineralIds.has(node.kind)) return true;
      if (seenMinerals.has(node.kind)) return false;
      seenMinerals.add(node.kind);
      return true;
    });
    if (world.nodes.length !== originalNodeCount) save();
    const missingPlants = (rural.wildPlants || []).filter(({ kind }) =>
      !world.nodes.some(node => node.kind === kind));
    for (const plant of missingPlants) world.nodes.push({ ...plant, hp: kinds[plant.kind].max, respawnAt: 0 });
    if (missingPlants.length) save();
  }
  const treeDrops = world.treeDrops ||= [];
  const treeTiers = new Map();
  const treeWoodKind = node => treeWoodKinds[treeTiers.get(node) - 1] || "wood";
  function treeCutProfile(node, tool) {
    if (node?.kind !== "wood" || items[tool]?.tool !== "axe") return null;
    const advantage = items[tool].axeTier - (treeTiers.get(node) ?? 1);
    if (advantage < -1) return null;
    const duration = advantage === -1 ? 30000 : Math.round(20000 * .9 ** advantage);
    const [cutWood, fallWood] = advantage === -1 ? [1, 1] : treeCutRewards[advantage];
    return { duration, interval: duration / treeSettings.hits, cutWood, fallWood };
  }
  function bindTrees() {
    let treeChanged = false;
    treeTiers.clear();
    world.nodes.forEach((node, index) => {
      if (node.kind !== "wood") return;
      treeTiers.set(node, node.tier ?? treeTierOrder[treeTiers.size % treeTierOrder.length]);
      if (!node.tree) {
        node.tree = { id: node.id || "tree-" + index, hits: 0, state: node.hp > 0 ? "STANDING" : "STUMP" };
        if (node.hp > 0) node.hp = treeSettings.hits;
        treeChanged = true;
      }
    });
    if (treeChanged) save();
  }
  bindTrees();

  function hitTree(node, now, tool, player) {
    const tree = node.tree;
    if (!tree || tree.state !== "STANDING") return false;
    const profile = treeCutProfile(node, tool);
    if (!profile || now - (world.lastHit || 0) + .001 < axeInterval(now, node, tool)) return false;
    world.lastHit = now;
    // Old saves had already paid one piece on hits 12, 24 and 36.
    tree.cutWoodGranted ??= Math.floor(tree.hits / 12);
    tree.hits = Math.min(treeSettings.hits, tree.hits + 1);
    node.hp = treeSettings.hits - tree.hits;
    const kind = treeWoodKind(node);
    const earned = Math.min(profile.cutWood, Math.floor(tree.hits * (profile.cutWood + 1) / treeSettings.hits));
    const axe = equippedWeapon();
    const wear = axe?.kind === tool ? wearRecord(axe) : null;
    const earnedNow = Math.min(Math.max(0, earned - tree.cutWoodGranted), wear?.remaining ?? Infinity);
    let overflow = 0;
    for (let i = 0; i < earnedNow; i++) {
      tree.cutWoodGranted++;
      if (!giveResource(kind)) overflow++;
    }
    spendWear(wear, earnedNow);
    if (overflow) {
      treeDrops.push({ id: tree.id + "-hit-" + tree.hits, kind, sourceId: tree.id, needsPlacement: true,
        x: node.x + 16, y: node.y + 8, count: overflow, expires: now + treeSettings.dropMs, landed: now });
    }
    if (tree.hits === treeSettings.hits) {
      tree.state = "FALLING";
      awardToolXp(tool, treeXp[(treeTiers.get(node) ?? 1) - 1]);
      tree.fallAt = now;
      // Saves already in mid-fall still use the legacy duration when this field is absent.
      const fallClip = window.KervanciTreeFalls?.[treeTiers.get(node)];
      if (fallClip) tree.fallDurationMs = fallClip.durationMs;
      tree.direction = player && player.x > node.x ? -1 : 1;
      // Charge the final swing for the falling logs before they can be picked up.
      tree.fallWood = Math.min(profile.fallWood, wear?.remaining ?? Infinity);
      spendWear(wear, tree.fallWood);
      tree.dropPositions = Array.from({ length: Math.min(4, tree.fallWood) }, (_, i) => ({
        x: node.x + tree.direction * (14 + i * 8), y: node.y + (i % 2 ? 14 : -10)
      }));
      node.respawnAt = now + (tree.fallDurationMs ?? treeSettings.fallMs) +
        treeSettings.respawnMs * (window.KervanciMapTest?.environment?.regrowth(node.kind) ?? 1);
    }
    save();
    render();
    return true;
  }

  function updateTrees(now, canRespawn = () => true, validDrop = () => true, player = null, onCollect = () => {}) {
    let changed = false;
    for (const node of world.nodes) {
      const tree = node.tree;
      if (!tree || tree.state === "STANDING") continue;
      const landedAt = tree.fallAt + (tree.fallDurationMs ?? treeSettings.fallMs);
      if (tree.state === "FALLING" && now >= landedAt) {
        const fallWood = tree.fallWood ?? 7;
        const positions = (tree.dropPositions || []).map(point => findTreeDrop(node, point, validDrop));
        if (positions.some(point => !point)) continue;
        tree.state = "STUMP";
        const piles = positions.length ? positions : [node];
        piles.forEach((pos, index) => {
          const count = Math.floor(fallWood / piles.length) + (index < fallWood % piles.length ? 1 : 0);
          if (!count) return;
          treeDrops.push({ id: tree.id + "-fall-" + index, kind: treeWoodKind(node), ...pos, count,
            landed: landedAt, expires: landedAt + treeSettings.dropMs });
        });
        delete tree.dropPositions;
        delete tree.fallWood;
        changed = true;
      }
      if (tree.state === "STUMP" && node.respawnAt && now >= node.respawnAt && canRespawn(node)) {
        tree.state = "STANDING";
        tree.hits = 0;
        tree.cutWoodGranted = 0;
        delete tree.fallDurationMs;
        node.hp = treeSettings.hits;
        node.respawnAt = 0;
        changed = true;
      }
    }
    for (let i = treeDrops.length - 1; i >= 0; i--) {
      const drop = treeDrops[i];
      if (now >= drop.expires) { treeDrops.splice(i, 1); changed = true; continue; }
      if (!drop.kind) {
        const sourceId = drop.sourceId || drop.id?.replace(/-(?:hit|fall)-\d+$/, "");
        const source = world.nodes.find(node => node.tree && node.tree.id === sourceId);
        drop.kind = treeWoodKind(source);
        changed = true;
      }
      if (drop.needsPlacement) {
        const source = world.nodes.find(node => node.tree?.id === drop.sourceId);
        const point = source && findTreeDrop(source, drop, validDrop);
        if (!point) continue;
        drop.x = point.x;
        drop.y = point.y;
        delete drop.needsPlacement;
        changed = true;
      }
      if (!player || now < drop.landed + 350 || Math.hypot(player.x - drop.x, player.y - drop.y) > 24) continue;
      let collected = 0;
      while (drop.count > 0 && giveResource(drop.kind)) { drop.count--; collected++; }
      if (collected) { changed = true; onCollect(collected, drop); }
      if (!drop.count) treeDrops.splice(i, 1);
    }
    if (changed) { save(); render(); }
  }

  function findTreeDrop(node, point, valid) {
    if (valid(point.x, point.y, node)) return point;
    for (let radius = 12; radius <= 120; radius += 12) {
      for (let step = 0; step < 16; step++) {
        const angle = step * Math.PI / 8;
        const x = node.x + Math.cos(angle) * radius;
        const y = node.y + Math.sin(angle) * radius;
        if (valid(x, y, node)) return { x, y };
      }
    }
    return null;
  }

  function isOre(kind) {
    return kinds[kind].tool === "pickaxe" && kind !== "stone";
  }

  function populate(map, nodes, spawnKinds) {
    let seed = 721;
    const random = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
    const savedPosition = world.map === "rural" ? world.position : null;
    for (const kind of spawnKinds) {
      const def = kinds[kind];
      for (let i = 0; i < def.count; i++) {
        let x, y;
        do {
          x = 80 + random() * (map.width - 160);
          y = 80 + random() * (map.height - 160);
        } while (nodes.some(n => Math.hypot(x - n.x, y - n.y) < 76) ||
          Math.hypot(x - (map.exit.x - 90), y - map.exit.y) < 170 ||
          (isOre(kind) && (Math.hypot(x - map.enemySpawn.x, y - map.enemySpawn.y) < 65 ||
            (savedPosition && Math.hypot(x - savedPosition.x, y - savedPosition.y) < 45))));
        nodes.push({ kind, x, y, hp: def.max, respawnAt: 0 });
      }
    }
  }

  const allSlots = () => [...world.quick, ...world.bag];
  const stackWeight = stacks => stacks.reduce((sum, stack) => sum + (stack ? items[stack.kind].grams * stack.count : 0), 0);
  const honeyWeight = () => world.honeySlot * items[world.zSlotKind]?.grams || 0;
  const weight = () => stackWeight(allSlots()) + honeyWeight();
  let mountCapacity = () => 0;
  function placeCraftOutput(staged, kind, amount, cargo) {
    for (let index = 0; index < staged.length; index++) {
      const group = staged[index];
      const limit = index < 2 ? settings.capacityGrams : mountCapacity(cargo[index - 2]);
      const used = index < 2 ? stackWeight(staged.slice(0, 2).flat()) + honeyWeight() : stackWeight(group);
      let left = Math.min(amount, Math.floor(Math.max(0, limit - used) / items[kind].grams));
      const accepted = left;
      for (const empty of [false, true]) {
        for (let i = 0; i < group.length && left; i++) {
          const slot = group[i];
          if (empty ? slot !== null : slot?.kind !== kind) continue;
          const added = Math.min(left, settings.stack - (slot?.count || 0));
          if (!added) continue;
          group[i] = { ...slot, kind, count: (slot?.count || 0) + added };
          left -= added;
        }
      }
      amount -= accepted - left;
      if (!amount) return true;
    }
    return false;
  }
  const fitQuantity = (quantity, kind, slotRoom, weightRoom = Infinity) =>
    Math.max(0, Math.min(quantity, slotRoom, Math.floor(Math.max(0, weightRoom) / items[kind].grams)));
  const formatWeight = grams => grams >= 1000
    ? (grams / 1000).toLocaleString("tr-TR", { maximumFractionDigits: 2 }) + " kg"
    : grams + " g";
  const stackTooltip = stack => {
    if (!stack || !items[stack.kind]) return "Boş yuva";
    const item = items[stack.kind];
    let combat = "";
    if (item.damage) combat = "\nHasar: " + item.damage.toLocaleString("tr-TR", { maximumFractionDigits: 2 });
    if (item.weapon === "pickaxe") combat += "\nSaldırı için 5 sn basılı tut.";
    if (item.shieldTier) {
      combat = "\nKesici zırh: " + item.slashArmor + " · Delici zırh: " + item.pierceArmor;
    }
    if (item.maxDurability) {
      combat += "\nDayan\u0131kl\u0131l\u0131k: " + durability(stack).toLocaleString("tr-TR", { maximumFractionDigits: 2 })
        + "/" + maxDurability(stack.kind);
      if (!durability(stack)) combat += " \u00b7 Kullan\u0131lamaz";
    }
    const tier = item.axeTier ?? item.tier ?? item.bowTier ?? item.shieldTier ?? item.weaponTier;
    const name = tier && !/^T\d+\s/.test(item.name) ? "T" + tier + " · " + item.name : item.name;
    return name + " · Adet: " + stack.count + combat
      + "\nBirim ağırlık: " + formatWeight(item.grams)
      + "\nToplam ağırlık: " + formatWeight(item.grams * stack.count);
  };
  const matchesMaterial = (stack, kind) => stack && (stack.kind === kind || items[stack.kind]?.material === kind);
  const countIn = (slots, kind) => slots.reduce((total, stack) => total + (matchesMaterial(stack, kind) ? stack.count : 0), 0);
  const count = (kind, cargo = []) => countIn(allSlots(), kind) +
    cargo.reduce((total, slots) => total + countIn(slots, kind), 0);
  function itemRoom(kind, amount = Infinity) {
    const space = allSlots().reduce((total, slot) => total +
      (!slot ? settings.stack : slot.kind === kind ? settings.stack - slot.count : 0), 0);
    return fitQuantity(amount, kind, space, settings.capacityGrams - weight());
  }
  // Like consume(), leave saving and rendering to the transaction owner.
  function storeItem(kind, amount) {
    if (!items[kind] || !Number.isInteger(amount) || amount < 1) return 0;
    let left = itemRoom(kind, amount);
    const requested = left;
    for (const empty of [false, true]) {
      for (const group of [world.quick, world.bag]) {
        for (let i = 0; i < group.length && left; i++) {
          const stack = group[i];
          if (empty ? stack !== null : stack?.kind !== kind) continue;
          const added = Math.min(left, settings.stack - (stack?.count || 0));
          if (!added) continue;
          group[i] = { ...stack, kind, count: (stack?.count || 0) + added };
          left -= added;
        }
      }
    }
    return requested - left;
  }
  function addItem(kind, amount = 1) {
    const added = storeItem(kind, amount);
    if (added) { save(); render(); }
    return added;
  }
  function takeEquippedWeapon() {
    const source = equippedWeapon();
    if (!durability(source)) return null;
    const index = world.selected;
    const slots = index < world.quick.length ? world.quick : world.bag;
    const slot = slots === world.quick ? index : index - world.quick.length;
    const stack = { ...source, count: 1 };
    removeFromStack(slots, slot, 1);
    return stack;
  }

  function recoverEquipment(stack) {
    const { kind } = stack;
    if (!items[kind]?.weapon || weight() + items[kind].grams > settings.capacityGrams) return false;
    for (const empty of [false, true]) {
      for (const slots of [world.quick, world.bag]) {
        const index = slots.findIndex(slot => empty ? !slot :
          slot?.kind === kind && !slot.wear && slot.count < settings.stack);
        if (index < 0) continue;
        slots[index] = { ...stack, count: (slots[index]?.count ?? 0) + 1 };
        return true;
      }
    }
    return false;
  }

  const recipes = {
    spear: { wood: 3, amount: 1 }
  };

  function grantStarterItem(kind, grantedKey, amount = 1) {
    if (world[grantedKey]) return;
    if (!count(kind)) {
      if (weight() + items[kind].grams * amount > settings.capacityGrams) return;
      const group = world.quick.includes(null) ? world.quick : world.bag;
      const index = group.indexOf(null);
      if (index < 0) return;
      group[index] = { kind, count: amount };
    }
    world[grantedKey] = true;
    save();
  }

  function consume(needs, cargo = []) {
    if (Object.entries(needs).some(([kind, amount]) => count(kind, cargo) < amount)) return false;
    removeItems([world.quick, world.bag, ...cargo], needs);
    return true;
  }

  // Keep the ammunition identity when a fired arrow is recovered.
  function takeArrow() {
    for (const group of [world.quick, world.bag]) {
      const index = group.findIndex(stack => matchesMaterial(stack, "arrow"));
      if (index < 0) continue;
      const kind = group[index].kind;
      removeFromStack(group, index, 1);
      return kind;
    }
    return null;
  }

  function removeFromStack(slots, index, amount) {
    const stack = slots[index];
    stack.count -= amount;
    if (!stack.count) slots[index] = null;
    else delete stack.wear;
  }

  // The worn item moves first. Two worn items need separate slots.
  function moveIntoStack(targetSlots, index, from, amount) {
    const to = targetSlots[index];
    targetSlots[index] = { ...from, ...to, count: (to?.count ?? 0) + amount };
  }

  function removeItems(groups, needs) {
    for (const [kind, required] of Object.entries(needs)) {
      let remaining = required;
      for (const group of groups) {
        for (let i = 0; remaining && i < group.length; i++) {
          if (!matchesMaterial(group[i], kind)) continue;
          const removed = Math.min(group[i].count, remaining);
          removeFromStack(group, i, removed);
          remaining -= removed;
        }
      }
    }
  }

  function craftTool(kind, cargo = []) {
    return toolTransaction(kind, cargo, "auto");
  }

  // Preview, deposit and craft share the same inventory and capacity checks.
  // Only auto (legacy workshops) may turn a failed craft into a partial deposit.
  function toolTransaction(kind, cargo, mode, material, personal = false, field = false) {
    const recipe = personal ? selfShieldRecipes[kind] || selfToolRecipes[kind] : field && fieldToolRecipes[kind] || toolRecipes[kind];
    if (!recipe) return "invalid";
    if (!canUsePickaxe(kind)) return "locked";
    const orderKey = personal ? "self:" + kind : field && fieldToolRecipes[kind] ? "field:" + kind : kind;
    const stored = toolOrders[orderKey] || {};
    const inventories = [world.quick, world.bag, ...cargo];
    const groups = inventories.map(group => group.map(stack => stack && { ...stack }));
    const contributed = { ...stored };
    let changed = false;
    for (const [input, required] of Object.entries(recipe.needs)) {
      if (material && input !== material) continue;
      const amount = Math.min(required - (contributed[input] || 0), count(input, cargo));
      if (amount <= 0) continue;
      removeItems(groups, { [input]: amount });
      contributed[input] = (contributed[input] || 0) + amount;
      changed = true;
    }
    const complete = Object.entries(recipe.needs).every(([input, required]) => contributed[input] >= required);
    const crafted = mode !== "deliver" && complete && state.dirhem >= recipe.price;
    if (crafted) {
      if (!placeCraftOutput(groups, kind, recipe.amount || 1, cargo)) return "full";
      if (mode === "preview") return "ok";
      state.dirhem -= recipe.price;
      // Materials already delivered under an older recipe remain available for refund.
      const surplus = {};
      for (const [input, amount] of Object.entries(contributed)) {
        const remaining = amount - (recipe.needs[input] || 0);
        if (remaining > 0) surplus[input] = remaining;
      }
      if (Object.keys(surplus).length) toolOrders[orderKey] = surplus;
      else delete toolOrders[orderKey];
    } else {
      if (mode === "preview" || mode === "craft") return complete ? "money" : "missing";
      if (!changed) return complete && mode === "auto" ? "money" : "missing";
      toolOrders[orderKey] = contributed;
    }
    inventories.forEach((group, index) => group.splice(0, group.length, ...groups[index]));
    save();
    render();
    return crafted ? "ok" : "partial";
  }

  function refundTool(kind) {
    const stored = toolOrders[kind];
    if (!stored) return "missing";
    const groups = [world.quick, world.bag].map(group => group.map(stack => stack && { ...stack }));
    const remaining = { ...stored };
    let room = settings.capacityGrams - stackWeight(groups.flat()) - honeyWeight();
    let changed = false;
    for (const [input, amount] of Object.entries(stored)) {
      let left = Math.min(amount, Math.floor(Math.max(0, room) / items[input].grams));
      for (const empty of [false, true]) {
        for (const group of groups) {
          for (let i = 0; i < group.length && left; i++) {
            const slot = group[i];
            if (empty ? slot !== null : slot?.kind !== input) continue;
            const added = Math.min(left, settings.stack - (slot?.count || 0));
            if (!added) continue;
            group[i] = { ...slot, kind: input, count: (slot?.count || 0) + added };
            remaining[input] -= added;
            room -= added * items[input].grams;
            left -= added;
            changed = true;
          }
        }
      }
      if (!remaining[input]) delete remaining[input];
    }
    if (!changed) return "full";
    if (Object.keys(remaining).length) toolOrders[kind] = remaining;
    else delete toolOrders[kind];
    world.quick.splice(0, world.quick.length, ...groups[0]);
    world.bag.splice(0, world.bag.length, ...groups[1]);
    save();
    render();
    return toolOrders[kind] ? "partial" : "ok";
  }

  function processAtStation(kind, station, cargo = []) {
    const recipe = processing[kind];
    if (!recipe || recipe.station !== station) return "invalid";
    if (Object.entries(recipe.needs).some(([input, amount]) => count(input, cargo) < amount)) return "missing";
    const inventories = [world.quick, world.bag, ...cargo];
    const staged = inventories.map(group => group.map(stack => stack && { ...stack }));
    removeItems(staged, recipe.needs);
    if (!placeCraftOutput(staged, kind, 1, cargo)) return "full";
    inventories.forEach((group, index) => group.splice(0, group.length, ...staged[index]));
    save();
    render();
    return "ok";
  }

  function craftAtCarpenter(kind, cargo = []) {
    const recipe = recipes[kind];
    if (!recipe) return null;
    if (count("wood", cargo) < recipe.wood) return "wood";
    // Stage both sides of the recipe before modifying the actual inventory.
    const inventories = [world.quick, world.bag, ...cargo];
    const staged = inventories.map(group => group.map(stack => stack && { ...stack }));
    removeItems(staged, { wood: recipe.wood });
    if (!placeCraftOutput(staged, kind, recipe.amount, cargo)) return "full";

    inventories.forEach((group, index) => group.splice(0, group.length, ...staged[index]));
    save();
    render();
    return "ok";
  }

  let depot = null;
  const groupSlots = group => group === "depot" ? depot?.items : world[group];
  const getStack = entry => groupSlots(entry.group)?.[entry.index];

  function giveResource(kind, carriers = []) {
    const destinations = [{ groups: [world.quick, world.bag], room: settings.capacityGrams - weight() },
      ...carriers.map(({ inventory, capacityGrams }) => ({ groups: [inventory], room: capacityGrams - stackWeight(inventory) }))];
    for (const { groups, room } of destinations) {
      if (room < items[kind].grams) continue;
      for (const empty of [false, true]) for (const group of groups) {
        const index = group.findIndex(stack => empty ? !stack : stack?.kind === kind && stack.count < settings.stack);
        if (index < 0) continue;
        if (empty) group[index] = { kind, count: 0 };
        group[index].count++;
        return true;
      }
    }
    return false;
  }

  function changeMiningXp(tool, amount) {
    const skill = toolSkills.find(entry => entry.id === tool);
    if (!skill || !Number.isSafeInteger(amount)) return null;
    const previous = miningProgress.xp[tool] || 0;
    const total = Math.max(0, previous + amount);
    if (!Number.isSafeInteger(total)) return null;
    miningProgress.xp[tool] = total;
    const level = skillLevel(tool);
    if (level < 6 && canUpgradeToolSkill(tool) && previous < skillXpTarget(skill, level + 1) &&
        total >= skillXpTarget(skill, level + 1)) {
      window.dispatchEvent(new CustomEvent("kervanci-skill-ready", { detail: { tool, level: level + 1 } }));
    }
    return { total, change: total - previous };
  }

  function awardMiningXp(tool, kind) {
    return awardToolXp(tool, miningXp[kind] || 0);
  }

  function awardToolXp(tool, amount) {
    miningProgress.uses[tool] = (miningProgress.uses[tool] || 0) + 1;
    const result = changeMiningXp(tool, amount);
    return lastMiningXp[tool] = result?.change ?? 0;
  }

  function tryNearbyFind(source, tool, carriers = [], random = Math.random) {
    if (!items[tool]?.tier || kinds[source.kind]?.tool !== "pickaxe") return null;
    const nearby = world.nodes.filter(node => node !== source && node.kind !== source.kind && node.hp > 0 &&
      kinds[node.kind]?.tool === "pickaxe" && Math.hypot(node.x - source.x, node.y - source.y) <= nearbyFindRadius);
    if (!nearby.length) return null;
    const found = nearby[Math.min(nearby.length - 1, Math.floor(random() * nearby.length))];
    const pick = equippedWeapon();
    const equipped = pick?.kind === tool;
    if (equipped && !durability(pick)) return null;
    if (random() >= nearbyFindChance(tool, found.kind) || !giveResource(found.kind, carriers)) return null;
    if (equipped) spendWear(wearRecord(pick), 1);
    const xp = awardMiningXp(tool, found.kind);
    save();
    render();
    return { kind: found.kind, xp };
  }

  function collect(node, now, tool, carriers = [], player = null) {
    const def = kinds[node.kind];
    const item = items[tool];
    const family = item?.tool ?? item?.weapon;
    if (!family || def.tool !== family || !(node.hp > 0)) return false;
    const equipped = equippedWeapon();
    const activeTool = equipped?.kind === tool ? equipped : null;
    if (activeTool && !durability(activeTool)) return false;
    if (node.kind === "wood") return hitTree(node, now, tool, player);
    if (family === "pickaxe" && (!canUsePickaxe(tool) || miningDuration(node.kind, tool) === null)) return false;
    if (family === "axe") {
      if (now - (world.lastHit || 0) < axeInterval(now)) return false;
      world.lastHit = now;
    }
    if (!giveResource(def.reward ?? node.kind, def.reward ? [] : carriers)) return "full";
    if (activeTool && (family === "axe" || family === "pickaxe" || family === "knife")) spendWear(wearRecord(activeTool), 1);
    if (family === "pickaxe") awardMiningXp(tool, node.kind);
    if (--node.hp === 0 && !def.stump) {
      const environment = window.KervanciMapTest?.environment;
      node.respawnAt = now + settings.respawnMs * (environment?.regrowth(node.kind) ?? 1);
      if (environment && node.kind === "food") environment.ecology.forage = Math.max(0, environment.ecology.forage - 2);
    }
    save();
    render();
    return true;
  }

  function refill(now, canRefill = () => true) {
    let changed = false;
    for (const node of world.nodes) {
      if (node.kind === "wood") continue;
      if (!node.respawnAt || node.respawnAt > now || !canRefill(node)) continue;
      node.hp = kinds[node.kind].max;
      node.respawnAt = 0;
      changed = true;
    }
    if (changed) save();
  }

  // The Elewar slot rules: merge matching stacks, cap at 100, and round splits down.
  function transfer(source, target, half) {
    if (!canTransfer(source, target, half)) return false;
    const from = getStack(source);
    const to = getStack(target);
    const sourceSlots = groupSlots(source.group);
    const targetSlots = groupSlots(target.group);
    if (mustSwap(from, to)) {
      sourceSlots[source.index] = to;
      targetSlots[target.index] = from;
    } else {
      const moved = Math.min(splitCount(from, half), stackRoom(from, to));
      moveIntoStack(targetSlots, target.index, from, moved);
      removeFromStack(sourceSlots, source.index, moved);
    }
    save();
    render();
    return true;
  }

  const splitCount = (stack, half) => half && !items[stack.kind].liters ? Math.floor(stack.count / 2) : stack.count;
  const stackRoom = (from, to) => from.wear && to?.wear ? 0 :
    (items[from.kind].liters ? 1 : settings.stack) - (to?.count || 0);
  const mustSwap = (from, to) => to && (from.kind !== to.kind || (from.wear && to.wear));
  function canTransfer(source, target, half) {
    if ((source.group === "depot" || target.group === "depot") &&
        (!depot?.visible() || source.group !== target.group)) return false;
    if (source.group === target.group && source.index === target.index) return false;
    const from = getStack(source);
    const to = getStack(target);
    if (!from) return false;
    return mustSwap(from, to) ? !half : Math.min(splitCount(from, half), stackRoom(from, to)) > 0;
  }

  function mountTransferPlan(source, mountSlots, target, half, capacityGrams, sourceMountSlots = mountSlots) {
    const fromSlots = source.group === "mount" ? sourceMountSlots : world[source.group];
    const toMount = Number.isInteger(target);
    const toSlots = toMount ? mountSlots : world[target.group];
    const index = toMount ? target : target.index;
    if (!fromSlots || !toSlots || !Number.isInteger(index) || index < 0 || index >= toSlots.length ||
        (fromSlots === toSlots && source.index === index)) return null;
    const from = fromSlots[source.index];
    const to = toSlots[index];
    if (!from || (to && (to.kind !== from.kind || items[from.kind].liters))) return null;
    const room = fromSlots === toSlots ? Infinity : toMount
      ? capacityGrams - stackWeight(toSlots) : settings.capacityGrams - weight();
    const amount = fitQuantity(splitCount(from, half), from.kind, stackRoom(from, to), room);
    return amount ? { fromSlots, toSlots, from, to, index, amount } : null;
  }

  function transferMount(source, mountSlots, target, half, capacityGrams, sourceMountSlots) {
    const plan = mountTransferPlan(source, mountSlots, target, half, capacityGrams, sourceMountSlots);
    if (!plan) return false;
    const { fromSlots, toSlots, from, index, amount } = plan;
    moveIntoStack(toSlots, index, from, amount);
    removeFromStack(fromSlots, source.index, amount);
    save();
    render();
    return true;
  }

  function transferDepot(source, target, quantity, expectedKind) {
    if (!depot?.visible() || (source.group === target.group && source.index === target.index)) return false;
    const from = getStack(source);
    const to = getStack(target);
    const sourceSlots = groupSlots(source.group);
    const targetSlots = groupSlots(target.group);
    if (!sourceSlots || !targetSlots || !Number.isInteger(target.index) || target.index < 0 ||
        target.index >= targetSlots.length || !from || from.kind !== expectedKind ||
        !Number.isInteger(quantity) || quantity < 1 || (to && to.kind !== from.kind)) return false;
    const unitWeight = items[from.kind].grams;
    quantity = fitQuantity(Math.min(quantity, from.count), from.kind,
      stackRoom(from, to));
    if (source.group === "depot" && target.group !== "depot") {
      // Expired depots remain withdrawable; take as much as the bag can hold.
      quantity = Math.min(quantity, Math.floor(Math.max(0, settings.capacityGrams - weight()) / unitWeight));
      if (!quantity) return false;
    }
    if (target.group === "depot" && source.group !== "depot") {
      if (!depot.rented()) return false;
      quantity = fitQuantity(quantity, from.kind, Infinity, depot.capacity() - stackWeight(depot.items));
    }
    if (!quantity) return false;
    const weightDelta = unitWeight * quantity;
    if (target.group === "depot" && source.group !== "depot" &&
        (!depot.rented() || stackWeight(depot.items) + weightDelta > depot.capacity())) return false;
    moveIntoStack(targetSlots, target.index, from, quantity);
    removeFromStack(sourceSlots, source.index, quantity);
    save();
    render();
    return quantity;
  }

  const bag = document.getElementById("bag-dialog");
  const discardPrompt = document.getElementById("cargo-discard");
  const bagSlots = document.getElementById("bag-slots");
  const bagWeight = document.getElementById("bag-weight");
  const bagWeightRow = bagWeight.parentElement;
  const honeySlot = document.getElementById("honey-slot");
  const honeySlotCount = document.getElementById("honey-slot-count");
  const bagCapacity = document.getElementById("bag-capacity");
  const trash = document.createElement("button");
  trash.type = "button";
  trash.className = "inventory-trash";
  trash.textContent = "🗑️ Çöp kutusu";
  trash.title = "Bir yığını buraya sürükleyerek sil";
  bagSlots.after(trash);
  const modalQuick = document.createElement("div");
  modalQuick.className = "slots";
  modalQuick.setAttribute("aria-label", "Alt yuvalar");
  bagSlots.before(modalQuick);
  let drag = null;
  function clearInventoryDrag() {
    drag = null;
    window.dispatchEvent(new Event("kervanci-inventory-drag-end"));
  }
  let pendingDiscard = null;
  function cancelDiscard() {
    pendingDiscard = null;
    discardPrompt.hidden = true;
  }
  discardPrompt.addEventListener("click", event => {
    if (!event.target.matches("button") || !pendingDiscard) return;
    const { entry, stack, count } = pendingDiscard;
    if (event.target === discardPrompt.querySelector("button") &&
        getStack(entry) === stack && stack.count === count) {
      discard(entry);
      window.dispatchEvent(new CustomEvent("kervanci-cargo-feedback", { detail: { message: items[stack.kind].name + " silindi." } }));
    }
    cancelDiscard();
  });
  const zItems = ["honey", "chili"];
  const draggedZKind = () => drag && ["bag", "quick"].includes(drag.group) ? getStack(drag)?.kind : null;
  const canLoadZ = kind => zItems.includes(kind) && world.honeySlot < honeyCapacity &&
    (!world.honeySlot || world.zSlotKind === kind);
  function loadZ(source, half = false) {
    if (!source || !["bag", "quick"].includes(source.group)) return false;
    const stack = getStack(source);
    if (!stack || !zItems.includes(stack.kind)) return false;
    const requested = half ? Math.floor(stack.count / 2) : stack.count;
    if (!requested) return false;
    if (!world.honeySlot || world.zSlotKind === stack.kind) {
      const amount = Math.min(requested, honeyCapacity - world.honeySlot);
      if (!amount) return false;
      world.zSlotKind = stack.kind;
      world.honeySlot += amount;
      stack.count -= amount;
      if (!stack.count) world[source.group][source.index] = null;
    } else {
      // Stage the exchange so a full bag never loses either product.
      const amount = Math.min(requested, honeyCapacity);
      const groups = [world.quick, world.bag].map(group => group.map(slot => slot && { ...slot }));
      const from = groups[source.group === "quick" ? 0 : 1][source.index];
      from.count -= amount;
      if (!from.count) groups[source.group === "quick" ? 0 : 1][source.index] = null;
      let left = world.honeySlot;
      for (const empty of [false, true]) for (const group of groups) {
        for (let i = 0; i < group.length && left; i++) {
          const slot = group[i];
          if (empty ? slot !== null : slot?.kind !== world.zSlotKind) continue;
          const added = Math.min(left, settings.stack - (slot?.count || 0));
          if (!added) continue;
          group[i] = { kind: world.zSlotKind, count: (slot?.count || 0) + added };
          left -= added;
        }
      }
      if (left) return false;
      world.quick.splice(0, world.quick.length, ...groups[0]);
      world.bag.splice(0, world.bag.length, ...groups[1]);
      world.zSlotKind = stack.kind;
      world.honeySlot = amount;
    }
    save();
    render();
    return true;
  }
  function unloadZ(target, half = false) {
    if (!target || !["bag", "quick"].includes(target.group) || !world.honeySlot) return false;
    const group = world[target.group];
    if (target.index < 0 || target.index >= group.length) return false;
    const slot = group[target.index];
    const amount = half ? Math.floor(world.honeySlot / 2) : world.honeySlot;
    if (!amount) return false;
    if (slot && slot.kind !== world.zSlotKind) {
      if (half || !zItems.includes(slot.kind) || slot.count > honeyCapacity) return false;
      group[target.index] = { kind: world.zSlotKind, count: amount };
      world.zSlotKind = slot.kind;
      world.honeySlot = slot.count;
    } else {
      const moved = Math.min(amount, settings.stack - (slot?.count || 0));
      if (!moved) return false;
      group[target.index] = { kind: world.zSlotKind, count: (slot?.count || 0) + moved };
      world.honeySlot -= moved;
    }
    save();
    render();
    return true;
  }
  honeySlot.addEventListener("dragover", event => {
    if (zItems.includes(draggedZKind()) && (canLoadZ(draggedZKind()) || world.zSlotKind !== draggedZKind())) event.preventDefault();
  });
  honeySlot.addEventListener("drop", event => {
    const kind = draggedZKind();
    if (!zItems.includes(kind)) return;
    event.preventDefault();
    loadZ(drag, drag.half || event.shiftKey);
    drag = null;
  });
  honeySlot.addEventListener("dragstart", event => {
    if (!world.honeySlot) return event.preventDefault();
    drag = { group: "z", half: event.shiftKey };
    event.dataTransfer.setData("text/plain", "Kervancı Z");
    event.dataTransfer.effectAllowed = "move";
  });
  honeySlot.addEventListener("dragend", () => { drag = null; });
  honeySlot.addEventListener("click", () => {
    if (!world.honeySlot) return;
    const kind = world.zSlotKind;
    world.honeySlot--;
    if (!addItem(kind)) world.honeySlot++;
  });

  function discard(entry) {
    if (entry.group === "depot" || !getStack(entry)) return false;
    world[entry.group][entry.index] = null;
    save();
    render();
    return true;
  }

  function select(index) {
    if (items[inventoryStack(index)?.kind]?.shieldTier) world.shieldSlot = index;
    else world.selected = index;
    save();
    render();
  }

  function createEquipmentSlots(parent) {
    return ["shield", "weapon"].map(type => {
      const shield = type === "shield";
      const label = shield ? "Kalkan" : "Silah";
      const slot = document.createElement("button");
      slot.type = "button";
      slot.className = "equipment-slot";
      slot.dataset.equipment = type;
      const icon = document.createElement("img");
      icon.draggable = false;
      icon.alt = "";
      const value = document.createElement("strong");
      const tier = document.createElement("span");
      slot.append(icon, value, tier);
      parent.append(slot);

      slot.addEventListener("contextmenu", event => {
        event.preventDefault();
        if (shield) world.shieldSlot = null;
        else world.selected = -1;
        save();
        render();
      });
      function acceptsDrag() {
        if (!drag || !["quick", "bag"].includes(drag.group)) return false;
        const item = items[getStack(drag)?.kind];
        return Boolean(shield ? item?.shieldTier : item?.weapon);
      }
      slot.addEventListener("dragover", event => {
        event.preventDefault();
        const valid = acceptsDrag();
        slot.dataset.dropState = valid ? "ready" : "blocked";
        event.dataTransfer.dropEffect = valid ? "move" : "none";
      });
      slot.addEventListener("dragleave", () => { delete slot.dataset.dropState; });
      slot.addEventListener("drop", event => {
        event.preventDefault();
        delete slot.dataset.dropState;
        if (acceptsDrag()) select(drag.index + (drag.group === "bag" ? world.quick.length : 0));
        clearInventoryDrag();
      });
      return () => {
        const stack = shield ? equippedShield() : equippedWeapon();
        const item = items[stack?.kind];
        slot.dataset.weapon = item?.weapon || "";
        slot.dataset.broken = String(Boolean(item?.maxDurability && !durability(stack)));
        icon.hidden = !item;
        if (item) icon.src = assetRoot + item.icon;
        value.textContent = item ? (shield ? item.slashArmor + "/" + item.pierceArmor :
          item.damage?.toLocaleString("tr-TR", { maximumFractionDigits: 2 }) ?? "") : "";
        const level = item?.shieldTier ?? item?.weaponTier;
        tier.textContent = level ? "T" + level : "";
        const tooltip = item ? stackTooltip(stack) + "\nSağ tıkla çıkar" : label + " yuvası boş · " + label + " sürükle";
        if (parent.id === "equipment-hud") slot.dataset.tooltip = tooltip;
        else slot.title = tooltip;
        slot.setAttribute("aria-label", label + " · " + tooltip);
      };
    });
  }

  function createSlots(parent, group) {
    return groupSlots(group).map((_, index) => {
      const entry = { group, index };
      const slot = document.createElement("button");
      const image = document.createElement("img");
      const count = document.createElement("span");
      slot.type = "button";
      slot.className = "item-slot";
      slot.dataset.inventoryGroup = group;
      slot.dataset.inventoryIndex = String(index);
      image.alt = "";
      image.draggable = false;
      slot.append(image, count);
      parent.append(slot);
      slot.addEventListener("click", event => {
        if (bag.open) {
          bag.querySelector(".item-slot.is-inspected")?.classList.remove("is-inspected");
          slot.classList.toggle("is-inspected", Boolean(getStack(entry)));
        }
        if (event.shiftKey && depot?.visible()) {
          depot.split(entry);
        } else if (event.shiftKey && bag.open && group !== "depot") {
          const stack = world[group][index];
          if (!stack) return;
          const other = group === "quick" ? "bag" : "quick";
          const targets = world[other];
          const matching = targets.findIndex(target => target?.kind === stack.kind && target.count < settings.stack);
          const destination = matching >= 0 ? matching : targets.indexOf(null);
          if (destination >= 0) transfer(entry, { group: other, index: destination }, true);
        } else if (group === "quick") {
          select(index);
        }
      });
      slot.addEventListener("dragstart", event => {
        if (!getStack(entry)) return event.preventDefault();
        drag = { ...entry, half: event.shiftKey };
        slot.classList.add("is-dragging");
        window.dispatchEvent(new CustomEvent("kervanci-inventory-drag", { detail: drag }));
        event.dataTransfer.setData("text/plain", "Kervancı");
        event.dataTransfer.effectAllowed = "move";
      });
      slot.addEventListener("dragend", () => {
        slot.classList.remove("is-dragging");
        clearInventoryDrag();
      });
      slot.addEventListener("dragover", event => {
        if (!drag) return;
        event.preventDefault();
        const valid = drag.group === "z" || entry.group === "depot" || drag.group === "depot" ||
          canTransfer(drag, entry, drag.half || event.shiftKey);
        slot.dataset.dropState = valid ? "ready" : "blocked";
        event.dataTransfer.dropEffect = "move";
      });
      slot.addEventListener("dragleave", () => { delete slot.dataset.dropState; });
      slot.addEventListener("drop", event => {
        if (!drag) return;
        event.preventDefault();
        delete slot.dataset.dropState;
        const half = drag.half || event.shiftKey;
        if (drag.group === "z") {
          unloadZ(entry, half);
        } else if ((drag.group === "depot") !== (entry.group === "depot")) {
          depot.drop(drag, entry, half);
        } else {
          const moved = transfer(drag, entry, half);
          if (bag.open) window.dispatchEvent(new CustomEvent("kervanci-cargo-feedback", {
            detail: { message: moved ? "Eşya taşındı." : "Bu yuvaya taşınamadı.", blocked: !moved }
          }));
        }
        drag = null;
      });
      return { slot, image, count, entry };
    });
  }
  trash.addEventListener("dragover", event => {
    if (!drag || !["bag", "quick"].includes(drag.group)) return;
    event.preventDefault();
    event.dataTransfer.dropEffect = "move";
    trash.classList.add("is-target");
  });
  trash.addEventListener("dragleave", () => trash.classList.remove("is-target"));
  trash.addEventListener("drop", event => {
    if (!drag || !["bag", "quick"].includes(drag.group)) return;
    event.preventDefault();
    if (bag.open && getStack(drag)) {
      const stack = getStack(drag);
      pendingDiscard = { entry: drag, stack, count: stack.count };
      discardPrompt.querySelector("span").textContent = stack.count + " adet " + items[stack.kind].name + " silinsin mi?";
      discardPrompt.hidden = false;
      discardPrompt.querySelectorAll("button")[1].focus();
    } else {
      discard(drag);
    }
    drag = null;
    trash.classList.remove("is-target");
  });
  const equipmentViews = [
    ...createEquipmentSlots(document.getElementById("equipment-hud")),
    ...createEquipmentSlots(document.getElementById("equipment-bag"))
  ];
  const controls = [
    ...createSlots(document.getElementById("quick-slots"), "quick"),
    ...createSlots(modalQuick, "quick"),
    ...createSlots(bagSlots, "bag")
  ];
  function connectDepot(config, slotGrid) {
    depot = config;
    controls.push(...createSlots(slotGrid, "depot"));
    render();
  }
  function moveBagView(parent) {
    drag = null;
    if (parent) parent.append(bagWeightRow, bagCapacity, modalQuick, bagSlots, trash);
    else discardPrompt.before(bagWeightRow, bagCapacity, modalQuick, bagSlots, trash);
  }
  function render() {
    grantStarterItem("sword", "starterSwordGranted");
    grantStarterItem("pickaxe", "starterPickaxeGranted");
    grantStarterItem("bow", "starterBowGranted");
    grantStarterItem("arrow", "starterArrowsGranted", 20);
    for (const update of equipmentViews) update();
    for (const { slot, image, count, entry } of controls) {
      const stack = getStack(entry);
      slot.draggable = Boolean(stack);
      slot.dataset.toolIcon = stack ? items[stack.kind].tool || "" : "";
      const weapon = stack && (items[stack.kind]?.tool === "bow" ? "bow" : stack.kind);
      slot.dataset.weaponIcon = ["sword", "bow", "spear"].includes(weapon) ? weapon : "";
      image.hidden = !stack;
      if (stack) image.src = assetRoot + items[stack.kind].icon;
      slot.title = stackTooltip(stack);
      slot.setAttribute("aria-label", (entry.index + 1) + ". yuva · " + slot.title);
      count.textContent = stack && items[stack.kind].liters
        ? (stack.waterLiters || 0).toLocaleString("tr-TR", { maximumFractionDigits: 1 }) + "/" + items[stack.kind].liters + " L"
        : stack?.count || "";
      if (entry.group === "quick") slot.setAttribute("aria-pressed", String(world.selected === entry.index));
    }
    const grams = weight();
    honeySlotCount.textContent = world.honeySlot + "/" + honeyCapacity;
    honeySlot.draggable = Boolean(world.honeySlot);
    const zName = world.zSlotKind === "chili" ? "acı biber" : "bal";
    honeySlot.title = "Z yuvası · Bal veya acı biberden en fazla 5 adet. Çantaya sürükle veya bir adet almak için tıkla.";
    honeySlot.setAttribute("aria-label", "Z yuvası, " + world.honeySlot + "/" + honeyCapacity + " " + zName + ". Çantaya geri almak için tıkla.");
    honeySlot.style.backgroundImage = world.honeySlot ? 'url("' + assetRoot + items[world.zSlotKind].icon + '")' : "";
    const format = value => (value / 1000).toLocaleString("tr-TR");
    bagWeight.textContent = format(grams) + " / " + format(settings.capacityGrams) + " kg";
    bagCapacity.max = settings.capacityGrams;
    bagCapacity.value = grams;
    bagCapacity.dataset.load = grams >= settings.capacityGrams * .9 ? "high" : grams >= settings.capacityGrams * .7 ? "medium" : "low";
    depot?.changed();
    window.dispatchEvent(new Event("kervanci-inventory"));
  }
  bag.addEventListener("close", () => {
    drag = null;
    cancelDiscard();
    bag.querySelector(".item-slot.is-inspected")?.classList.remove("is-inspected");
  });
  render();
  window.KervanciKaynak = { durability, wearRecord, spendWear, wearEquipment, blockWithShield, takeEquippedWeapon, recoverEquipment, equippedWeapon, activeShieldTier, damageAfterArmor, settings, treeSettings, treeDrops, treeCutProfile, updateTrees, items, kinds, world, assetRoot, collect, miningDuration, refill, weight, addItem,
    treeTiers, bindTrees, treeWoodKinds, treeXp, resourceRadius, resourceHitRadius,
    itemRoom, storeItem, formatWeight, stackTooltip,
    transfer, transferDepot, bag, select, stackWeight, count, consume, takeArrow, render, getStack, connectDepot, moveBagView,
    recipes, craftAtCarpenter, processing, processAtStation, fitQuantity,
    toolRecipes, toolOrders, craftTool, refundTool, animalIntestines, equippedShield, arrowRecipes, selfShieldRecipes, selfToolRecipes, fieldToolRecipes,
    fieldOrderKey: kind => fieldToolRecipes[kind] ? "field:" + kind : kind,
    fieldTransaction: (kind, cargo = [], mode = "craft", material) => toolTransaction(kind, cargo, mode, material, false, true),
    previewSelfTool: kind => toolTransaction(kind, [], "preview", undefined, true),
    craftSelfTool: kind => toolTransaction(kind, [], "craft", undefined, true),
    saveSelfToolMaterials: kind => toolTransaction(kind, [], "deliver", undefined, true),
    refundSelfTool: kind => refundTool("self:" + kind),
    previewSelfShield: kind => toolTransaction(kind, [], "preview", undefined, true),
    craftSelfShield: kind => toolTransaction(kind, [], "craft", undefined, true),
    saveSelfShieldMaterials: kind => toolTransaction(kind, [], "deliver", undefined, true),
    refundSelfShield: kind => refundTool("self:" + kind),
    previewTool: (kind, cargo = []) => toolTransaction(kind, cargo, "preview"),
    deliverTool: (kind, cargo = [], material) => toolTransaction(kind, cargo, "deliver", material),
    completeTool: (kind, cargo = []) => toolTransaction(kind, cargo, "craft"),
    setMountCapacityResolver(resolver) { mountCapacity = resolver; },
    miningProgress, miningXp, lastMiningXp, changeMiningXp, miningMultiplier, miningKinds, effectiveMiningDuration, requiredPickaxe,
    nearbyFindChance, nearbyFindRadius, tryNearbyFind,
    skillXpTarget, pickaxeRequirement, canUsePickaxe, useMiningSupply, miningSkills, axeSkills, toolSkills, canUpgradeToolSkill,
    skillLevel, skillCost, upgradeMiningSkill, prepareEquipmentForUse, axeMultiplier,
    combatSkills, combatSkill, combatLevel, combatXp, combatGoal, combatCost,
    combatTime, awardCombatXp, upgradeCombatSkill, maxDurability, combatKey, combatUnlocked, weaponUsable,
    combatTierItem: (id, tier) => {
      const tierItem = id + tier;
      if (items[tierItem]?.weapon === id && items[tierItem].weaponTier === tier) return tierItem;
      return Object.keys(items).find(kind => items[kind].weapon === id && items[kind].weaponTier === tier);
    },
    eatHoney, useZItem, eatChili, canLoadZ, loadZ, unloadZ, axeInterval, honeyDurationMs, chiliDurationMs, movementSupplyMultiplier,
    transferMount, mountTransferPlan, clearInventoryDrag
  };
})();
