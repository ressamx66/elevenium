// Elewar — Oyun verileri ve yapılandırma sabitleri
window.ELEWAR_DATA = {
  id: "elewar",
  title: "Elewar",
  status: "Prototip / Yapım Aşamasında",
  description:
    "Dalga dalga gelen düşmanlara karşı arenada hayatta kalmaya çalıştığınız taktiksel aksiyon prototipi.",
  arena: {
    width: 800,
    height: 450,
    gridSize: 40
  },
  player: {
    radius: 14,
    speed: 230,
    maxHp: 100,
    color: "#58a6ff"
  },
  projectile: {
    radius: 5,
    speed: 160,
    speedMultiplier: 1.15,
    upgradeBaseCost: 3,
    upgradeCostStep: 2,
    magazineCapacity: 5,
    reloadMs: 300,
    cooldownMs: 220,
    color: "#e6edf3"
  },
  enemy: {
    baseSpeed: 75,
    speedPerWave: 10,
    radius: 13,
    spawnIntervalMs: 1150,
    goldPerKill: 1,
    color: "#f85149"
  }
};
