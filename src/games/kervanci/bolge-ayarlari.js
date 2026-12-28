"use strict";

window.KervanciRegionConfig = (() => {
  // Targets per million world pixels at 100% density. Each budget is independent.
  const limits = {
    trees: 28, rocks: 10, ores: 20, shrubs: 10, herbivores: 6, predators: 4,
    bandits: 3, water: 3, relief: 6
  };
  const maxTreesPerMap = 15;
  const tierBands = [
    [100, 0, 0, 0],
    [50, 50, 0, 0],
    [25, 40, 35, 0],
    [10, 20, 40, 30]
  ];
  const security = { green: "Yeşil", yellow: "Sarı", red: "Kırmızı", black: "Siyah" };
  // Risk never changes the resource tier bands. Rich deposits are a regional choice.
  const risk = {
    green:  { color: "#75ce94", predators: .18, power: .45, bandits: 0, hp: 0, damage: 0, sight: 0, ambush: 0, info: "Korunan yol · Eşkıya yok" },
    yellow: { color: "#ffd268", predators: 1, power: .8, bandits: .8, hp: 3, damage: 4, sight: 145, ambush: 0, info: "Düşük eşkıya ihtimali · Hafif tehdit" },
    red:    { color: "#ef7560", predators: 1.15, power: 1.15, bandits: 1.4, hp: 6, damage: 8, sight: 195, ambush: .4, info: "Eşkıya kampları · Pusu riski" },
    black:  { color: "#302939", predators: 1.35, power: 1.45, bandits: 2, hp: 9, damage: 12, sight: 235, ambush: .65, info: "Yoğun pusu · Çok güçlü düşmanlar" }
  };
  const surfaces = {
    caravan: { name: "Ana kervan yolu", speed: 1.2, energy: .8, color: "#f7d58c" },
    dirt: { name: "Toprak yol", speed: 1.1, energy: .9, color: "#d0ab70" },
    plain: { name: "Düz arazi", speed: 1, energy: 1, color: "#d4c49a" },
    scrub: { name: "Çalılık", speed: .85, energy: 1.15, color: "#749b52" },
    sand: { name: "Kumluk", speed: .75, energy: 1.3, color: "#e2a653" },
    rock: { name: "Kayalık", speed: .65, energy: 1.4, color: "#89786a" },
    steep: { name: "Dik yamaç", speed: .5, energy: 1.6, color: "#bd6348" },
    cliff: { name: "Uçurum", speed: 0, energy: 0, color: "#452923" },
    water: { name: "Su", speed: 0, energy: 0, color: "#43979b" }
  };
  const roads = {
    caravan: { name: "Ana kervan yolu", width: 64, surface: "caravan", color: "#e6bd85" },
    trade: { name: "Ticaret yolu", width: 50, surface: "dirt", color: "#dcb584" },
    dirt: { name: "Toprak yol", width: 38, surface: "dirt", color: "#c99765" },
    trail: { name: "Dar patika", width: 20, surface: "plain", color: "#cba370" },
    pass: { name: "Dağ geçidi", width: 28, surface: "plain", color: "#b49c80" },
    abandoned: { name: "Terk edilmiş yol", width: 26, surface: "plain", color: "#b28e66" }
  };
  const terrain = {
    surfaces, roads, energyPerUnit: .01, step: 24, playerRadius: 14,
    // Optional per-species multipliers, keyed by road type or natural surface.
    mountSpeed: { camel: {}, donkey: {}, horse: {}, mule: {} }
  };
  const densityLabels = {
    trees: "Ağaç", rocks: "Kaya", ores: "Maden", shrubs: "Çalı",
    herbivores: "Otçul", predators: "Yırtıcı", bandits: "Eşkıya",
    water: "Su kaynakları", relief: "Engebe", rare: "Nadir kaynak"
  };
  const fields = Object.keys(limits);
  // Densities follow limits above. Preferences only affect eligible items within a tier band.
  function biome(name, ground, vegetation, stone, heat, moisture, densities, trees, minerals) {
    const density = Object.fromEntries(fields.map((field, i) => [field, densities[i]]));
    density.rare = 20;
    return { name, ground, vegetation, stone, climate: { heat, moisture }, density, trees, minerals };
  }
  const biomes = {
    desert: biome("Çöl", "#dda96d", "#ad9b57", "#b47c50", 94, 7,
      [4, 20, 12, 10, 12, 16, 10, 5, 18], [1, 2], ["sandstone", "rockSalt"]),
    dunes: biome("Kum tepeleri", "#e6bb7a", "#c3a461", "#be864d", 93, 5,
      [2, 8, 3, 6, 8, 9, 8, 3, 52], [1, 2], ["sandstone"]),
    rock: biome("Kayalık arazi", "#bb9064", "#95904e", "#796958", 75, 17,
      [10, 85, 75, 16, 20, 35, 22, 10, 80], [2, 4], ["copper", "stone", "iron"]),
    mountain: biome("Dağlık arazi", "#b29a7c", "#71834f", "#665c57", 52, 30,
      [27, 92, 82, 18, 42, 52, 18, 22, 95], [4, 5], ["iron", "silver", "diamond"]),
    valley: biome("Vadi", "#caa775", "#849450", "#997555", 66, 49,
      [55, 38, 25, 65, 68, 22, 12, 50, 42], [3, 5], ["limestone", "tin"]),
    oasis: biome("Vaha", "#d4b073", "#76964c", "#a27e55", 80, 78,
      [76, 15, 8, 70, 57, 10, 8, 95, 12], [1, 3, 6], ["rockSalt", "limestone"]),
    acacia: biome("Akasya ovası", "#cda669", "#99a251", "#9f8259", 74, 37,
      [20, 15, 5, 52, 90, 40, 9, 30, 15], [2, 3, 8], ["sandstone", "lead"]),
    sidr: biome("Sidr vadisi", "#caa06b", "#78904b", "#927456", 62, 64,
      [85, 25, 15, 38, 70, 20, 12, 60, 35], [3, 2, 6], ["limestone", "copper"]),
    palms: biome("Hurma bahçeleri", "#d2b17c", "#739349", "#b28f63", 76, 68,
      [90, 10, 3, 38, 25, 5, 4, 85, 9], [1, 3], ["limestone", "rockSalt"]),
    wadi: biome("Kurumuş dere yatağı", "#c79963", "#a69457", "#99826c", 88, 16,
      [13, 58, 28, 32, 18, 28, 26, 9, 45], [2, 3], ["stone", "agate"]),
    farms: biome("Tarım arazileri", "#c69f63", "#91a353", "#a7865e", 58, 62,
      [42, 14, 6, 75, 43, 7, 3, 57, 8], [1, 5], ["limestone", "tin"]),
    basalt: biome("Volkanik taşlık", "#a68568", "#827e4c", "#544e4d", 84, 11,
      [6, 95, 90, 10, 7, 68, 34, 6, 85], [2, 4], ["stone", "gold", "agate"])
  };

  const defaults = {
    id: "", name: "Sidr Vadisi", width: 1920, height: 1440, tier: 4,
    biome: "sidr", seed: 721, security: "yellow", roads: 1, roadType: "caravan", neighbors: {}, landmarks: [],
    herbivoresType: "auto", predatorsType: "auto"
  };
  const bounds = { width: [960, 4096], height: [720, 3072], tier: [1, 8], seed: [0, 4294967295], roads: [0, 4] };
  function profileDensity(biome, tier) {
    const density = { ...biomes[biome].density };
    density.predators = Math.min(100, Math.round(density.predators * (.4 + .15 * tier)));
    return density;
  }
  function settings(input = {}) {
    const result = { ...defaults };
    for (const key of Object.keys(defaults)) {
      if (Object.hasOwn(input, key)) result[key] = input[key];
    }
    if (!Object.hasOwn(roads, result.roadType)) throw new Error("Yol türü geçersiz.");
    if (!result.neighbors || typeof result.neighbors !== "object" ||
        Object.values(result.neighbors).some(id => typeof id !== "string")) {
      throw new Error("Komşu bölgeler geçersiz.");
    }
    result.neighbors = { ...result.neighbors };
    if (!Object.hasOwn(biomes, result.biome) || !Object.hasOwn(security, result.security)) {
      throw new Error("Biyom veya güvenlik seçimi geçersiz.");
    }
    // Persistent regions can supply their own stable ID. Keep previews reproducible too.
    if (!Object.hasOwn(input, "id")) result.id = "hicaz-" + result.biome + "-t" + result.tier + "-" + result.seed;
    if (typeof result.name !== "string" || !result.name.trim() || result.name.length > 48 ||
        typeof result.id !== "string" || !result.id.trim()) throw new Error("Bölge adı ve kimliği gerekli.");
    for (const [field, [min, max]] of Object.entries(bounds)) {
      if (!Number.isInteger(result[field]) || result[field] < min || result[field] > max) {
        throw new Error("Boyut, seed, yol sayısı veya Tier sınırlarını kontrol et.");
      }
    }
    // These are road access points at the edge of a settlement or well.
    if (!Array.isArray(result.landmarks) || result.landmarks.length > 24) throw new Error("Yol hedefleri geçersiz.");
    result.landmarks = result.landmarks.map(({ type, x, y }) => {
      if (!["city", "village", "well", "oasis"].includes(type) || !Number.isInteger(x) || !Number.isInteger(y) ||
          x < 100 || y < 40 || x > result.width - 100 || y > result.height - 40) {
        throw new Error("Yol hedefi harita sınırlarının dışında veya tanımsız.");
      }
      return { type, x, y };
    });
    for (const group of ["herbivores", "predators"]) {
      const key = result[group + "Type"];
      if (key === "auto") continue;
      const animal = window.KervanciFauna.species[key];
      if (animal?.group !== group || animal.tier > result.tier) throw new Error("Hayvan bu bölgenin Tier seviyesine uygun değil.");
    }
    result.density = profileDensity(result.biome, result.tier);
    for (const key of Object.keys(result.density)) {
      if (input.density && Object.hasOwn(input.density, key)) result.density[key] = input.density[key];
    }
    for (const value of Object.values(result.density)) {
      if (!Number.isInteger(value) || value < 0 || value > 100) throw new Error("Yoğunluk 0–100 arasında olmalı.");
    }
    return result;
  }
  return { version: 4, limits, maxTreesPerMap, tierBands, biomes, security, risk, densityLabels, bounds, settings, terrain, profileDensity };
})();
