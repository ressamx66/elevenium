// Elewar — Oyun verileri ve yapılandırma sabitleri
window.ELEWAR_DATA = {
  id: "elewar",
  title: "Elewar",
  status: "Prototip / Yapım Aşamasında",
  description:
    "Dalga dalga gelen düşmanlara karşı arenada hayatta kalmaya çalıştığınız taktiksel aksiyon prototipi.",
  arena: {
    width: 1280,
    height: 720,
    gridSize: 40,
    waveGraceSeconds: 10
  },
  ruby: {
    perScore: 1000
  },
  rubyMine: {
    vein: {
      radius: 26,
      margin: 60,
      pieceHpStep: 40,
      pieceValue: 0.1
    },
    circle: {
      radius: 110,
      targetHp: 100,
      targetRadius: 18,
      postBossSeconds: 10,
      boostMultiplier: 2,
      pieceValue: 0.1,
      pieceMin: 3,
      pieceMax: 5
    }
  },
  goldVein: {
    hp: 100,
    dropStepHp: 10,
    dropAmount: 3,
    destroyBonus: 10,
    radius: 26,
    margin: 60
  },
  resources: {
    margin: 70,
    respawnSeconds: 60,
    kinds: [
      {
        key: "wood",
        name: "Odun",
        color: "#a5713c",
        count: 7,
        src: "../../../assets/image/kaynak/k-agac.png",
        w: 56,
        h: 57,
        radius: 26,
        hits: 10
      },
      {
        key: "stone",
        name: "Taş",
        color: "#9aa4b2",
        count: 6,
        src: "../../../assets/image/kaynak/04_h-stone.png",
        w: 62,
        h: 41,
        radius: 24,
        hits: 10
      },
      {
        key: "food",
        name: "Gıda",
        color: "#7bc96f",
        count: 5,
        src: "../../../assets/image/kaynak/k-berry.png",
        w: 64,
        h: 34,
        radius: 24,
        hits: 5
      },
      {
        key: "copper",
        name: "Bakır",
        color: "#d97757",
        count: 3,
        src: "../../../assets/image/kaynak/07_h-bakir.png",
        w: 64,
        h: 57,
        radius: 24,
        hits: 10
      },
      {
        key: "iron",
        name: "Demir",
        color: "#8b949e",
        count: 3,
        src: "../../../assets/image/kaynak/08_h-demir.png",
        w: 64,
        h: 60,
        radius: 24,
        hits: 12
      },
      {
        key: "gold",
        name: "Altın",
        color: "#e3b341",
        count: 2,
        src: "../../../assets/image/kaynak/10_h-gold.png",
        w: 66,
        h: 54,
        radius: 24,
        hits: 14
      },
      {
        key: "diamond",
        name: "Elmas",
        color: "#79c0ff",
        count: 2,
        src: "../../../assets/image/kaynak/12_h-dia.png",
        w: 64,
        h: 57,
        radius: 24,
        hits: 16
      }
    ]
  },
  tools: {
    stonePickaxe: {
      name: "Taş Kazma",
      woodCost: 30,
      stoneCost: 10
    }
  },
  weapons: {
    defaultName: "Tabanca",
    barrelSingleName: "Tekli",
    rifle: {
      name: "Tüfek",
      cost: 5,
      damage: 10
    },
    twinBarrel: {
      name: "İkiz Namlu",
      barrelName: "İkili",
      cost: 2,
      barrelOffset: 6
    },
    tripleBarrel: {
      name: "Üçlü Namlu",
      barrelName: "Üçlü",
      cost: 3,
      barrelOffset: 6
    },
    minigun: {
      name: "Minigun",
      cost: 8,
      damage: 4,
      cooldownMs: 80,
      spinUpMs: 600,
      ammoPacks: [
        { rounds: 25, cost: 25 },
        { rounds: 100, cost: 95 }
      ]
    },
    laser: {
      name: "Lazer",
      cost: 10,
      tickDamage: 3,
      tickSeconds: 0.1,
      beamWidth: 4,
      energyMax: 100,
      drainPerSecond: 12,
      regenPerSecond: 18,
      overheatSeconds: 1.5,
      color: "#5ee6ff"
    },
    grenade: {
      name: "El Bombası",
      cost: 6,
      damage: 30,
      radius: 90,
      throwSpeed: 340,
      throwRange: 280,
      fuseSeconds: 1.2,
      cooldownMs: 600,
      packs: [
        { count: 3, cost: 20 },
        { count: 8, cost: 48 }
      ]
    },
    mine: {
      name: "Mayın",
      cost: 7,
      damage: 40,
      radius: 110,
      triggerRadius: 16,
      armSeconds: 0.8,
      placeCooldownMs: 900,
      maxActive: 5,
      packs: [
        { count: 3, cost: 22 },
        { count: 8, cost: 55 }
      ]
    },
    freezeBomb: {
      name: "Buz Bombası",
      cost: 8,
      durationSeconds: 5,
      cooldownMs: 1000,
      packs: [
        { count: 3, cost: 25 },
        { count: 8, cost: 60 }
      ]
    }
  },
  player: {
    radius: 14,
    speed: 130,
    maxSpeed: 400,
    speedMultiplier: 1.03,
    moveUpgradeBaseCost: 3,
    moveUpgradeCostStep: 1,
    healthUpgradeBaseCost: 1,
    healthUpgradeCostStep: 1,
    armorUpgradeBaseCost: 1,
    armorUpgradeCostStep: 1,
    maxHp: 100,
    maxArmor: 100,
    armorStart: 0,
    armorAbsorbRatio: 0.8,
    armorEfficiency: 2,
    color: "#58a6ff"
  },
  projectile: {
    radius: 5,
    damage: 5,
    speed: 160,
    speedMultiplier: 1.15,
    upgradeBaseCost: 3,
    upgradeCostStep: 2,
    magazineCapacity: 5,
    magazineTiers: [6, 8, 10, 12, 14, 16, 20, 24, 30, 40, 50],
    magazineCosts: [4, 6, 8, 10, 12, 14, 18, 22, 28, 36, 45],
    reloadMs: 300,
    cooldownMs: 220,
    color: "#e6edf3"
  },
  boss: {
    everyWaves: 5,
    hp: 350,
    hpGrowthPerBoss: 1.3,
    radius: 36,
    speedFactor: 0.6,
    contactDamage: 25,
    contactCooldownSeconds: 1,
    contactKnockback: 30,
    gold: 20,
    score: 200,
    color: "#e3b341",
    coreColor: "#4a3200",
    hitDropChance: 0.1,
    hitDropValue: 5,
    deathDropBaseCount: 3,
    deathDropKinds: ["armor", "health", "gold"],
    deathDropValues: { armor: 10, health: 10, gold: 10 },
    deathDropGrowth: 1.1,
    randomDropKinds: ["armor", "health", "gold"],
    projectile: {
      enabledFromBoss: 2,
      damage: 12,
      speed: 140,
      intervalSeconds: 2.4,
      radius: 5,
      color: "#e3b341",
      ringFromBoss: 3,
      ringCountBase: 8,
      ringCountPerBoss: 4
    }
  },
  pickups: {
    colors: {
      armor: "#39c5cf",
      health: "#3fb950",
      gold: "#e3b341",
      ruby: "#e3348f"
    }
  },
  healCircle: {
    enabledFromSection: 2,
    radius: 42,
    healPerSecond: 1,
    healRateStep: 0.1,
    healRateMax: 3,
    radiusStep: 6,
    radiusMax: 90,
    upgradeBaseCost: 10,
    upgradeCostStep: 10
  },
  enemy: {
    baseSpeed: 75,
    speedPerWave: 10,
    speedCapRatio: 0.85,
    lateSpeedFromWave: 11,
    lateSpeedCapWave: 70,
    radius: 13,
    spawnIntervalMs: 1150,
    baseWaveCount: 10,
    countPerWave: 5,
    goldPerKill: 1,
    waveEndArmorValue: 2,
    armorPickup: {
      ttlSeconds: 10,
      radius: 14,
      color: "#39c5cf"
    },
    color: "#f85149",
    types: {
      "enemy-1": {
        hp: 5,
        radius: 13,
        speedFactor: 1,
        contactDamage: 5,
        gold: 1,
        score: 10,
        color: "#f85149",
        shape: "circle"
      },
      "enemy-2": {
        minWave: 3,
        ratio: 0.1,
        hp: 8,
        radius: 16,
        speedFactor: 0.92,
        contactDamage: 10,
        armorDrop: 1,
        gold: 2,
        score: 20,
        color: "#f0883e",
        shape: "diamond"
      },
      "enemy-3": {
        minWave: 5,
        ratio: 0.1,
        hp: 15,
        radius: 19,
        speedFactor: 0.82,
        contactDamage: 15,
        armorDrop: 2,
        gold: 3,
        score: 30,
        color: "#a371f7",
        shape: "hexagon"
      },
      "enemy-4": {
        minWave: 3,
        ratio: 0.08,
        hp: 10,
        radius: 12,
        playerSpeedRatio: 1.2,
        contactDamage: 10,
        gold: 2,
        score: 40,
        color: "#ff6ac1",
        shape: "triangle"
      },
      "enemy-5": {
        minWave: 4,
        ratio: 0.07,
        hp: 40,
        radius: 22,
        speedFactor: 0.55,
        contactDamage: 25,
        armorDrop: 2,
        gold: 4,
        score: 60,
        color: "#8b949e",
        shape: "square"
      },
      "enemy-6": {
        minWave: 5,
        ratio: 0.08,
        hp: 20,
        radius: 18,
        speedFactor: 0.35,
        contactDamage: 10,
        gold: 4,
        score: 50,
        color: "#ffb86c",
        shape: "hexagon",
        projectile: {
          damage: 8,
          speed: 150,
          intervalSeconds: 2.4,
          radius: 4,
          stopDistance: 230,
          color: "#ffb86c"
        }
      }
    }
  }
};
