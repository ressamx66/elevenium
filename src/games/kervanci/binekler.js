"use strict";

window.KervanciMounts = (() => {
  const limit = 8;
  const terrains = { meadow: "Çayır", desert: "Çöl", rock: "Kayalık", forest: "Orman", road: "Yol" };
  const periods = { day: "Gündüz", night: "Gece" };

  function species(group, name, title, description, icon, price, speed, kg, waterLiters, waterHours,
    day, night, meadow, desert, rock, forest, road) {
    const terrain = { meadow, desert, rock, forest, road };
    const best = Object.keys(terrain).reduce((a, b) => terrain[b] > terrain[a] ? b : a);
    return { group, name, title, description, icon: "../../../assets/image/hayvan/yeni_hayvan/pazar/" + icon + ".png",
      price, speed, capacityGrams: kg * 1000, waterLiters, waterHours, day, night, terrain, best };
  }

  // Price, speed, kg, litres, hours, day, night, meadow, desert, rock, forest, road.
  const catalog = {
    donkey: species("other", "Eşek", "Sabırlı Yolcu",
      "Az su tüketir. Kayalık yollarda hız kazanan ekonomik bir yol arkadaşıdır.",
      "esek", 150, 1, 120, 10, 6, 0, -5, 5, -10, 15, 5, 0),
    camel: species("camels", "Deve", "Çölün Efendisi",
      "Kumda hız kazanır ve uzun çöl yolculuklarında susuzluğa dayanır.",
      "deve", 750, 1.30, 300, 20, 14, 5, -5, 0, 25, -10, -15, 0),
    horse: species("horses", "Kırat", "Güneşin Kanatları",
      "Gündüz açık çayırlarda hızlanır. Gece yolculuklarında temposu düşer.",
      "at", 450, 2, 180, 30, 4, 15, -10, 15, -15, -10, 0, 10),
    chestnut: species("horses", "Kızıl At", "Kızıl Fırtına",
      "Yüksek temel hızıyla sıcak, açık arazilerde ve yollarda öne çıkar.",
      "kizil-at", 450, 2.10, 170, 30, 5, 5, -5, 10, 5, -10, 0, 10),
    blackHorse: species("horses", "Yağız At", "Gecenin Gölgesi",
      "Karanlıkta hız kazanır. Orman yollarında gece yolculukları için idealdir.",
      "yagiz-at", 450, 2, 180, 30, 4, 0, 15, 5, -10, 0, 10, 10),
    bayHorse: species("horses", "Doru At", "Alacakaranlık",
      "Siyah bacaklı Doru At geceleri de temposunu korur. Farklı arazilerde dengeli ilerler.",
      "doru-at", 450, 2.05, 190, 30, 5, 0, 0, 5, -5, 5, 5, 10),
    mustang: species("horses", "Mustang", "Vahşi Ruh",
      "Kayalık ve engebeli arazilerde çevik adımlarıyla hız kazanır.",
      "mustang", 450, 2.10, 160, 25, 7, 0, -5, 15, 0, 20, 10, 0),
    bactrian: species("camels", "Çift Hörgüçlü Deve", "Kervan Ustası",
      "Ağır yükleri uzun mesafeler boyunca taşır. Susuzluğa en dayanıklı binektir.",
      "cift-horguclu-deve", 750, 1.20, 380, 25, 16, 0, 0, 0, 15, 10, -15, -5),
    ostrich: species("other", "Devekuşu", "Rüzgâr Ayak",
      "Açık arazide çok hızlı koşar. Hafif yüklerle yolculuk için uygundur.",
      "devekusu", 650, 2.30, 90, 15, 8, 5, -15, 20, 10, -25, -20, 5),
    elephant: species("other", "Fil", "Yürüyen Kale",
      "En yüksek yük kapasitesine sahiptir. Yavaş ilerler ve çok su tüketir.",
      "fil", 1500, .90, 1000, 50, 6, 0, -10, 0, -20, -15, 15, 0)
  };
  // Higher agility increases turning rate and reduces speed loss in bends.
  const agility = { ostrich: 150, mustang: 95, chestnut: 85, blackHorse: 85, horse: 80,
    bayHorse: 80, donkey: 55, camel: 45, bactrian: 35, elephant: 20 };
  for (const [type, value] of Object.entries(agility)) catalog[type].agility = value;

  function steer(animal, heading, desired, dt, sprinting = false) {
    const difference = Math.atan2(Math.sin(desired - heading), Math.cos(desired - heading));
    const rate = (.8 + animal.agility * .032) * (sprinting ? .82 : 1);
    const turn = Math.min(Math.abs(difference), rate * Math.max(0, dt));
    const next = heading + Math.sign(difference) * turn;
    const remaining = Math.abs(difference) - turn;
    // Pivot before moving when the requested direction is behind the mount.
    const alignment = remaining >= Math.PI / 2 ? 0 : Math.cos(remaining) ** 2;
    const loss = Math.max(.05, Math.min(.55, .12 + (110 - animal.agility) * .0035));
    const bend = Math.min(1, Math.abs(difference) / (Math.PI / 2));
    return { heading: next, remaining, speedFactor: alignment * (1 - loss * bend) };
  }

  const forMount = mount => catalog[mount?.type] ?? catalog.donkey;
  const resale = animal => Math.floor(animal.price * .75);
  const periodAt = minute => minute < 360 || minute >= 1080 ? "night" : "day";
  const surfaces = { plain: "meadow", scrub: "forest", rock: "rock", steep: "rock",
    sand: "desert", dirt: "road", caravan: "road" };

  function terrainAt(surface) {
    // Worn grass (rank 1) is not yet a path.
    if (surface?.road || surface?.track >= 2) return "road";
    return surfaces[surface?.key] ?? null;
  }

  function speed(animal, period, terrain, factor = 1) {
    return animal.speed * (1 + animal[period] / 100) * (1 + (animal.terrain[terrain] ?? 0) / 100) * factor;
  }

  function waterPercent(mount) {
    return Math.round(100 * Math.max(0, 1 - mount.travelSinceWater / forMount(mount).waterHours));
  }

  const slowdownHours = 2;
  function waterSpeedFactor(hours, animal) {
    const overdue = Math.min(slowdownHours, Math.max(0, hours - animal.waterHours));
    return 1 - .3 * overdue / slowdownHours;
  }

  // Only draw from the shared supply once a complete ration is available.
  function travel(mount, hours, getWaterskins) {
    const animal = forMount(mount);
    const elapsed = Math.min(animal.waterHours + slowdownHours, mount.travelSinceWater + hours);
    mount.travelSinceWater = elapsed;
    if (!hours || elapsed < animal.waterHours) return elapsed;
    const skins = getWaterskins();
    const available = skins.reduce((sum, stack) => sum + (stack.waterLiters || 0), 0);
    if (available < animal.waterLiters) return elapsed;
    let needed = animal.waterLiters;
    for (const stack of skins) {
      const drawn = Math.min(needed, stack.waterLiters || 0);
      stack.waterLiters -= drawn;
      needed -= drawn;
      if (needed <= 0) break;
    }
    mount.travelSinceWater = 0;
    return 0;
  }

  function nextId(mounts) {
    mounts.lastId = (mounts.lastId || 0) + 1;
    return "mount-" + mounts.lastId;
  }

  function prepare(mounts) {
    mounts.inventory ||= Array(8).fill(null);
    mounts.list ||= [];
    while (mounts.list.length < limit) mounts.list.push(null);
    // Preserve legacy animals in slots 9 and 10 and the slots of parked mounts.
    while (!mounts.parked && mounts.list.length > limit && !mounts.list.at(-1)) mounts.list.pop();
    if (mounts.donkey && !mounts.list.some(Boolean)) mounts.list[0] = { type: "donkey" };
    const all = [...mounts.list, ...(mounts.parked?.animals ?? []).map(entry => entry.mount)];
    for (const mount of all) {
      const id = mount?.id;
      if (/^mount-\d+$/.test(id)) mounts.lastId = Math.max(mounts.lastId || 0, Number(id.slice(6)));
    }
    const seen = new Set();
    all.forEach((mount, index) => {
      if (!mount) return;
      if (!mount.id || seen.has(mount.id)) {
        mount.id = nextId(mounts);
      }
      seen.add(mount.id);
      mount.inventory ||= index === 0 ? mounts.inventory : Array(8).fill(null);
      mount.travelSinceWater ??= 0;
    });
  }

  function saleBlock(mounts, index) {
    if (!mounts.list[index]) return "Binek burada değil.";
    if (mounts.parked) return "Önce kervanı birleştir.";
    if (mounts.riding === index) return "Önce binekten in.";
    if (mounts.list[index].inventory.some(Boolean)) return "Önce yükü boşalt.";
    return "";
  }

  function sell(state, id) {
    const mounts = state.mounts;
    const index = mounts.list.findIndex(mount => mount && mount.id === id);
    if (saleBlock(mounts, index)) return null;
    const animal = forMount(mounts.list[index]);
    mounts.list[index] = null;
    mounts.donkey = mounts.list.some(mount => mount?.type === "donkey");
    if (mounts.lastRidden === index) mounts.lastRidden = null;
    state.dirhem += resale(animal);
    return index;
  }

  function addMount(mounts, type) {
    if (mounts.parked || mounts.list.filter(Boolean).length >= limit) return null;
    const slot = mounts.list.findIndex((mount, index) => !mount && index < limit);
    if (slot < 0) return null;
    mounts.list[slot] = { id: nextId(mounts), type, inventory: Array(8).fill(null), travelSinceWater: 0 };
    return slot;
  }

  function buy(state, type) {
    const animal = catalog[type];
    if (!animal || state.dirhem < animal.price) return null;
    const slot = addMount(state.mounts,type);
    if (slot !== null) state.dirhem -= animal.price;
    return slot;
  }

  function tameBlock(mounts, debug=false) {
    if (mounts.meadowTamed && !debug) return "Yeni vahşi Mustang henüz gelmedi.";
    if (mounts.parked) return "Önce kervanı birleştir.";
    if (mounts.list.filter(Boolean).length >= limit) return "Mustang için bir binek yuvası boşalt.";
    return "";
  }

  function tameMustang(mounts, debug=false) {
    if (tameBlock(mounts,debug)) return null;
    const slot = addMount(mounts,"mustang");
    // The meadow has one wild horse. Buying or selling other Mustangs is independent.
    if (slot !== null && !debug) mounts.meadowTamed = true;
    return slot;
  }

  function refreshMustang(mounts,minutes) {
    if (!mounts.meadowTamed) return false;
    mounts.mustangReturnsAt ??= minutes+1440;
    if (minutes<mounts.mustangReturnsAt) return false;
    mounts.meadowTamed=false;
    delete mounts.mustangReturnsAt;
    return true;
  }

  return { catalog, limit, terrains, periods, steer, forMount, resale, periodAt, terrainAt, speed,
    waterPercent, waterSpeedFactor, travel, prepare, saleBlock, sell, buy, tameBlock, tameMustang, refreshMustang };
})();
