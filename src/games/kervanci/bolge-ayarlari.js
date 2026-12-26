"use strict";

window.KervanciRegionConfig = (() => {
  // Targets per million world pixels at 100% density. Each budget is independent.
  const limits = {
    trees: 28, rocks: 10, ores: 20, shrubs: 10, herbivores: 6, predators: 4,
    bandits: 3, water: 3, relief: 6
  };
  const tierBands = [
    [100, 0, 0, 0],
    [50, 50, 0, 0],
    [25, 40, 35, 0],
    [10, 20, 40, 30]
  ];
  const security = { green: "Yeşil", yellow: "Sarı", red: "Kırmızı", black: "Siyah" };
  const densityLabels = {
    trees: "Ağaç", rocks: "Kaya", ores: "Maden", shrubs: "Çalı",
    herbivores: "Otçul", predators: "Yırtıcı", bandits: "Eşkıya",
    water: "Su kaynakları", relief: "Engebe", rare: "Nadir kaynak"
  };
  const fields = Object.keys(limits);
  // Densities follow limits above. Preferences only affect eligible items within a tier band.
  function biome(name, ground, vegetation, stone, heat, moisture, densities, trees, minerals, fauna) {
    const density = Object.fromEntries(fields.map((field, i) => [field, densities[i]]));
    density.rare = 20;
    return { name, ground, vegetation, stone, climate: { heat, moisture }, density, trees, minerals, fauna };
  }
  const biomes = {
    desert: biome("Çöl", "#dda96d", "#ad9b57", "#b47c50", 94, 7,
      [4, 20, 12, 10, 12, 16, 10, 5, 18], [1, 2], ["sandstone", "rockSalt"], ["Tavşan", "Akrep"]),
    dunes: biome("Kum tepeleri", "#e6bb7a", "#c3a461", "#be864d", 93, 5,
      [2, 8, 3, 6, 8, 9, 8, 3, 52], [1, 2], ["sandstone"], ["Tavşan", "Yılan"]),
    rock: biome("Kayalık arazi", "#bb9064", "#95904e", "#796958", 75, 17,
      [10, 85, 75, 16, 20, 35, 22, 10, 80], [2, 4], ["copper", "stone", "iron"], ["Yaban keçisi", "Arap parsı"]),
    mountain: biome("Dağlık arazi", "#b29a7c", "#71834f", "#665c57", 52, 30,
      [27, 92, 82, 18, 42, 52, 18, 22, 95], [4, 5], ["iron", "silver", "diamond"], ["Yaban keçisi", "Kurt"]),
    valley: biome("Vadi", "#caa775", "#849450", "#997555", 66, 49,
      [55, 38, 25, 65, 68, 22, 12, 50, 42], [3, 5], ["limestone", "tin"], ["Ceylan", "Tilki"]),
    oasis: biome("Vaha", "#d4b073", "#76964c", "#a27e55", 80, 78,
      [76, 15, 8, 70, 57, 10, 8, 95, 12], [1, 3, 6], ["rockSalt", "limestone"], ["Ceylan", "Yılan"]),
    acacia: biome("Akasya ovası", "#cda669", "#99a251", "#9f8259", 74, 37,
      [20, 15, 5, 52, 90, 40, 9, 30, 15], [2, 3, 8], ["sandstone", "lead"], ["Ceylan", "Sırtlan"]),
    sidr: biome("Sidr vadisi", "#caa06b", "#78904b", "#927456", 62, 64,
      [85, 25, 15, 38, 70, 20, 12, 60, 35], [3, 2, 6], ["limestone", "copper"], ["Ceylan", "Arap parsı"]),
    palms: biome("Hurma bahçeleri", "#d2b17c", "#739349", "#b28f63", 76, 68,
      [90, 10, 3, 38, 25, 5, 4, 85, 9], [1, 3], ["limestone", "rockSalt"], ["Tavşan", "Tilki"]),
    wadi: biome("Kurumuş dere yatağı", "#c79963", "#a69457", "#99826c", 88, 16,
      [13, 58, 28, 32, 18, 28, 26, 9, 45], [2, 3], ["stone", "agate"], ["Yaban keçisi", "Yılan"]),
    farms: biome("Tarım arazileri", "#c69f63", "#91a353", "#a7865e", 58, 62,
      [42, 14, 6, 75, 43, 7, 3, 57, 8], [1, 5], ["limestone", "tin"], ["Tavşan", "Tilki"]),
    basalt: biome("Volkanik taşlık", "#a68568", "#827e4c", "#544e4d", 84, 11,
      [6, 95, 90, 10, 7, 68, 34, 6, 85], [2, 4], ["stone", "gold", "agate"], ["Yaban keçisi", "Akrep"])
  };

  const defaults = {
    id: "", name: "Sidr Vadisi", width: 1920, height: 1440, tier: 4,
    biome: "sidr", seed: 721, security: "yellow", roads: 1, neighbors: {}
  };
  const bounds = { width: [960, 4096], height: [720, 3072], tier: [1, 8], seed: [0, 4294967295], roads: [0, 4] };
  function settings(input = {}) {
    const result = { ...defaults };
    for (const key of Object.keys(defaults)) {
      if (Object.hasOwn(input, key)) result[key] = input[key];
    }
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
    result.density = { ...biomes[result.biome].density };
    for (const key of Object.keys(result.density)) {
      if (input.density && Object.hasOwn(input.density, key)) result.density[key] = input.density[key];
    }
    for (const value of Object.values(result.density)) {
      if (!Number.isInteger(value) || value < 0 || value > 100) throw new Error("Yoğunluk 0–100 arasında olmalı.");
    }
    return result;
  }
  return { version: 1, limits, tierBands, biomes, security, densityLabels, bounds, settings };
})();
