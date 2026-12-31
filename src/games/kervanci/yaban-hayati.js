"use strict";

window.KervanciFauna = (() => {
  // Baseline stats at the species' first eligible tier. Times are in seconds.
  const species = {
    stork: { name: "Leylek", tier: 5, habitat: "grass", max: 8, herd: 2, speed: 112, sight: 155,
      radius: 13, hp: 2, activity: "day", respawn: 65, loot: { gameMeat: 2, featherStork: 1 } },
    crow: { name: "Karga", tier: 4, habitat: "grass", max: 14, herd: 2, speed: 118, sight: 145,
      radius: 10, hp: 1, activity: "day", respawn: 55, loot: { featherCrow: 1 } },
    hawk: { name: "Kızıl şahin", tier: 7, habitat: "rock", max: 8, herd: 1, speed: 138, sight: 220,
      radius: 16, hp: 2, activity: "day", respawn: 72, aggression: 0, damage: 0, prey: [], loot: { featherHawk: 2 } },
    oriole: { name: "Sarıasma", tier: 6, habitat: "grass", max: 18, herd: 2, speed: 124, sight: 128,
      radius: 9, hp: 1, activity: "day", respawn: 52, loot: { featherOriole: 1 } },
    kingfisher: { name: "Yalıçapkını", tier: 8, habitat: "water", max: 10, herd: 1, speed: 132, sight: 145,
      radius: 9, hp: 1, activity: "day", respawn: 58, loot: { featherKingfisher: 1 } },
    lark: { name: "Çöl toygarı", tier: 2, habitat: "dry", max: 24, herd: 3, speed: 132, sight: 120,
      radius: 8, hp: 1, activity: "day", respawn: 48, loot: { featherLark: 1 } },
    quail: { name: "Bıldırcın", tier: 1, habitat: "dry", max: 28, herd: 4, speed: 106, sight: 105,
      radius: 8, hp: 1, activity: "day", respawn: 45, loot: { gameMeat: 1, featherQuail: 1 } },
    partridge: { name: "Keklik", tier: 3, habitat: "dry", max: 20, herd: 3, speed: 128, sight: 125,
      radius: 10, hp: 2, activity: "day", respawn: 52, loot: { gameMeat: 2, featherPartridge: 1 } },
    rabbit: { name: "Tavşan", tier: 1, habitat: "grass", max: 40, herd: 3, speed: 163, sight: 135,
      radius: 9, hp: 1, activity: "both", respawn: 32, loot: { gameMeat: 1 } },
    gazelle: { name: "Ceylan", tier: 1, habitat: "plain", max: 48, herd: 6, speed: 184, sight: 160,
      radius: 13, hp: 2, activity: "day", respawn: 50, loot: { gameMeat: 2, hide: 1 } },
    ibex: { name: "Yaban keçisi", tier: 1, habitat: "rock", max: 36, herd: 5, speed: 147, sight: 145,
      radius: 14, hp: 3, activity: "day", respawn: 56, loot: { gameMeat: 2, hide: 1 } },
    deer: { name: "Geyik", tier: 2, habitat: "grass", max: 40, herd: 5, speed: 177, sight: 165,
      radius: 14, hp: 3, activity: "day", respawn: 55, loot: { gameMeat: 3, hide: 1 } },
    fox: { name: "Tilki", tier: 1, habitat: "grass", max: 18, herd: 1, speed: 157, sight: 150,
      radius: 12, hp: 3, activity: "both", respawn: 48, aggression: 0, damage: 1, prey: ["rabbit"], loot: { hide: 1 } },
    wolf: { name: "Kurt", tier: 2, habitat: "plain", max: 25, herd: 4, speed: 155, sight: 245,
      radius: 15, hp: 5, activity: "night", respawn: 70, aggression: .85, damage: 4, loot: { hide: 2 } },
    hyena: { name: "Sırtlan", tier: 3, habitat: "dry", max: 18, herd: 3, speed: 142, sight: 215,
      radius: 15, hp: 6, activity: "night", respawn: 70, aggression: .8, damage: 5, loot: { hide: 2 } },
    leopard: { name: "Arap parsı", tier: 4, habitat: "rock", max: 10, herd: 1, speed: 159, sight: 235,
      radius: 17, hp: 8, activity: "both", respawn: 85, aggression: .9, damage: 8, loot: { hide: 3 } },
    lion: { name: "Aslan", tier: 5, habitat: "plain", max: 8, herd: 1, speed: 151, sight: 250,
      radius: 22, hp: 14, activity: "both", respawn: 100, aggression: .95, damage: 12, loot: { hide: 4 } },
    snake: { name: "Yılan", tier: 2, habitat: "rock", max: 18, herd: 1, speed: 96, sight: 118,
      radius: 10, hp: 2, activity: "both", respawn: 46, aggression: .6, damage: 3, prey: ["rabbit"], loot: { venom: 1 } },
    scorpion: { name: "Akrep", tier: 1, habitat: "rock", max: 20, herd: 1, speed: 76, sight: 90,
      radius: 9, hp: 1, activity: "night", respawn: 40, aggression: .65, damage: 2, prey: [], loot: { venom: 1 } },
    vulture: { name: "Akbaba", tier: 2, habitat: "dry", max: 12, herd: 2, speed: 132, sight: 170,
      radius: 11, hp: 2, activity: "day", respawn: 60, aggression: 0, damage: 0, prey: [], loot: { plume: 2 } }
  };
  for (const def of Object.values(species)) {
    def.group = def.aggression == null ? "herbivores" : "predators";
    def.aggression ??= 0;
    def.flees = !def.aggression;
  }
  const profiles = {
    desert: [["rabbit", "gazelle", "crow", "lark", "quail", "partridge"], ["scorpion", "snake", "vulture", "fox", "hawk"]],
    dunes: [["rabbit", "gazelle", "crow", "lark", "quail", "partridge"], ["snake", "scorpion", "vulture"]],
    rock: [["ibex", "rabbit"], ["leopard", "snake", "scorpion", "vulture"]],
    mountain: [["ibex", "deer"], ["wolf", "leopard", "vulture", "fox", "hawk"]],
    valley: [["gazelle", "deer", "rabbit", "crow"], ["fox", "wolf", "hyena", "hawk"]],
    oasis: [["gazelle", "rabbit", "deer", "crow", "kingfisher"], ["snake", "fox", "hyena"]],
    acacia: [["gazelle", "rabbit", "deer", "crow", "oriole"], ["hyena", "lion", "wolf", "fox"]],
    sidr: [["gazelle", "deer", "rabbit", "crow"], ["leopard", "fox", "wolf", "lion"]],
    palms: [["stork", "rabbit", "gazelle", "crow", "oriole"], ["fox", "snake", "scorpion"]],
    wadi: [["ibex", "rabbit", "crow", "kingfisher"], ["snake", "vulture", "scorpion", "hyena", "hawk"]],
    farms: [["stork", "rabbit", "deer", "gazelle", "crow", "oriole"], ["fox", "wolf"]],
    basalt: [["ibex", "rabbit"], ["scorpion", "snake", "wolf", "vulture"]]
  };

  function suitability(habitat, p) {
    if (habitat === "rock") return .75 * p.rockiness + .25 * p.slope;
    if (habitat === "plain") return 1 - .5 * p.rockiness - .3 * p.vegetation - .35 * p.slope;
    if (habitat === "dry") return .8 * (1 - p.moisture) + .2 * p.rockiness;
    if (habitat === "water") return .65 * p.moisture + .35 * Math.max(0, 1 - (p.waterDistance ?? 800) / 800);
    return p.vegetation;
  }

  function populate(map, count, sites, available, reserve, random) {
    const population = [], counts = {};
    const groups = ["herbivores", "predators"];
    for (const [index, group] of groups.entries()) {
      const override = map[group + "Type"];
      const types = (override === "auto" ? profiles[map.biome][index] : [override])
        .filter(id => species[id].tier <= map.tier);
      let left = count(group), herd = 0;
      const preference = new Map();
      while (left > 0 && types.length) {
        const type = types[herd % types.length], def = species[type];
        const capacity = def.max - (counts[type] || 0);
        if (!capacity) { types.splice(herd % types.length, 1); continue; }
        const size = Math.min(left, capacity, def.herd);
        if (!preference.has(type)) {
          const ranked = [];
          for (const site of sites) {
            if (def.aggression && Math.hypot(site.x - map.spawn.x, site.y - map.spawn.y) < def.sight + 65) continue;
            ranked.push({ site, score: suitability(def.habitat, site) + random() * .32 });
          }
          ranked.sort((a, b) => b.score - a.score);
          preference.set(type, ranked);
        }
        const ranked = preference.get(type);
        const leader = ranked.find(({ site }) => available(site.x, site.y, 62))?.site;
        if (!leader) { types.splice(herd % types.length, 1); continue; }
        const members = [leader];
        reserve(leader);
        if (size > 1) {
          const nearby = [];
          for (const { site, score } of ranked) {
            const d = Math.hypot(site.x - leader.x, site.y - leader.y);
            if (d >= 62 && d <= 170) nearby.push({ site, score: score - d / 145 });
          }
          nearby.sort((a, b) => b.score - a.score);
          for (const { site } of nearby) {
            if (!available(site.x, site.y, 62)) continue;
            reserve(site);
            members.push(site);
            if (members.length >= size) break;
          }
        }
        for (const site of members) {
          // Feather-bearing birds have a fixed species tier matching their feather.
          const rolledTier = Math.max(def.tier, map.tier - Math.floor(random() * 2));
          const tier = Object.keys(def.loot).some(key => key.startsWith("feather")) ? def.tier : rolledTier;
          population.push({ id: map.id + "-animal-" + population.length, type, species: def.name, tier, group,
            herd: group + "-" + herd, x: site.x, y: site.y });
        }
        counts[type] = (counts[type] || 0) + members.length;
        left -= members.length;
        herd++;
      }
    }
    return population;
  }
  // Older corpses used a generic plume. Its species is still known on the map.
  function restoreDrops(type, drops) {
    if (!drops || !drops.plume) return drops;
    const feather = Object.keys(species[type]?.loot || {}).find(key => key.startsWith("feather"));
    if (!feather) return drops;
    const result = { ...drops, [feather]: (drops[feather] || 0) + drops.plume };
    delete result.plume;
    return result;
  }
  return { species, profiles, populate, restoreDrops };
})();
