// Elewar — İzole prototip oyun döngüsü
(function () {
  "use strict";

  const cfg = window.ELEWAR_DATA;
  const canvas = document.getElementById("elewar-canvas");
  const ctx = canvas.getContext("2d");
  canvas.width = cfg.arena.width;
  canvas.height = cfg.arena.height;

  /* ---- HUD ELEMENTS ---- */
  const hpEl = document.getElementById("hud-hp");
  const hpBarEl = document.getElementById("hud-hp-bar");
  const hpFillEl = document.getElementById("hud-hp-fill");
  const armorEl = document.getElementById("hud-armor");
  const armorBarEl = document.getElementById("hud-armor-bar");
  const armorFillEl = document.getElementById("hud-armor-fill");
  const scoreEl = document.getElementById("hud-score");
  const goldEl = document.getElementById("hud-gold");
  const hudWeaponEl = document.getElementById("hud-weapon");
  const hudRubiesEl = document.getElementById("hud-rubies");

  /* ---- MODAL & OVERLAY ELEMENTS ---- */
  /* ---- MODAL & OVERLAY ELEMENTS ---- */
  const modalRubiesEl = document.getElementById("modal-rubies");
  const modalBestEl = document.getElementById("modal-best");

  /* ---- SHOP / MANAGEMENT ELEMENTS ---- */
  const rifleOfferTitleEl = document.getElementById("rifle-offer-title");
  const rifleOfferDescEl = document.getElementById("rifle-offer-desc");
  /* ---- SHOP / MANAGEMENT ELEMENTS ---- */
  const buyRifleBtn = document.getElementById("btn-buy-rifle");
  const barrelOfferTitleEl = document.getElementById("barrel-offer-title");
  const barrelOfferDescEl = document.getElementById("barrel-offer-desc");
  const buyBarrelBtn = document.getElementById("btn-buy-barrel");
  const btnLoadoutEl = document.getElementById("btn-loadout");
  const loadoutPanelEl = document.getElementById("loadout-panel");
  const marketTabsEl = document.getElementById("market-tabs");
  const tripleOfferTitleEl = document.getElementById("triple-offer-title");
  const tripleOfferDescEl = document.getElementById("triple-offer-desc");
  const buyTripleBarrelBtn = document.getElementById("btn-buy-triple-barrel");
  const minigunOfferTitleEl = document.getElementById("minigun-offer-title");
  const minigunOfferDescEl = document.getElementById("minigun-offer-desc");
  const buyMinigunBtn = document.getElementById("btn-buy-minigun");
  const boxMinigunAmmoEl = document.getElementById("box-minigun-ammo");
  const minigunAmmoCountEl = document.getElementById("minigun-ammo-count");
  const minigunPackBtns = document.querySelectorAll(".minigun-pack-btn");
  const laserOfferTitleEl = document.getElementById("laser-offer-title");
  const laserOfferDescEl = document.getElementById("laser-offer-desc");
  const buyLaserBtn = document.getElementById("btn-buy-laser");
  const laserEnergyEl = document.getElementById("laser-energy");
  const laserEnergyFillEl = document.getElementById("laser-energy-fill");
  const stonePickaxeTitleEl = document.getElementById("stone-pickaxe-offer-title");
  const stonePickaxeDescEl = document.getElementById("stone-pickaxe-offer-desc");
  const buyStonePickaxeBtn = document.getElementById("btn-buy-stone-pickaxe");
  const statGrenadeEl = document.getElementById("stat-grenade");
  const grenadeOfferTitleEl = document.getElementById("grenade-offer-title");
  const grenadeOfferDescEl = document.getElementById("grenade-offer-desc");
  const buyGrenadeBtn = document.getElementById("btn-buy-grenade");
  const grenadePackRowEl = document.getElementById("grenade-pack-row");
  const grenadePackBtns = document.querySelectorAll(".grenade-pack-btn");
  const statMineEl = document.getElementById("stat-mine");
  const statFreezeEl = document.getElementById("stat-freeze");
  const statSelectedThrowableEl = document.getElementById("stat-selected-throwable");
  const freezeOfferTitleEl = document.getElementById("freeze-offer-title");
  const freezeOfferDescEl = document.getElementById("freeze-offer-desc");
  const buyFreezeBtn = document.getElementById("btn-buy-freeze");
  const freezePackRowEl = document.getElementById("freeze-pack-row");
  const freezePackBtns = document.querySelectorAll(".freeze-pack-btn");
  const mineOfferTitleEl = document.getElementById("mine-offer-title");
  const mineOfferDescEl = document.getElementById("mine-offer-desc");
  const buyMineBtn = document.getElementById("btn-buy-mine");
  const minePackRowEl = document.getElementById("mine-pack-row");
  const minePackBtns = document.querySelectorAll(".mine-pack-btn");
  const loadoutWeaponBtns = loadoutPanelEl.querySelectorAll("[data-weapon]");
  const loadoutBarrelBtns = loadoutPanelEl.querySelectorAll("[data-barrel]");
  /* ---- WAVE & STATUS ELEMENTS ---- */
  const waveEl = document.getElementById("hud-wave");
  const sectionEl = document.getElementById("hud-section");
  const enemiesEl = document.getElementById("hud-enemies");
  const bulletSpeedEl = document.getElementById("stat-bullet-speed");
  const bulletDamageEl = document.getElementById("stat-bullet-damage");
  const moveSpeedEl = document.getElementById("stat-move-speed");
  const weaponTypeEl = document.getElementById("stat-weapon-type");
  const barrelTypeEl = document.getElementById("stat-barrel-type");
  const ammoTextEl = document.getElementById("stat-ammo-text");
  const ammoRackEl = document.getElementById("ammo-rack");
  const ammoHintEl = document.getElementById("ammo-hint");
  const waveModalEl = document.getElementById("wave-modal");
  const waveModalTitleEl = document.getElementById("wave-modal-title");
  const modalGoldEl = document.getElementById("modal-gold");
  const magOfferTitleEl = document.getElementById("mag-offer-title");
  const magOfferDescEl = document.getElementById("mag-offer-desc");
  const buyMagBtn = document.getElementById("btn-buy-mag");
  const bulletOfferTitleEl = document.getElementById("bullet-offer-title");
  const bulletOfferDescEl = document.getElementById("bullet-offer-desc");
  const buyBulletSpeedBtn = document.getElementById("btn-buy-bullet-speed");
  const moveOfferTitleEl = document.getElementById("move-offer-title");
  const moveOfferDescEl = document.getElementById("move-offer-desc");
  /* ---- ADDITIONAL UI ELEMENTS ---- */
  const buyMoveSpeedBtn = document.getElementById("btn-buy-move-speed");
  const healthOfferTitleEl = document.getElementById("health-offer-title");
  const healthOfferDescEl = document.getElementById("health-offer-desc");
  const healthOfferCostEl = document.getElementById("health-offer-cost");
  const buyHealthBtn = document.getElementById("btn-buy-health");
  const armorOfferTitleEl = document.getElementById("armor-offer-title");
  const armorOfferDescEl = document.getElementById("armor-offer-desc");
  const armorOfferCostEl = document.getElementById("armor-offer-cost");
  const buyArmorBtn = document.getElementById("btn-buy-armor");
  const healRateOfferTitleEl = document.getElementById("heal-rate-offer-title");
  const healRateOfferDescEl = document.getElementById("heal-rate-offer-desc");
  const healRateOfferCostEl = document.getElementById("heal-rate-offer-cost");
  const buyHealRateBtn = document.getElementById("btn-buy-heal-rate");
  const healRadiusOfferTitleEl = document.getElementById("heal-radius-offer-title");
  const healRadiusOfferDescEl = document.getElementById("heal-radius-offer-desc");
  const healRadiusOfferCostEl = document.getElementById("heal-radius-offer-cost");
  const buyHealRadiusBtn = document.getElementById("btn-buy-heal-radius");
  const healRateBoxEl = document.getElementById("box-heal-rate");
  const healRadiusBoxEl = document.getElementById("box-heal-radius");
  const bossBarEl = document.getElementById("boss-bar");
  const bossBarFillEl = document.getElementById("boss-bar-fill");
  const bossBarHpEl = document.getElementById("boss-bar-hp");
  const graceBannerEl = document.getElementById("grace-banner");
  const graceCountdownEl = document.getElementById("grace-countdown");
  const checkpointToastEl = document.getElementById("checkpoint-toast");
  const gameoverModalEl = document.getElementById("gameover-modal");
  const gameoverScoreEl = document.getElementById("gameover-score");
  const gameoverGoldEl = document.getElementById("gameover-gold");
  const gameoverSectionEl = document.getElementById("gameover-section");
  const gameoverWaveEl = document.getElementById("gameover-wave");
  const retrySectionBtn = document.getElementById("btn-retry-section");
  const restartAllBtn = document.getElementById("btn-restart-all");
  let gameoverLockUntil = 0;
  let gameoverLockTimer = null;
  const waveReadyBtn = document.getElementById("btn-wave-ready");
  const startBtn = document.getElementById("btn-start");
  const marketBtn = document.getElementById("btn-market");
  const resetBtn = document.getElementById("btn-reset");
  const kaynakBtn = document.getElementById("btn-kaynak");
  const savasBtn = document.getElementById("btn-savas");
  const rubyToastEl = document.getElementById("ruby-toast");
  const invCountEls = [
    document.getElementById("inv-count-0"),
    document.getElementById("inv-count-1"),
    document.getElementById("inv-count-2"),
    document.getElementById("inv-count-3"),
    document.getElementById("inv-count-4"),
    document.getElementById("inv-count-5"),
    document.getElementById("inv-count-6"),
    document.getElementById("inv-count-7")
  ];
  const toolSlotEl = document.getElementById("inv-tool");
  const bagModalEl = document.getElementById("bag-modal");
  const bagGridEl = document.getElementById("bag-grid");
  const bagCloseBtn = document.getElementById("bag-close");
  const resourceSlots = Array.from(document.querySelectorAll(".inventory-bar [data-kind]"));
  const marketTabButtons = [
    document.getElementById("btn-tab-weapons"),
    document.getElementById("btn-tab-supplies"),
    document.getElementById("btn-tab-upgrades"),
    document.getElementById("btn-tab-tools")
  ];
  const marketTabPanels = [
    document.getElementById("panel-weapons"),
    document.getElementById("panel-supplies"),
    document.getElementById("panel-upgrades"),
    document.getElementById("panel-tools")
  ];

  let marketTabIndex = 0;
  function setMarketShopVisible(visible) {
    marketTabsEl.hidden = !visible;
    for (let i = 0; i < marketTabPanels.length; i += 1) {
      marketTabPanels[i].hidden = !visible || i !== marketTabIndex;
    }
  }

  function setMarketTab(index) {
    marketTabIndex = index;
    for (let i = 0; i < marketTabButtons.length; i += 1) {
      marketTabButtons[i].classList.toggle("is-active", i === index);
    }
    setMarketShopVisible(!marketTabsEl.hidden);
  }
  /* ---- DEVELOPER CONSOLE ELEMENTS ---- */
  const devConsoleEl = document.getElementById("dev-console");
  const devConsoleLogEl = document.getElementById("dev-console-log");
  const devConsoleFormEl = document.getElementById("dev-console-form");
  const devConsoleInputEl = document.getElementById("dev-console-input");

  /* ---- SOUND EFFECTS ---- */
  window.ELEWAR_SFX = {
    pistol: new Audio(),
    rifle: new Audio(),
    laser: new Audio(),
    mine: new Audio(),
    minigun: new Audio(),
    grenade: new Audio(),
    freeze: new Audio(),
    minigunLoop: new Audio(),
    minigunStart: new Audio(),
    minigunEnd: new Audio(),
    resourceWood: new Audio(),
    resourceBerry: new Audio(),
    resourceIron: new Audio(),
    resourceDiamond: new Audio(),
    resourceStone: new Audio(),
    walkGrass: new Audio()
  };

  window.ELEWAR_SFX.pistol.src = "../../../assets/sounds/tabanca.mp3";
  window.ELEWAR_SFX.rifle.src = "../../../assets/sounds/tufek.mp3";
  window.ELEWAR_SFX.laser.src = "../../../assets/sounds/lazer.mp3";
  window.ELEWAR_SFX.mine.src = "../../../assets/sounds/mayin.mp3";
  window.ELEWAR_SFX.minigun.src = "../../../assets/sounds/minigun.mp3";
  window.ELEWAR_SFX.minigunLoop.src = "../../../assets/sounds/minigun_loop.mp3";
  window.ELEWAR_SFX.minigunStart.src = "../../../assets/sounds/minigun_start.mp3";
  window.ELEWAR_SFX.minigunEnd.src = "../../../assets/sounds/minigun_end.mp3";
  window.ELEWAR_SFX.grenade.src = "../../../assets/sounds/el_bomba.mp3";
  window.ELEWAR_SFX.freeze.src = "../../../assets/sounds/buz_bomba.mp3";
  window.ELEWAR_SFX.resourceWood.src = "../../../assets/sounds/kaynak/topla_agac.mp3";
  window.ELEWAR_SFX.resourceBerry.src = "../../../assets/sounds/kaynak/topla_berry.mp3";
  window.ELEWAR_SFX.resourceIron.src = "../../../assets/sounds/kaynak/topla_demir.mp3";
  window.ELEWAR_SFX.resourceDiamond.src = "../../../assets/sounds/kaynak/topla_elmas.mp3";
  window.ELEWAR_SFX.resourceStone.src = "../../../assets/sounds/kaynak/topla_tas.mp3";
  window.ELEWAR_SFX.walkGrass.src = "../../../assets/sounds/walk_cimen.mp3";
  window.ELEWAR_SFX.walkGrass.loop = true;

  const RESOURCE_SFX = {
    wood: "resourceWood",
    food: "resourceBerry",
    iron: "resourceIron",
    diamond: "resourceDiamond",
    stone: "resourceStone",
    copper: "resourceStone",
    gold: "resourceStone"
  };

  function playSfx(name) {
    if (!window.ELEWAR_SFX[name]) return;
    const pool = getSfxPool(name);
    let clip = pool.find(function (c) { return c.paused || c.ended; });
    if (!clip) clip = pool[Math.floor(Math.random() * pool.length)];
    try {
      clip.currentTime = 0;
    } catch (e) {}
    try {
      const p = clip.play();
      if (p && typeof p.catch === "function") p.catch(function () {});
    } catch (e) {}
  }

  function updateWalkSfx(isMoving) {
    const clip = window.ELEWAR_SFX.walkGrass;
    if (!clip) return;
    if (isMoving) {
      if (clip.paused) {
        const p = clip.play();
        if (p && typeof p.catch === "function") p.catch(function () {});
      }
      return;
    }
    if (!clip.paused) {
      clip.pause();
      clip.currentTime = 0;
    }
  }

  const sfxPool = {};
  let sfxUnlocked = false;

  function getSfxPool(name) {
    if (!sfxPool[name]) {
      sfxPool[name] = [];
      for (let i = 0; i < 4; i++) {
        const clip = new Audio();
        clip.preload = "auto";
        clip.src = window.ELEWAR_SFX[name].src;
        sfxPool[name].push(clip);
      }
    }
    return sfxPool[name];
  }

  function unlockSfx() {
    if (sfxUnlocked) return;
    sfxUnlocked = true;
    Object.keys(window.ELEWAR_SFX).forEach(function (key) {
      const bases = [window.ELEWAR_SFX[key]].concat(getSfxPool(key));
      bases.forEach(function (clip) {
        try {
          clip.muted = true;
          const p = clip.play();
          if (p && typeof p.then === "function") {
            p.then(function () {
              clip.pause();
              clip.currentTime = 0;
              clip.muted = false;
            }).catch(function () {
              clip.muted = false;
            });
          } else {
            clip.pause();
            clip.currentTime = 0;
            clip.muted = false;
          }
        } catch (e) {}
      });
    });
  }
  window.addEventListener("pointerdown", unlockSfx, true);
  window.addEventListener("keydown", unlockSfx, true);

  let minigunSfxOn = false;
  let minigunLoopReady = false;
  let minigunSpinUntil = 0;

  function startMinigunSfx() {
    const wasOn = minigunSfxOn;
    minigunSfxOn = true;
    if (!wasOn) {
      minigunLoopReady = false;
      const start = window.ELEWAR_SFX.minigunStart;
      if (start) {
        start.onended = function () {
          if (minigunSfxOn) startMinigunLoop();
        };
        try {
          start.currentTime = 0;
          const p = start.play();
          if (p && typeof p.catch === "function") p.catch(function () {});
        } catch (e) {}
      }
    }
  }

  function startMinigunLoop() {
    if (!minigunSfxOn) return;
    minigunLoopReady = true;
    const clip = window.ELEWAR_SFX.minigunLoop;
    if (!clip || !clip.paused) return;
    clip.loop = true;
    try {
      clip.currentTime = 0;
    } catch (e) {}
    try {
      const p = clip.play();
      if (p && typeof p.catch === "function") p.catch(function () {});
    } catch (e) {}
  }

  function stopMinigunSfx() {
    if (!minigunSfxOn) return;
    minigunSfxOn = false;
    minigunLoopReady = false;
    const start = window.ELEWAR_SFX.minigunStart;
    if (start && !start.paused) {
      try {
        start.pause();
        start.currentTime = 0;
      } catch (e) {}
    }
    const clip = window.ELEWAR_SFX.minigunLoop;
    if (!clip) return;
    try {
      clip.pause();
    } catch (e) {}
    try {
      clip.currentTime = 0;
    } catch (e) {}
    const end = window.ELEWAR_SFX.minigunEnd;
    if (end) {
      try {
        end.currentTime = 0;
        const p = end.play();
        if (p && typeof p.catch === "function") p.catch(function () {});
      } catch (e) {}
    }
  }

  let laserSfxOn = false;

  function startLaserSfx() {
    laserSfxOn = true;
    const clip = window.ELEWAR_SFX.laser;
    if (!clip || !clip.paused) return;
    clip.loop = true;
    try {
      clip.currentTime = 0;
    } catch (e) {}
    try {
      const p = clip.play();
      if (p && typeof p.catch === "function") p.catch(function () {});
    } catch (e) {}
  }

  function stopLaserSfx() {
    if (!laserSfxOn) return;
    laserSfxOn = false;
    const clip = window.ELEWAR_SFX.laser;
    if (!clip) return;
    try {
      clip.pause();
    } catch (e) {}
    try {
      clip.currentTime = 0;
    } catch (e) {}
  }

  const WEAPON_SPRITES = {
    pistol: { src: "../../../assets/image/kusbakisi/tabanca.png", length: 24, backOffset: 4 },
    rifle: { src: "../../../assets/image/kusbakisi/tufek.png", length: 42, backOffset: 4 },
    minigun: { src: "../../../assets/image/kusbakisi/minigun.png", length: 46, backOffset: 3 },
    laser: { src: "../../../assets/image/kusbakisi/lazer.png", length: 44, backOffset: 4 }
  };
  Object.keys(WEAPON_SPRITES).forEach(function (key) {
    const art = WEAPON_SPRITES[key];
    art.img = typeof Image === "function" ? new Image() : { complete: false, naturalWidth: 0, naturalHeight: 0 };
    art.img.src = art.src;
  });

  const PICKAXE_SPRITE = {
    src: "../../../assets/image/alet/kazma_1-agac.png",
    length: 38,
    backOffset: 9.5
  };
  PICKAXE_SPRITE.img = typeof Image === "function" ? new Image() : { complete: false, naturalWidth: 0, naturalHeight: 0 };
  PICKAXE_SPRITE.img.src = PICKAXE_SPRITE.src;
  const HARVEST_SWING_SECONDS = 0.18;
  const HARVEST_SHAKE_SECONDS = 0.22;
  const HARVEST_HOLD_INTERVAL_SECONDS = 0.5;
  const PICKAXE_TREE_SRC = "../../../assets/image/alet/kazma_1-agac.png";
  const PICKAXE_STONE_SRC = "../../../assets/image/alet/kazma_2-stone.png";

  function applyPickaxeSkin(pickaxe) {
    const src = pickaxe === "stone" ? PICKAXE_STONE_SRC : PICKAXE_TREE_SRC;
    if (PICKAXE_SPRITE.src !== src) {
      PICKAXE_SPRITE.src = src;
      PICKAXE_SPRITE.img.src = src;
    }
  }

  const HERO_SPRITE_HEIGHT = 48;
  const HERO_SPRITE_FILES = {
    front: "kah01a.png",
    downRight: "kah01b.png",
    side: "kah01c.png",
    upRight: "kah01d.png",
    back: "kah01e.png"
  };
  const HERO_SPRITES = {};
  Object.keys(HERO_SPRITE_FILES).forEach(function (key) {
    const img = typeof Image === "function" ? new Image() : { complete: false, naturalWidth: 0, naturalHeight: 0 };
    img.src = "../../../assets/image/kahraman/" + HERO_SPRITE_FILES[key];
    HERO_SPRITES[key] = img;
  });

  const RESOURCE_IMAGES = {};
  cfg.resources.kinds.forEach(function (kind) {
    const img = typeof Image === "function" ? new Image() : { complete: false, naturalWidth: 0, naturalHeight: 0 };
    img.src = kind.src;
    RESOURCE_IMAGES[kind.key] = img;
  });
  
  const RUBY_STORAGE_KEY = "elewar.rubies";
  const RUBY_EARNED_STORAGE_KEY = "elewar.rubiesEarned";
  const BEST_SCORE_STORAGE_KEY = "elewar.bestScore";

  function loadStoredInt(key) {
    try {
      const raw = localStorage.getItem(key);
      if (raw === null) return 0;
      const value = parseInt(raw, 10);
      return Number.isFinite(value) && value > 0 ? value : 0;
    } catch (err) {
      return 0;
    }
  }

  function saveStoredInt(key, value) {
    try {
      localStorage.setItem(key, String(value));
    } catch (err) {
      // yoksay
    }
  }

  function loadStoredFloat(key) {
    try {
      const raw = localStorage.getItem(key);
      if (raw === null) return 0;
      const value = parseFloat(raw);
      return Number.isFinite(value) && value > 0 ? value : 0;
    } catch (err) {
      return 0;
    }
  }

  function loadRubies() {
    return loadStoredFloat(RUBY_STORAGE_KEY);
  }

  function saveRubies(value) {
    saveStoredInt(RUBY_STORAGE_KEY, Math.round(value * 10) / 10);
  }

  function formatRubyAmount(value) {
    const v = Math.round(value * 10) / 10;
    return Number.isInteger(v) ? String(v) : v.toFixed(1).replace(".", ",");
  }

  let rubies = loadRubies();
  let rubiesEarned = loadStoredInt(RUBY_EARNED_STORAGE_KEY);
  let bestScore = loadStoredInt(BEST_SCORE_STORAGE_KEY);
  const maxEntitledRubies = Math.floor(bestScore / cfg.ruby.perScore);
  if (rubiesEarned > maxEntitledRubies) {
    rubiesEarned = maxEntitledRubies;
    saveStoredInt(RUBY_EARNED_STORAGE_KEY, rubiesEarned);
  }
  let rubyToastTimer = null;

  const WEAPON_STORAGE_KEY = "elewar.weapon.twinBarrel";

  function loadTwinBarrel() {
    try {
      return localStorage.getItem(WEAPON_STORAGE_KEY) === "1";
    } catch (err) {
      return false;
    }
  }

  function saveTwinBarrel(owned) {
    try {
      localStorage.setItem(WEAPON_STORAGE_KEY, owned ? "1" : "0");
    } catch (err) {
      // yoksay
    }
  }

  function resetAllUnlocks() {
    try {
      localStorage.removeItem(WEAPON_STORAGE_KEY);
      localStorage.removeItem(RIFLE_STORAGE_KEY);
      localStorage.removeItem(TRIPLE_STORAGE_KEY);
      localStorage.removeItem(MINIGUN_STORAGE_KEY);
      localStorage.removeItem(LASER_STORAGE_KEY);
      localStorage.removeItem(GRENADE_STORAGE_KEY);
      localStorage.removeItem(MINE_STORAGE_KEY);
      localStorage.removeItem(FREEZE_STORAGE_KEY);
      localStorage.removeItem(EQUIP_WEAPON_STORAGE_KEY);
      localStorage.removeItem(EQUIP_BARREL_STORAGE_KEY);
      localStorage.removeItem(PICKAXE_STORAGE_KEY);
    } catch (err) {
      // yoksay
    }
  }

  const RIFLE_STORAGE_KEY = "elewar.weapon.rifle";

  function loadRifle() {
    try {
      return localStorage.getItem(RIFLE_STORAGE_KEY) === "1";
    } catch (err) {
      return false;
    }
  }

  function saveRifle(owned) {
    try {
      localStorage.setItem(RIFLE_STORAGE_KEY, owned ? "1" : "0");
    } catch (err) {
      // yoksay
    }
  }

  const PICKAXE_STORAGE_KEY = "elewar.pickaxe";

  function loadPickaxe() {
    try {
      return localStorage.getItem(PICKAXE_STORAGE_KEY) === "stone"
        ? "stone"
        : "tree";
    } catch (err) {
      return "tree";
    }
  }

  function savePickaxe(pickaxe) {
    try {
      localStorage.setItem(
        PICKAXE_STORAGE_KEY,
        pickaxe === "stone" ? "stone" : "tree"
      );
    } catch (err) {
      // yoksay
    }
  }

  const EQUIP_WEAPON_STORAGE_KEY = "elewar.equip.weapon";
  const EQUIP_BARREL_STORAGE_KEY = "elewar.equip.barrel";

  const TRIPLE_STORAGE_KEY = "elewar.weapon.tripleBarrel";

  function loadTripleBarrel() {
    try {
      return localStorage.getItem(TRIPLE_STORAGE_KEY) === "1";
    } catch (err) {
      return false;
    }
  }

  function saveTripleBarrel(owned) {
    try {
      localStorage.setItem(TRIPLE_STORAGE_KEY, owned ? "1" : "0");
    } catch (err) {
      // yoksay
    }
  }

  const MINIGUN_STORAGE_KEY = "elewar.weapon.minigun";

  function loadMinigun() {
    try {
      return localStorage.getItem(MINIGUN_STORAGE_KEY) === "1";
    } catch (err) {
      return false;
    }
  }

  function saveMinigun(owned) {
    try {
      localStorage.setItem(MINIGUN_STORAGE_KEY, owned ? "1" : "0");
    } catch (err) {
      // yoksay
    }
  }

  const LASER_STORAGE_KEY = "elewar.weapon.laser";

  function loadLaser() {
    try {
      return localStorage.getItem(LASER_STORAGE_KEY) === "1";
    } catch (err) {
      return false;
    }
  }

  function saveLaser(owned) {
    try {
      localStorage.setItem(LASER_STORAGE_KEY, owned ? "1" : "0");
    } catch (err) {
      // yoksay
    }
  }

  const GRENADE_STORAGE_KEY = "elewar.weapon.grenade";

  function loadGrenade() {
    try {
      return localStorage.getItem(GRENADE_STORAGE_KEY) === "1";
    } catch (err) {
      return false;
    }
  }

  function saveGrenade(owned) {
    try {
      localStorage.setItem(GRENADE_STORAGE_KEY, owned ? "1" : "0");
    } catch (err) {
      // yoksay
    }
  }

  const MINE_STORAGE_KEY = "elewar.weapon.mine";

  function loadMine() {
    try {
      return localStorage.getItem(MINE_STORAGE_KEY) === "1";
    } catch (err) {
      return false;
    }
  }

  function saveMine(owned) {
    try {
      localStorage.setItem(MINE_STORAGE_KEY, owned ? "1" : "0");
    } catch (err) {
      // yoksay
    }
  }

  const FREEZE_STORAGE_KEY = "elewar.weapon.freezeBomb";

  function loadFreezeBomb() {
    try {
      return localStorage.getItem(FREEZE_STORAGE_KEY) === "1";
    } catch (err) {
      return false;
    }
  }

  function saveFreezeBomb(owned) {
    try {
      localStorage.setItem(FREEZE_STORAGE_KEY, owned ? "1" : "0");
    } catch (err) {
      // yoksay
    }
  }

  function loadEquipChoice(key, allowed, fallback) {
    try {
      const value = localStorage.getItem(key);
      return allowed.indexOf(value) !== -1 ? value : fallback;
    } catch (err) {
      return fallback;
    }
  }

  function saveEquipChoice(key, value) {
    try {
      localStorage.setItem(key, value);
    } catch (err) {
      // yoksay
    }
  }

  function spendRubies(amount) {
    if (rubies < amount) return false;
    rubies = Math.round((rubies - amount) * 10) / 10;
    saveRubies(rubies);
    renderRubies();
    return true;
  }

  const keys = Object.create(null);
  const pointer = { x: cfg.arena.width / 2, y: cfg.arena.height / 2, down: false };

  let state = null;
  let lastTime = 0;
  let rafId = null;
  let checkpointToastTimer = null;

  function getWaveEnemyCount(wave) {
    return cfg.enemy.baseWaveCount + (wave - 1) * cfg.enemy.countPerWave;
  }

  function buildHealCircle(wave, radius) {
    const hc = cfg.healCircle;
    const section = Math.floor((wave - 1) / cfg.boss.everyWaves) + 1;
    if (section < hc.enabledFromSection) return null;

    const w = cfg.arena.width;
    const h = cfg.arena.height;
    const r = radius;
    const inset = 55 + Math.random() * 95;
    const corner = Math.floor(Math.random() * 4);
    let x = 0;
    let y = 0;

    if (corner === 0) {
      x = r + inset;
      y = r + inset;
    } else if (corner === 1) {
      x = w - r - inset;
      y = r + inset;
    } else if (corner === 2) {
      x = w - r - inset;
      y = h - r - inset;
    } else {
      x = r + inset;
      y = h - r - inset;
    }

    return { x: x, y: y, r: r, pulse: Math.random() * Math.PI * 2 };
  }

  function buildRubyVein(healCircle) {
    const vc = cfg.rubyMine.vein;
    const w = cfg.arena.width;
    const h = cfg.arena.height;
    const m = vc.margin;
    let x = w / 2;
    let y = h / 2;
    for (let i = 0; i < 12; i++) {
      x = m + Math.random() * (w - m * 2);
      y = m + Math.random() * (h - m * 2);
      const farFromCenter = Math.hypot(x - w / 2, y - h / 2) > 90;
      const farFromHeal =
        !healCircle ||
        Math.hypot(x - healCircle.x, y - healCircle.y) > healCircle.r + 50;
      if (farFromCenter && farFromHeal) break;
    }
    return {
      x: x,
      y: y,
      radius: vc.radius,
      dealt: 0,
      dropped: 0,
      pulse: Math.random() * Math.PI * 2
    };
  }

  function maybeSpawnRubyVein(announce) {
    state.rubyVein = buildRubyVein(state.healCircle);
    if (announce) {
      showGameToast("Yakut damarı belirdi — kır, yakutları topla!");
    }
  }

  function spawnMineCircle() {
    const mc = cfg.rubyMine.circle;
    const w = cfg.arena.width;
    const h = cfg.arena.height;
    let x = w / 2;
    let y = h / 2;
    if (state.healCircle) {
      x = w - state.healCircle.x;
      y = h - state.healCircle.y;
    }
    x = Math.max(mc.radius, Math.min(w - mc.radius, x));
    y = Math.max(mc.radius, Math.min(h - mc.radius, y));
    state.mineCircle = {
      x: x,
      y: y,
      r: mc.radius,
      pulse: Math.random() * Math.PI * 2,
      countdown: null
    };
    state.mineTarget = {
      x: x,
      y: y,
      hp: mc.targetHp,
      maxHp: mc.targetHp,
      radius: mc.targetRadius,
      pulse: 0
    };
  }

  function isPlayerInMineCircle() {
    if (!state.mineCircle) return false;
    return (
      Math.hypot(
        state.player.x - state.mineCircle.x,
        state.player.y - state.mineCircle.y
      ) <= state.mineCircle.r
    );
  }

  function getMineBoostMultiplier() {
    if (!state.mineCircle) return 1;
    return isPlayerInMineCircle()
      ? cfg.rubyMine.circle.boostMultiplier
      : 1;
  }

  function damageMineTarget(amount) {
    const t = state.mineTarget;
    if (!t || t.hp <= 0) return;
    t.hp -= amount;
    if (t.hp <= 0) {
      t.hp = 0;
      dropMineTargetRewards(t);
    }
  }

  function dropMineTargetRewards(t) {
    const mc = cfg.rubyMine.circle;
    spawnPickup("ruby", 1, t.x, t.y);
    const pieces =
      mc.pieceMin + Math.floor(Math.random() * (mc.pieceMax - mc.pieceMin + 1));
    const items = [];
    for (let i = 0; i < pieces; i++) {
      items.push({ kind: "ruby", value: mc.pieceValue });
    }
    spawnPickupBurst(items, t.x, t.y);
    showGameToast("Maden hedefi yıkıldı! Yakutları topla");
  }

  function damageRubyVein(amount) {
    const vein = state.rubyVein;
    if (!vein || amount <= 0) return;
    const vc = cfg.rubyMine.vein;
    vein.dealt += amount;
    const due = Math.floor(vein.dealt / vc.pieceHpStep);
    if (due > vein.dropped) {
      const items = [];
      for (let i = 0; i < due - vein.dropped; i++) {
        items.push({ kind: "ruby", value: vc.pieceValue });
      }
      spawnPickupBurst(items, vein.x, vein.y);
      vein.dropped = due;
    }
  }

  function buildGoldVein(healCircle, avoidVein) {
    const gc = cfg.goldVein;
    const w = cfg.arena.width;
    const h = cfg.arena.height;
    const m = gc.margin;
    let x = w / 2;
    let y = h / 2;
    for (let i = 0; i < 12; i++) {
      x = m + Math.random() * (w - m * 2);
      y = m + Math.random() * (h - m * 2);
      const farFromCenter = Math.hypot(x - w / 2, y - h / 2) > 90;
      const farFromHeal =
        !healCircle ||
        Math.hypot(x - healCircle.x, y - healCircle.y) > healCircle.r + 50;
      const farFromVein =
        !avoidVein ||
        Math.hypot(x - avoidVein.x, y - avoidVein.y) > gc.radius * 2 + 46;
      if (farFromCenter && farFromHeal && farFromVein) break;
    }
    return {
      x: x,
      y: y,
      radius: gc.radius,
      hp: gc.hp,
      dropped: 0,
      pulse: Math.random() * Math.PI * 2
    };
  }

  function maybeSpawnGoldVein(announce) {
    state.goldVein = buildGoldVein(state.healCircle, state.rubyVein);
    if (announce) {
      showGameToast("Altın madeni belirdi — kır, altınları topla!");
    }
  }

  function makeResourceNode(kind, others) {
    const rc = cfg.resources;
    const w = cfg.arena.width;
    const h = cfg.arena.height;
    const m = rc.margin;
    const avoid = others || [];
    let x = w / 2;
    let y = h / 2;
    for (let attempt = 0; attempt < 40; attempt++) {
      x = m + Math.random() * (w - m * 2);
      y = m + Math.random() * (h - m * 2);
      const farFromCenter = Math.hypot(x - w / 2, y - h / 2) > 140;
      const farFromHeal =
        !state.healCircle ||
        Math.hypot(x - state.healCircle.x, y - state.healCircle.y) >
          state.healCircle.r + 32;
      let farFromOthers = true;
      for (let i = 0; i < avoid.length; i += 1) {
        if (
          Math.hypot(x - avoid[i].x, y - avoid[i].y) <=
          avoid[i].radius + kind.radius + 6
        ) {
          farFromOthers = false;
          break;
        }
      }
      if (farFromCenter && farFromHeal && farFromOthers) break;
    }
    return {
      kind: kind.key,
      name: kind.name,
      color: kind.color,
      x: x,
      y: y,
      radius: kind.radius,
      w: kind.w,
      h: kind.h,
      hits: kind.hits,
      lastHitSwing: 0,
      img: RESOURCE_IMAGES[kind.key]
    };
  }

  function resourceKindByKey(key) {
    for (let i = 0; i < cfg.resources.kinds.length; i += 1) {
      if (cfg.resources.kinds[i].key === key) return cfg.resources.kinds[i];
    }
    return null;
  }

  function buildResourceNodes() {
    const nodes = [];
    cfg.resources.kinds.forEach(function (kind) {
      for (let i = 0; i < kind.count; i++) {
        nodes.push(makeResourceNode(kind, nodes));
      }
    });
    return nodes;
  }

  function damageGoldVein(amount) {
    const vein = state.goldVein;
    if (!vein || vein.hp <= 0 || amount <= 0) return;
    const gc = cfg.goldVein;
    vein.hp = Math.max(0, vein.hp - amount);
    const due = Math.floor((gc.hp - vein.hp) / gc.dropStepHp);
    if (due > vein.dropped) {
      const items = [];
      for (let i = 0; i < due - vein.dropped; i++) {
        items.push({ kind: "gold", value: gc.dropAmount });
      }
      spawnPickupBurst(items, vein.x, vein.y);
      vein.dropped = due;
    }
    if (vein.hp <= 0) {
      spawnPickup("gold", gc.destroyBonus, vein.x, vein.y);
      state.goldVein = null;
      showGameToast("Altın madeni parçalandı! +" + gc.destroyBonus + " altın");
    }
  }

  function getHealRateMaxLevel() {
    return Math.round(
      (cfg.healCircle.healRateMax - cfg.healCircle.healPerSecond) / cfg.healCircle.healRateStep
    );
  }

  function getHealRadiusMaxLevel() {
    return Math.round(
      (cfg.healCircle.radiusMax - cfg.healCircle.radius) / cfg.healCircle.radiusStep
    );
  }

  function getHealRate() {
    const level = Math.min(state.healRateLevel, getHealRateMaxLevel());
    return cfg.healCircle.healPerSecond + level * cfg.healCircle.healRateStep;
  }

  function getHealRadius() {
    const level = Math.min(state.healRadiusLevel, getHealRadiusMaxLevel());
    return cfg.healCircle.radius + level * cfg.healCircle.radiusStep;
  }

  function getHealUpgradeCost(level) {
    return cfg.healCircle.upgradeBaseCost + level * cfg.healCircle.upgradeCostStep;
  }

  function formatRate(value) {
    return value.toFixed(1).replace(".", ",");
  }

  function getCurrentSection() {
    return Math.floor((state.wave - 1) / cfg.boss.everyWaves) + 1;
  }

  function enemySpeedCapAt(wave) {
    const theoretical = function (w) {
      return Math.min(
        cfg.player.speed * Math.pow(cfg.player.speedMultiplier, w - 1),
        cfg.player.maxSpeed
      );
    };
    const fromWave = cfg.enemy.lateSpeedFromWave;
    const plateau = cfg.player.maxSpeed * cfg.enemy.speedCapRatio;
    if (wave < fromWave) return theoretical(wave) * cfg.enemy.speedCapRatio;
    const anchor = theoretical(fromWave) * cfg.enemy.speedCapRatio;
    const capWave = cfg.enemy.lateSpeedCapWave;
    if (capWave <= fromWave) return Math.min(anchor, plateau);
    const growth = Math.pow(plateau / anchor, 1 / (capWave - fromWave));
    return Math.min(anchor * Math.pow(growth, wave - fromWave), plateau);
  }

  function buildWaveQueue(wave) {
    const total = getWaveEnemyCount(wave);
    const queue = [];
    const typeKeys = Object.keys(cfg.enemy.types);

    for (const key of typeKeys) {
      if (key === "enemy-1") continue;
      const tc = cfg.enemy.types[key];
      if (!tc.minWave || wave < tc.minWave) continue;
      const count = Math.max(1, Math.round(total * tc.ratio));
      for (let i = 0; i < count && queue.length < total; i++) queue.push(key);
    }
    while (queue.length < total) queue.push("enemy-1");

    for (let i = queue.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = queue[i];
      queue[i] = queue[j];
      queue[j] = tmp;
    }
    return queue;
  }

  function createInitialState() {
    const waveQueue = buildWaveQueue(1);
    const rifleOwned = loadRifle();
    const twinBarrelOwned = loadTwinBarrel();
    const tripleBarrelOwned = loadTripleBarrel();
    const minigunOwned = loadMinigun();
    const laserOwned = loadLaser();
    const grenadeOwned = loadGrenade();
    const mineOwned = loadMine();
    const freezeBombOwned = loadFreezeBomb();
    const pickaxe = loadPickaxe();
    applyPickaxeSkin(pickaxe);
    let weaponType = loadEquipChoice(
      EQUIP_WEAPON_STORAGE_KEY,
      ["pistol", "rifle", "minigun", "laser"],
      "pistol"
    );
    if (weaponType === "rifle" && !rifleOwned) weaponType = "pistol";
    if (weaponType === "minigun" && !minigunOwned) weaponType = "pistol";
    if (weaponType === "laser" && !laserOwned) weaponType = "pistol";
    let barrelType = loadEquipChoice(
      EQUIP_BARREL_STORAGE_KEY,
      ["single", "twin", "triple"],
      "single"
    );
    if (barrelType === "twin" && !twinBarrelOwned) barrelType = "single";
    if (barrelType === "triple" && !tripleBarrelOwned) barrelType = "single";
    const healCircle = buildHealCircle(1, cfg.healCircle.radius);
    return {
      running: false,
      gameOver: false,
      score: 0,
      gold: 0,
      wave: 1,
      waveQueue: waveQueue,
      waveTotalEnemies: waveQueue.length,
      waveSpawned: 0,
      speedLevel: 0,
      projectileSpeed: cfg.projectile.speed,
      projectileDamage: weaponType === "rifle"
        ? cfg.weapons.rifle.damage
        : cfg.projectile.damage,
      bulletSpeedBoughtThisWave: false,
      moveSpeedLevel: 0,
      playerSpeed: cfg.player.speed,
      moveSpeedBoughtThisWave: false,
      healthLevel: 0,
      armorLevel: 0,
      bossSpawned: false,
      graceActive: false,
      graceRemaining: 0,
      healCircle: healCircle,
      healAccum: 0,
      healRateLevel: 0,
      healRadiusLevel: 0,
      twinBarrelOwned: twinBarrelOwned,
      tripleBarrelOwned: tripleBarrelOwned,
      rifleOwned: rifleOwned,
      minigunOwned: minigunOwned,
      minigunAmmo: 0,
      laserOwned: laserOwned,
      laserEnergy: cfg.weapons.laser.energyMax,
      laserOverheat: 0,
      laserTickTimer: 0,
      laserBeam: null,
      grenadeOwned: grenadeOwned,
      grenadeStock: 0,
      grenades: [],
      explosions: [],
      lastGrenadeAt: 0,
      mineOwned: mineOwned,
      mineStock: 0,
      mines: [],
      lastMineAt: 0,
      freezeBombOwned: freezeBombOwned,
      freezeBombStock: 0,
      freezeActive: false,
      freezeRemaining: 0,
      lastFreezeAt: 0,      selectedThrowable: grenadeOwned ? "grenade" : mineOwned ? "mine" : null,
      weaponType: weaponType,
      barrelType: barrelType,
      enemySpeedOverride: null,
      checkpoint: null,
      checkpointToastShown: false,
      maxAmmo: cfg.projectile.magazineCapacity,
      ammo: cfg.projectile.magazineCapacity,
      magTierIndex: 0,
      magBoughtThisWave: false,
      waveBreak: false,
      marketOnly: false,
      marketResume: false,
      resourceMode: false,
      reloading: false,
      reloadUntil: 0,
      spawnTimer: 0,
      lastShotAt: 0,
      muzzleFlash: null,
      recoil: { x: 0, y: 0, rotation: 0 },
      recoilDrift: { x: 0, y: 0 },
      player: {
        x: cfg.arena.width / 2,
        y: cfg.arena.height / 2,
        facingAngle: -Math.PI / 2,
        maxHp: cfg.player.maxHp,
        hp: cfg.player.maxHp,
        maxArmor: cfg.player.maxArmor,
        armor: cfg.player.armorStart,
        contactCooldown: 0
      },
      projectiles: [],
      shellCasings: [],
      bagSlots: Array.from({ length: 15 }, function () { return { kind: "", count: 0 }; }),
      enemyProjectiles: [],
      enemies: [],
      pickups: [],
      rubyVein: null,
      goldVein: null,
      mineCircle: null,
      mineTarget: null,
      resourceNodes: [],
      resourceRespawns: [],
      inventory: { wood: 0, stone: 0, food: 0, copper: 0, iron: 0, gold: 0, diamond: 0 },
      pickaxe: pickaxe,
      harvestSwing: 0,
      harvestSwingId: 0,
      harvestSwingGap: 0
    };
  }

  function getSpeedUpgradeCost() {
    return cfg.projectile.upgradeBaseCost + state.speedLevel * cfg.projectile.upgradeCostStep;
  }

  function getMoveSpeedUpgradeCost() {
    return cfg.player.moveUpgradeBaseCost + state.moveSpeedLevel * cfg.player.moveUpgradeCostStep;
  }

  function getHealthUpgradeCost() {
    return cfg.player.healthUpgradeBaseCost + state.healthLevel * cfg.player.healthUpgradeCostStep;
  }

  function getArmorUpgradeCost() {
    return cfg.player.armorUpgradeBaseCost + state.armorLevel * cfg.player.armorUpgradeCostStep;
  }

  function addArmor(amount) {
    state.player.armor = Math.min(state.player.maxArmor, state.player.armor + amount);
    updateHud();
  }

  function randomPickupKind() {
    const kinds = cfg.boss.randomDropKinds;
    return kinds[Math.floor(Math.random() * kinds.length)];
  }

  function spawnPickup(kind, value, x, y) {
    const pk = cfg.enemy.armorPickup;
    const colors = cfg.pickups.colors;
    const margin = pk.radius + 16;
    const rand = function (min, max) { return min + Math.random() * (max - min); };
    const px = typeof x === "number"
      ? Math.max(margin, Math.min(cfg.arena.width - margin, x))
      : rand(margin, cfg.arena.width - margin);
    const py = typeof y === "number"
      ? Math.max(margin, Math.min(cfg.arena.height - margin, y))
      : rand(margin, cfg.arena.height - margin);

    state.pickups.push({
      x: px,
      y: py,
      kind: kind,
      value: value,
      ttl: pk.ttlSeconds,
      radius: pk.radius,
      color: (colors && colors[kind]) || pk.color,
      pulse: Math.random() * Math.PI * 2
    });
  }

  function spawnPickupBurst(items, cx, cy) {
    for (const item of items) {
      const angle = Math.random() * Math.PI * 2;
      const dist = 28 + Math.random() * 70;
      spawnPickup(item.kind, item.value, cx + Math.cos(angle) * dist, cy + Math.sin(angle) * dist);
    }
  }

  function buildBossDeathDrops() {
    const b = cfg.boss;
    const section = getCurrentSection();
    const growth = Math.pow(b.deathDropGrowth, section - 1);
    const total = b.deathDropBaseCount + (section - 1);
    const drops = [];

    for (let i = 0; i < total; i++) {
      const kind = i < b.deathDropKinds.length
        ? b.deathDropKinds[i]
        : randomPickupKind();
      const base = b.deathDropValues[kind] || 10;
      drops.push({ kind: kind, value: Math.max(1, Math.round(base * growth)) });
    }
    return drops;
  }

  function collectPickup(pk) {
    if (pk.kind === "health") {
      state.player.hp = Math.min(state.player.maxHp, state.player.hp + pk.value);
      updateHud();
    } else if (pk.kind === "gold") {
      state.gold += pk.value;
      updateHud();
    } else if (pk.kind === "ruby") {
      rubies = Math.round((rubies + pk.value) * 10) / 10;
      saveRubies(rubies);
      renderRubies();
      showGameToast("+" + formatRubyAmount(pk.value) + " Yakut!");
    } else {
      addArmor(pk.value);
    }
  }

  // Half-Life tarzı hasar: zırh hasarın %80'ini emer, her 2 emilen hasar zırhtan 1 puan götürür
  function applyDamage(amount, ignoreArmor) {
    let damage = amount;
    if (!ignoreArmor && state.player.armor > 0) {
      const absorbed = Math.min(
        amount * cfg.player.armorAbsorbRatio,
        state.player.armor * cfg.player.armorEfficiency
      );
      state.player.armor = Math.max(0, state.player.armor - absorbed / cfg.player.armorEfficiency);
      damage = amount - absorbed;
    }
    state.player.hp -= damage;
  }

  function checkPlayerDeath() {
    if (state.player.hp > 0) return false;
    state.player.hp = 0;
    state.gameOver = true;
    state.running = false;
    state.laserBeam = null;
    stopMinigunSfx();
    stopLaserSfx();
    minigunSpinUntil = 0;
    startBtn.textContent = "Tekrar Oyna";
    showGameOverModal();
    return true;
  }

  function handleEnemyKilled(e) {
    state.score += e.score;
    state.gold += e.gold;
    let dropped = false;
    if (e.isBoss) {
      spawnPickupBurst(buildBossDeathDrops(), e.x, e.y);
      dropped = true;
      if (state.mineCircle && state.mineCircle.countdown === null) {
        state.mineCircle.countdown = cfg.rubyMine.circle.postBossSeconds;
        showGameToast(
          "Yakut madeni " +
            cfg.rubyMine.circle.postBossSeconds +
            " saniye sonra kapanacak!"
        );
      }
    } else {
      const drop = cfg.enemy.types[e.type] ? cfg.enemy.types[e.type].armorDrop : 0;
      if (drop) {
        spawnPickup("armor", drop);
        dropped = true;
      }
    }
    const waveCleared =
      state.enemies.length === 0 && state.waveSpawned >= state.waveTotalEnemies;
    if (waveCleared && !dropped) {
      spawnPickup("armor", cfg.enemy.waveEndArmorValue);
    }
    updateHud();
  }

  function pushEnemyProjectile(x, y, dirX, dirY, shotCfg) {
    state.enemyProjectiles.push({
      x: x,
      y: y,
      vx: dirX * shotCfg.speed,
      vy: dirY * shotCfg.speed,
      radius: shotCfg.radius,
      damage: shotCfg.damage,
      color: shotCfg.color
    });
  }

  function formatSpeed(pxPerSec) {
    return (pxPerSec / 10).toFixed(1).replace(".", ",");
  }

  function renderAmmoRack() {
    if (state.weaponType === "laser") {
      ammoRackEl.hidden = true;
      laserEnergyEl.hidden = false;
      updateEnergyHud();
      return;
    }
    laserEnergyEl.hidden = true;
    if (state.weaponType === "minigun") {
      ammoRackEl.hidden = true;
      ammoTextEl.textContent = state.minigunAmmo + " mermi";
      ammoHintEl.classList.remove("is-empty", "is-reloading");
      if (state.minigunAmmo <= 0) {
        ammoHintEl.textContent = "Minigun mermisi bitti — marketten kemer al";
        ammoHintEl.classList.add("is-empty");
      } else {
        ammoHintEl.textContent = "Kemer mermisi: kesintisiz ateş";
      }
      return;
    }
    ammoRackEl.hidden = false;
    ammoRackEl.classList.toggle("is-twin", state.barrelType === "twin");
    ammoRackEl.classList.toggle("is-compact", state.maxAmmo > 10 && state.maxAmmo <= 24);
    ammoRackEl.classList.toggle("is-micro", state.maxAmmo > 24);

    if (ammoRackEl.childElementCount !== state.maxAmmo) {
      ammoRackEl.innerHTML = "";
      for (let i = 0; i < state.maxAmmo; i++) {
        const bullet = document.createElement("span");
        bullet.className = "bullet-icon";
        ammoRackEl.appendChild(bullet);
      }
    }

    const icons = ammoRackEl.children;
    for (let i = 0; i < icons.length; i++) {
      icons[i].classList.toggle("is-spent", i >= state.ammo);
    }

    ammoTextEl.textContent = state.ammo + " / " + state.maxAmmo;
    ammoHintEl.classList.remove("is-empty", "is-reloading");
    if (state.reloading) {
      ammoHintEl.textContent = "Dolduruluyor...";
      ammoHintEl.classList.add("is-reloading");
    } else if (state.ammo === 0) {
      ammoHintEl.textContent = "Mermi bitti! R ile doldur";
      ammoHintEl.classList.add("is-empty");
    } else {
      ammoHintEl.textContent = "Doldurmak için R tuşuna bas";
    }
  }

  function updateEnergyHud() {
    const lg = cfg.weapons.laser;
    const ratio = Math.max(0, Math.min(1, state.laserEnergy / lg.energyMax));
    laserEnergyFillEl.style.width = (ratio * 100).toFixed(1) + "%";
    ammoTextEl.textContent = "Enerji: " + Math.ceil(state.laserEnergy) + " / " + lg.energyMax;
    ammoHintEl.classList.remove("is-empty", "is-reloading");
    if (state.laserOverheat > 0) {
      ammoHintEl.textContent = "Aşırı ısınma! Soğuyor...";
      ammoHintEl.classList.add("is-empty");
    } else {
      ammoHintEl.textContent = "Ateş etmek için basılı tut";
    }
  }

  function updateHud() {
    checkRubyMilestones();
    renderInventory();
    const remainingEnemies = (state.waveTotalEnemies - state.waveSpawned) + state.enemies.length;
    const hpValue = Math.max(0, Math.ceil(state.player.hp));
    const maxHp = Math.max(1, state.player.maxHp);
    const hpRatio = Math.max(0, Math.min(1, state.player.hp / maxHp));
    hpEl.textContent = hpValue + " / " + maxHp;
    hpFillEl.style.width = (hpRatio * 100).toFixed(1) + "%";
    hpFillEl.classList.toggle("is-mid", hpRatio <= 0.5 && hpRatio > 0.25);
    hpFillEl.classList.toggle("is-low", hpRatio <= 0.25);
    hpBarEl.setAttribute("aria-valuemax", maxHp);
    hpBarEl.setAttribute("aria-valuenow", hpValue);

    const armorValue = Math.max(0, Math.ceil(state.player.armor));
    const maxArmor = Math.max(1, state.player.maxArmor);
    const armorRatio = Math.max(0, Math.min(1, state.player.armor / maxArmor));
    armorEl.textContent = armorValue + " / " + maxArmor;
    armorFillEl.style.width = (armorRatio * 100).toFixed(1) + "%";
    armorBarEl.setAttribute("aria-valuemax", maxArmor);
    armorBarEl.setAttribute("aria-valuenow", armorValue);
    scoreEl.textContent = state.score;
    goldEl.textContent = state.gold;
    const equippedWeaponName = state.weaponType === "rifle"
      ? cfg.weapons.rifle.name
      : state.weaponType === "minigun"
        ? cfg.weapons.minigun.name
        : state.weaponType === "laser"
          ? cfg.weapons.laser.name
          : cfg.weapons.defaultName;
    hudWeaponEl.textContent = equippedWeaponName;
    const wavesPerSection = cfg.boss.everyWaves;
    waveEl.textContent = (((state.wave - 1) % wavesPerSection) + 1) + " / " + wavesPerSection;
    sectionEl.textContent = getCurrentSection();
    const boss = state.enemies.find(function (en) { return en.isBoss; });
    if (!state.graceActive) graceBannerEl.hidden = true;
    if (boss) {
      bossBarEl.hidden = false;
      const bossRatio = Math.max(0, Math.min(1, boss.hp / boss.maxHp));
      bossBarFillEl.style.width = (bossRatio * 100).toFixed(1) + "%";
      bossBarHpEl.textContent = Math.max(0, Math.ceil(boss.hp)) + " / " + boss.maxHp;
      enemiesEl.textContent = "Boss";
    } else {
      bossBarEl.hidden = true;
      enemiesEl.textContent = Math.max(0, remainingEnemies);
    }
    bulletSpeedEl.textContent = formatSpeed(state.projectileSpeed);
    bulletDamageEl.textContent = state.weaponType === "minigun"
      ? cfg.weapons.minigun.damage
      : state.weaponType === "laser"
        ? cfg.weapons.laser.tickDamage
        : state.projectileDamage;
    moveSpeedEl.textContent = formatSpeed(state.playerSpeed);
    weaponTypeEl.textContent = equippedWeaponName;
    barrelTypeEl.textContent = state.weaponType === "minigun" || state.weaponType === "laser"
      ? "Yok"
      : state.barrelType === "twin"
        ? cfg.weapons.twinBarrel.barrelName
        : state.barrelType === "triple"
          ? cfg.weapons.tripleBarrel.barrelName
          : cfg.weapons.barrelSingleName;
    statGrenadeEl.textContent = state.grenadeOwned
      ? state.grenadeStock + " adet"
      : "Kilitli";
    statMineEl.textContent = state.mineOwned
      ? state.mineStock + " adet"
      : "Kilitli";
    statFreezeEl.textContent = state.freezeBombOwned
      ? state.freezeBombStock + " adet"
      : "Kilitli";
    if (state.selectedThrowable === "grenade") {
      statSelectedThrowableEl.textContent = "El Bombası";
    } else if (state.selectedThrowable === "mine") {
      statSelectedThrowableEl.textContent = "Mayın";
    } else {
      statSelectedThrowableEl.textContent = "Yok";
    }
    renderAmmoRack();
  }

  function spawnEnemy(typeKey) {
    const typeCfg = cfg.enemy.types[typeKey] || cfg.enemy.types["enemy-1"];
    const w = cfg.arena.width;
    const h = cfg.arena.height;
    const edge = Math.floor(Math.random() * 4);
    let x = 0;
    let y = 0;

    if (edge === 0) {
      x = Math.random() * w;
      y = -typeCfg.radius;
    } else if (edge === 1) {
      x = w + typeCfg.radius;
      y = Math.random() * h;
    } else if (edge === 2) {
      x = Math.random() * w;
      y = h + typeCfg.radius;
    } else {
      x = -typeCfg.radius;
      y = Math.random() * h;
    }

    state.enemies.push({
      type: typeKey,
      x: x,
      y: y,
      hp: typeCfg.hp,
      maxHp: typeCfg.hp,
      radius: typeCfg.radius,
      speedFactor: typeCfg.speedFactor,
      playerSpeedRatio: typeCfg.playerSpeedRatio || 0,
      stopDistance: typeCfg.projectile ? typeCfg.projectile.stopDistance : 0,
      projectileCfg: typeCfg.projectile || null,
      fireCooldown: typeCfg.projectile
        ? typeCfg.projectile.intervalSeconds * (0.5 + Math.random() * 0.5)
        : 0,
      contactDamage: typeCfg.contactDamage || 5,
      gold: typeCfg.gold,
      score: typeCfg.score,
      color: typeCfg.color,
      shape: typeCfg.shape
    });
  }

  function spawnBoss() {
    const b = cfg.boss;
    const bossHp = Math.round(
      b.hp * Math.pow(b.hpGrowthPerBoss, getCurrentSection() - 1)
    );
    const w = cfg.arena.width;
    const h = cfg.arena.height;
    const edge = Math.floor(Math.random() * 4);
    let x = 0;
    let y = 0;

    if (edge === 0) {
      x = Math.random() * w;
      y = -b.radius;
    } else if (edge === 1) {
      x = w + b.radius;
      y = Math.random() * h;
    } else if (edge === 2) {
      x = Math.random() * w;
      y = h + b.radius;
    } else {
      x = -b.radius;
      y = Math.random() * h;
    }

    state.enemies.push({
      type: "boss",
      isBoss: true,
      x: x,
      y: y,
      hp: bossHp,
      maxHp: bossHp,
      radius: b.radius,
      speedFactor: b.speedFactor,
      fireCooldown: b.projectile.intervalSeconds * 0.75,
      contactDamage: b.contactDamage,
      gold: b.gold,
      score: b.score,
      color: b.color,
      shape: "boss"
    });
    spawnMineCircle();
    showGameToast("Yakut madeni açıldı — hedefi yık, mermiler alandan çıkmaz!");
  }

  function updateWaveModal() {
    waveModalTitleEl.textContent = state.marketOnly
      ? "Market"
      : "Dalga " + state.wave + " Hazırlığı";
    modalGoldEl.textContent = state.gold;
    modalRubiesEl.textContent = formatRubyAmount(rubies);
    modalBestEl.textContent = bestScore;
    waveReadyBtn.disabled = false;
    waveReadyBtn.textContent = state.marketOnly ? "Kapat" : "Yeni Dalgayı Başlat";
    updateWeaponsModal();
    updateToolModal();
    updateBulletSpeedModal();
    updateMoveSpeedModal();
    updateHealthModal();
    updateArmorModal();
    const healShopVisible = getCurrentSection() >= 3;
    healRateBoxEl.hidden = !healShopVisible;
    healRadiusBoxEl.hidden = !healShopVisible;
    if (healShopVisible) {
      updateHealRateModal();
      updateHealRadiusModal();
    }

    const tiers = cfg.projectile.magazineTiers;
    const costs = cfg.projectile.magazineCosts;

    if (state.magBoughtThisWave) {
      magOfferTitleEl.textContent = state.maxAmmo + "'lık Şarjör Aktif";
      magOfferDescEl.textContent = "Bu dalga için şarjör yükseltmesi satın alındı.";
      buyMagBtn.textContent = "Satın Alındı";
      buyMagBtn.disabled = true;
      return;
    }

    if (state.magTierIndex >= tiers.length) {
      magOfferTitleEl.textContent = "Maksimum Kapasite (50)";
      magOfferDescEl.textContent = "Tüm şarjör yükseltmeleri tamamlandı.";
      buyMagBtn.textContent = "Maksimum Seviye";
      buyMagBtn.disabled = true;
      return;
    }

    const nextTier = tiers[state.magTierIndex];
    const cost = costs[state.magTierIndex];
    magOfferTitleEl.textContent = nextTier + "'lık Şarjör";
    magOfferDescEl.textContent = "Mermi kapasitesini " + nextTier + " mermiye çıkarır.";
    buyMagBtn.textContent = "Satın Al (" + cost + " Altın)";
    buyMagBtn.disabled = state.gold < cost;
  }

  function isWeaponOwned(type) {
    if (type === "pistol") return true;
    if (type === "rifle") return state.rifleOwned;
    if (type === "minigun") return state.minigunOwned;
    if (type === "laser") return state.laserOwned;
    return false;
  }

  function isBarrelOwned(type) {
    if (type === "single") return true;
    if (type === "twin") return state.twinBarrelOwned;
    if (type === "triple") return state.tripleBarrelOwned;
    return false;
  }

  function equipWeapon(type) {
    if (!isWeaponOwned(type)) return false;
    state.weaponType = type;
    state.projectileDamage = type === "rifle"
      ? cfg.weapons.rifle.damage
      : cfg.projectile.damage;
    saveEquipChoice(EQUIP_WEAPON_STORAGE_KEY, type);
    updateHud();
    updateWaveModal();
    return true;
  }

  function equipBarrel(type) {
    if (!isBarrelOwned(type)) return false;
    state.barrelType = type;
    saveEquipChoice(EQUIP_BARREL_STORAGE_KEY, type);
    updateHud();
    updateWaveModal();
    return true;
  }

  const QUICK_WEAPONS = {
    Digit1: "pistol",
    Digit2: "rifle",
    Digit3: "minigun",
    Digit4: "laser"
  };

  function getWeaponDisplayName(type) {
    if (type === "rifle") return cfg.weapons.rifle.name;
    if (type === "minigun") return cfg.weapons.minigun.name;
    if (type === "laser") return cfg.weapons.laser.name;
    return cfg.weapons.defaultName;
  }

  function quickEquipWeapon(type) {
    const name = getWeaponDisplayName(type);
    if (!isWeaponOwned(type)) {
      showGameToast(name + " kilitli — marketten al");
      return;
    }
    if (state.weaponType === type) return;
    equipWeapon(type);
    showGameToast(name + " kuşanıldı");
  }

  function tryThrowGrenade() {
    if (state.gameOver || state.waveBreak || !state.running) return;
    if (!state.grenadeOwned) {
      showGameToast("El Bombası kilitli — marketten al");
      return;
    }
    if (state.grenadeStock <= 0) {
      showGameToast("El bombası yok — marketten al");
      return;
    }
    const gd = cfg.weapons.grenade;
    const now = performance.now();
    if (now - state.lastGrenadeAt < gd.cooldownMs) return;
    state.lastGrenadeAt = now;
    state.grenadeStock -= 1;
    const dx = pointer.x - state.player.x;
    const dy = pointer.y - state.player.y;
    const len = Math.hypot(dx, dy) || 1;
    const dist = Math.min(len, gd.throwRange);
    state.grenades.push({
      x: state.player.x,
      y: state.player.y,
      targetX: state.player.x + (dx / len) * dist,
      targetY: state.player.y + (dy / len) * dist,
      fuse: -1
    });
    playSfx("grenade");
    updateHud();
  }

  function tryPlaceMine() {
    if (state.gameOver || state.waveBreak || !state.running) return;
    if (!state.mineOwned) {
      showGameToast("Mayın kilitli — marketten al");
      return;
    }
    if (state.mineStock <= 0) {
      showGameToast("Mayın yok — marketten al");
      return;
    }
    const md = cfg.weapons.mine;
    const now = performance.now();
    if (now - state.lastMineAt < md.placeCooldownMs) return;
    if (state.mines.length >= md.maxActive) {
      showGameToast("Maksimum " + md.maxActive + " mayın");
      return;
    }
    state.lastMineAt = now;
    state.mineStock -= 1;
    state.mines.push({
      x: state.player.x,
      y: state.player.y,
      armRemaining: md.armSeconds
    });
    playSfx("mine");
    updateHud();
  }

  function cycleThrowable() {
    const owned = [];
    if (state.grenadeOwned) owned.push("grenade");
    if (state.mineOwned) owned.push("mine");
    if (state.freezeBombOwned) owned.push("freeze");
    if (owned.length === 0) {
      showGameToast("Sarf malzemen yok — marketten al");
      return;
    }
    let idx = owned.indexOf(state.selectedThrowable);
    if (idx === -1 || idx >= owned.length - 1) idx = -1;
    state.selectedThrowable = owned[idx + 1];
    if (state.selectedThrowable === "grenade") {
      showGameToast("El Bombası seçildi — SPACE ile fırlat");
    } else if (state.selectedThrowable === "mine") {
      showGameToast("Mayın seçildi — SPACE ile koy");
    } else {
      showGameToast("Buz Bombası seçildi — SPACE ile tüm düşmanları donurur");
    }
    updateHud();
  }

  function useSelectedThrowable() {
    if (state.selectedThrowable === "grenade") {
      tryThrowGrenade();
    } else if (state.selectedThrowable === "mine") {
      tryPlaceMine();
    } else if (state.selectedThrowable === "freeze") {
      tryFreezeBomb();
    } else {
      showGameToast("Sarf malzemesi seçili değil — Q ile seçin");
    }
  }

  function tryFreezeBomb() {
    if (state.gameOver || state.waveBreak || !state.running) return;
    if (!state.freezeBombOwned) {
      showGameToast("Buz Bombası kilitli — marketten al");
      return;
    }
    if (state.freezeBombStock <= 0) {
      showGameToast("Buz bombası yok — marketten al");
      return;
    }
    const fd = cfg.weapons.freezeBomb;
    const now = performance.now();
    if (now - state.lastFreezeAt < fd.cooldownMs) return;
    state.lastFreezeAt = now;
    state.freezeBombStock -= 1;
    state.freezeActive = true;
    state.freezeRemaining = fd.durationSeconds;
    playSfx("freeze");
    updateHud();
    showGameToast("Buz Bombası: tüm düşmanlar " + fd.durationSeconds + " saniye dondu");
  }

  function explodeAt(x, y, radius, damage, hitsMineTarget) {
    state.explosions.push({ x: x, y: y, radius: radius, ttl: 0.35, age: 0 });
    for (let i = state.enemies.length - 1; i >= 0; i--) {
      const e = state.enemies[i];
      if (Math.hypot(e.x - x, e.y - y) <= radius + e.radius) {
        e.hp -= damage;
        if (e.hp <= 0) {
          state.enemies.splice(i, 1);
          handleEnemyKilled(e);
        }
      }
    }
    if (hitsMineTarget && state.mineTarget && state.mineTarget.hp > 0) {
      const t = state.mineTarget;
      if (Math.hypot(t.x - x, t.y - y) <= radius + t.radius) {
        damageMineTarget(damage * getMineBoostMultiplier());
      }
    }
    if (state.rubyVein) {
      const vein = state.rubyVein;
      if (Math.hypot(vein.x - x, vein.y - y) <= radius + vein.radius) {
        damageRubyVein(damage);
      }
    }
    if (state.goldVein) {
      const goldVein = state.goldVein;
      if (Math.hypot(goldVein.x - x, goldVein.y - y) <= radius + goldVein.radius) {
        damageGoldVein(damage);
      }
    }
    updateHud();
  }

  function explodeGrenade(g) {
    const gd = cfg.weapons.grenade;
    explodeAt(g.x, g.y, gd.radius, gd.damage, true);
  }

  function explodeMine(m) {
    const md = cfg.weapons.mine;
    explodeAt(m.x, m.y, md.radius, md.damage, false);
  }

  function updateLoadoutPanel() {
    loadoutWeaponBtns.forEach(function (btn) {
      const type = btn.getAttribute("data-weapon");
      const owned = isWeaponOwned(type);
      const active = state.weaponType === type;
      btn.disabled = !owned;
      btn.classList.toggle("is-active", active);
      const status = btn.querySelector(".loadout-status");
      if (status) {
        status.textContent = !owned
          ? "Kilitli — Marketten al"
          : active
            ? "Kuşanıldı"
            : "Kuşanmak için tıkla";
      }
    });

    loadoutBarrelBtns.forEach(function (btn) {
      const type = btn.getAttribute("data-barrel");
      const owned = isBarrelOwned(type);
      const blocked = state.weaponType === "minigun" || state.weaponType === "laser";
      const active = !blocked && state.barrelType === type;
      btn.disabled = !owned || blocked;
      btn.classList.toggle("is-active", active);
      const status = btn.querySelector(".loadout-status");
      if (status) {
        status.textContent = blocked
          ? (state.weaponType === "minigun"
            ? "Minigun namlu kullanamaz"
            : "Lazer namlu kullanamaz")
          : !owned
            ? "Kilitli — Marketten al"
            : active
              ? "Kuşanıldı"
              : "Kuşanmak için tıkla";
      }
    });
  }

  function setLoadoutPanelOpen(open) {
    loadoutPanelEl.hidden = !open;
    setMarketShopVisible(!open);
    btnLoadoutEl.setAttribute("aria-expanded", open ? "true" : "false");
    btnLoadoutEl.textContent = open ? "Markete Dön" : "Silahlarım";
    if (open) updateLoadoutPanel();
  }

  function updateToolModal() {
    const tool = cfg.tools.stonePickaxe;
    if (state.pickaxe !== "tree") {
      stonePickaxeTitleEl.textContent = tool.name + " — Dönüştürüldü";
      stonePickaxeDescEl.textContent = "Ağaç kazma taş kazmaya dönüştürüldü.";
      buyStonePickaxeBtn.textContent = "Dönüştürüldü";
      buyStonePickaxeBtn.disabled = true;
      return;
    }
    const wood = state.inventory.wood || 0;
    const stone = state.inventory.stone || 0;
    stonePickaxeTitleEl.textContent = tool.name;
    stonePickaxeDescEl.textContent =
      "Ağaç kazmayı taş kazmaya dönüştürür. Gerekli: " +
      tool.woodCost + " odun + " + tool.stoneCost +
      " taş. (Eldeki: " + wood + " odun, " + stone + " taş)";
    buyStonePickaxeBtn.textContent =
      "Dönüştür (" + tool.woodCost + " Odun + " + tool.stoneCost + " Taş)";
    buyStonePickaxeBtn.disabled =
      wood < tool.woodCost || stone < tool.stoneCost;
  }

  function updateWeaponsModal() {
    const rifle = cfg.weapons.rifle;
    const twin = cfg.weapons.twinBarrel;

    if (!state.rifleOwned) {
      rifleOfferTitleEl.textContent = rifle.name;
      rifleOfferDescEl.textContent = "Mermi gücünü " + rifle.damage + "'a çıkarır.";
      buyRifleBtn.textContent = "Satın Al (" + rifle.cost + " Yakut)";
      buyRifleBtn.disabled = rubies < rifle.cost;
    } else if (state.weaponType === "rifle") {
      rifleOfferTitleEl.textContent = rifle.name + " — Kuşanıldı";
      rifleOfferDescEl.textContent = "Mermi gücü " + rifle.damage + " olarak aktif.";
      buyRifleBtn.textContent = "Kuşanıldı";
      buyRifleBtn.disabled = true;
    } else {
      rifleOfferTitleEl.textContent = rifle.name + " — Sahipsiniz";
      rifleOfferDescEl.textContent = "Mermi gücünü " + rifle.damage + "'a çıkarır.";
      buyRifleBtn.textContent = "Kuşan";
      buyRifleBtn.disabled = false;
    }

    if (!state.twinBarrelOwned) {
      barrelOfferTitleEl.textContent = twin.name;
      barrelOfferDescEl.textContent =
        "Her atışta 2 mermi fırlatır ve 2 mermi harcar.";
      buyBarrelBtn.textContent = "Satın Al (" + twin.cost + " Yakut)";
      buyBarrelBtn.disabled = rubies < twin.cost;
    } else if (state.barrelType === "twin") {
      barrelOfferTitleEl.textContent = twin.name + " — Kuşanıldı";
      barrelOfferDescEl.textContent =
        "Her atışta 2 mermi fırlatır ve 2 mermi harcar.";
      buyBarrelBtn.textContent = "Kuşanıldı";
      buyBarrelBtn.disabled = true;
    } else {
      barrelOfferTitleEl.textContent = twin.name + " — Sahipsiniz";
      barrelOfferDescEl.textContent =
        "Her atışta 2 mermi fırlatır ve 2 mermi harcar.";
      buyBarrelBtn.textContent = "Kuşan";
      buyBarrelBtn.disabled = false;
    }

    const triple = cfg.weapons.tripleBarrel;
    if (!state.tripleBarrelOwned) {
      tripleOfferTitleEl.textContent = triple.name;
      tripleOfferDescEl.textContent =
        "Her atışta 3 mermi fırlatır ve 3 mermi harcar.";
      buyTripleBarrelBtn.textContent = "Satın Al (" + triple.cost + " Yakut)";
      buyTripleBarrelBtn.disabled = rubies < triple.cost;
    } else if (state.barrelType === "triple") {
      tripleOfferTitleEl.textContent = triple.name + " — Kuşanıldı";
      tripleOfferDescEl.textContent =
        "Her atışta 3 mermi fırlatır ve 3 mermi harcar.";
      buyTripleBarrelBtn.textContent = "Kuşanıldı";
      buyTripleBarrelBtn.disabled = true;
    } else {
      tripleOfferTitleEl.textContent = triple.name + " — Sahipsiniz";
      tripleOfferDescEl.textContent =
        "Her atışta 3 mermi fırlatır ve 3 mermi harcar.";
      buyTripleBarrelBtn.textContent = "Kuşan";
      buyTripleBarrelBtn.disabled = false;
    }

    const mg = cfg.weapons.minigun;
    if (!state.minigunOwned) {
      minigunOfferTitleEl.textContent = mg.name;
      minigunOfferDescEl.textContent =
        "Sürekli hızlı ateş (mermi başına " + mg.damage +
        " hasar); şarjör yerine kemer mermisi kullanır.";
      buyMinigunBtn.textContent = "Satın Al (" + mg.cost + " Yakut)";
      buyMinigunBtn.disabled = rubies < mg.cost;
    } else if (state.weaponType === "minigun") {
      minigunOfferTitleEl.textContent = mg.name + " — Kuşanıldı";
      minigunOfferDescEl.textContent =
        "Sürekli hızlı ateş (mermi başına " + mg.damage +
        " hasar); şarjör yerine kemer mermisi kullanır.";
      buyMinigunBtn.textContent = "Kuşanıldı";
      buyMinigunBtn.disabled = true;
    } else {
      minigunOfferTitleEl.textContent = mg.name + " — Sahipsiniz";
      minigunOfferDescEl.textContent =
        "Sürekli hızlı ateş (mermi başına " + mg.damage +
        " hasar); şarjör yerine kemer mermisi kullanır.";
      buyMinigunBtn.textContent = "Kuşan";
      buyMinigunBtn.disabled = false;
    }

    boxMinigunAmmoEl.hidden = !state.minigunOwned;
    if (state.minigunOwned) {
      minigunAmmoCountEl.textContent = "Kemer: " + state.minigunAmmo + " mermi";
      minigunPackBtns.forEach(function (btn) {
        const pack = mg.ammoPacks[parseInt(btn.getAttribute("data-pack"), 10)];
        if (!pack) return;
        btn.textContent = "+" + pack.rounds + " Mermi (" + pack.cost + " Altın)";
        btn.disabled = state.gold < pack.cost;
      });
    }

    const lg = cfg.weapons.laser;
    const laserDesc =
      "Işın hattındaki tüm düşmanlara saniyede " +
      Math.round((lg.tickDamage / lg.tickSeconds)) + " hasar; enerji biterse kısa süre soğur.";
    if (!state.laserOwned) {
      laserOfferTitleEl.textContent = lg.name;
      laserOfferDescEl.textContent = laserDesc;
      buyLaserBtn.textContent = "Satın Al (" + lg.cost + " Yakut)";
      buyLaserBtn.disabled = rubies < lg.cost;
    } else if (state.weaponType === "laser") {
      laserOfferTitleEl.textContent = lg.name + " — Kuşanıldı";
      laserOfferDescEl.textContent = laserDesc;
      buyLaserBtn.textContent = "Kuşanıldı";
      buyLaserBtn.disabled = true;
    } else {
      laserOfferTitleEl.textContent = lg.name + " — Sahipsiniz";
      laserOfferDescEl.textContent = laserDesc;
      buyLaserBtn.textContent = "Kuşan";
      buyLaserBtn.disabled = false;
    }

    const gd = cfg.weapons.grenade;
    if (!state.grenadeOwned) {
      grenadeOfferTitleEl.textContent = gd.name;
      grenadeOfferDescEl.textContent =
        "5 tuşuyla imleç yönüne fırlat; " + gd.fuseSeconds.toString().replace(".", ",") +
        " sn sonra " + gd.radius + " px alanda " + gd.damage + " hasar verir.";
      buyGrenadeBtn.hidden = false;
      buyGrenadeBtn.textContent = "Satın Al (" + gd.cost + " Yakut)";
      buyGrenadeBtn.disabled = rubies < gd.cost;
      grenadePackRowEl.hidden = true;
    } else {
      grenadeOfferTitleEl.textContent = gd.name + " — Stok: " + state.grenadeStock;
      grenadeOfferDescEl.textContent =
        "5 tuşuyla fırlat; " + gd.radius + " px alanda " + gd.damage + " hasar.";
      buyGrenadeBtn.hidden = true;
      grenadePackRowEl.hidden = false;
      grenadePackBtns.forEach(function (btn) {
        const pack = gd.packs[parseInt(btn.getAttribute("data-pack"), 10)];
        if (!pack) return;
        btn.textContent = "+" + pack.count + " Bomba (" + pack.cost + " Altın)";
        btn.disabled = state.gold < pack.cost;
      });
    }

    const md = cfg.weapons.mine;
    if (!state.mineOwned) {
      mineOfferTitleEl.textContent = md.name;
      mineOfferDescEl.textContent =
        "6 tuşuyla ayağında kur; düşman yaklaştığında patlar.";
      buyMineBtn.hidden = false;
      buyMineBtn.textContent = "Satın Al (" + md.cost + " Yakut)";
      buyMineBtn.disabled = rubies < md.cost;
      minePackRowEl.hidden = true;
    } else {
      mineOfferTitleEl.textContent = md.name + " — Stok: " + state.mineStock;
      mineOfferDescEl.textContent =
        "6 tuşuyla koy; " + md.radius + " px alanda " + md.damage + " hasar.";
      buyMineBtn.hidden = true;
      minePackRowEl.hidden = false;
      minePackBtns.forEach(function (btn) {
        const pack = md.packs[parseInt(btn.getAttribute("data-pack"), 10)];
        if (!pack) return;
        btn.textContent = "+" + pack.count + " Mayın (" + pack.cost + " Altın)";
        btn.disabled = state.gold < pack.cost;
      });
    }

    const fd = cfg.weapons.freezeBomb;
    if (!state.freezeBombOwned) {
      freezeOfferTitleEl.textContent = fd.name;
      freezeOfferDescEl.textContent =
        "Ekrandaki tüm düşmanları " + fd.durationSeconds + " saniyelik donurur.";
      buyFreezeBtn.hidden = false;
      buyFreezeBtn.textContent = "Satın Al (" + fd.cost + " Yakut)";
      buyFreezeBtn.disabled = rubies < fd.cost;
      freezePackRowEl.hidden = true;
    } else {
      freezeOfferTitleEl.textContent = fd.name + " — Stok: " + state.freezeBombStock;
      freezeOfferDescEl.textContent =
        "SPACE ile kullan; " + fd.durationSeconds + " saniyelik alan donurma.";
      buyFreezeBtn.hidden = true;
      freezePackRowEl.hidden = false;
      freezePackBtns.forEach(function (btn) {
        const pack = fd.packs[parseInt(btn.getAttribute("data-pack"), 10)];
        if (!pack) return;
        btn.textContent = "+" + pack.count + " Bomba (" + pack.cost + " Altın)";
        btn.disabled = state.gold < pack.cost;
      });
    }

    updateLoadoutPanel();
  }

  function updateBulletSpeedModal() {
    const bulletCost = getSpeedUpgradeCost();
    const nextSpeed = state.projectileSpeed * cfg.projectile.speedMultiplier;

    if (state.bulletSpeedBoughtThisWave) {
      bulletOfferTitleEl.textContent = formatSpeed(state.projectileSpeed) + " Aktif";
      bulletOfferDescEl.textContent = "Bu dalga için mermi hızı yükseltmesi satın alındı.";
      buyBulletSpeedBtn.textContent = "Satın Alındı";
      buyBulletSpeedBtn.disabled = true;
      return;
    }

    bulletOfferTitleEl.textContent = formatSpeed(state.projectileSpeed) + " → " + formatSpeed(nextSpeed);
    bulletOfferDescEl.textContent = "Bu dalga için mermi hızını %15 artırır.";
    buyBulletSpeedBtn.textContent = "Satın Al (" + bulletCost + " Altın)";
    buyBulletSpeedBtn.disabled = state.gold < bulletCost;
  }

  function updateMoveSpeedModal() {
    const moveCost = getMoveSpeedUpgradeCost();
    const nextSpeed = Math.min(
      cfg.player.maxSpeed,
      state.playerSpeed * cfg.player.speedMultiplier
    );

    if (state.moveSpeedBoughtThisWave) {
      moveOfferTitleEl.textContent = formatSpeed(state.playerSpeed) + " Aktif";
      moveOfferDescEl.textContent = "Bu dalga için hareket hızı yükseltmesi satın alındı.";
      buyMoveSpeedBtn.textContent = "Satın Alındı";
      buyMoveSpeedBtn.disabled = true;
      return;
    }

    if (state.playerSpeed >= cfg.player.maxSpeed) {
      moveOfferTitleEl.textContent = formatSpeed(state.playerSpeed) + " — Maksimum";
      moveOfferDescEl.textContent = "Hareket hızı üst sınıra ulaştı.";
      buyMoveSpeedBtn.textContent = "Maksimum Hız";
      buyMoveSpeedBtn.disabled = true;
      return;
    }

    moveOfferTitleEl.textContent = formatSpeed(state.playerSpeed) + " → " + formatSpeed(nextSpeed);
    moveOfferDescEl.textContent = "Bu dalga için hareket hızını %3 artırır.";
    buyMoveSpeedBtn.textContent = "Satın Al (" + moveCost + " Altın)";
    buyMoveSpeedBtn.disabled = state.gold < moveCost;
  }

  function updateHealthModal() {
    const cost = getHealthUpgradeCost();
    healthOfferTitleEl.textContent = Math.ceil(state.player.maxHp) + " → " + (Math.ceil(state.player.maxHp) + 1);
    healthOfferDescEl.textContent =
      "Can barını kalıcı olarak 1 artırır (" + state.healthLevel + " satın alındı).";
    healthOfferCostEl.textContent = cost;
    buyHealthBtn.textContent = "Satın Al (" + cost + " Altın)";
    buyHealthBtn.disabled = state.gold < cost;
  }

  function updateArmorModal() {
    const cost = getArmorUpgradeCost();
    armorOfferTitleEl.textContent =
      Math.ceil(state.player.maxArmor) + " → " + (Math.ceil(state.player.maxArmor) + 1);
    armorOfferDescEl.textContent =
      "Zırh kapasitesini kalıcı olarak 1 artırır (" + state.armorLevel + " satın alındı).";
    armorOfferCostEl.textContent = cost;
    buyArmorBtn.textContent = "Satın Al (" + cost + " Altın)";
    buyArmorBtn.disabled = state.gold < cost;
  }

  function updateHealRateModal() {
    const level = state.healRateLevel;
    const maxLevel = getHealRateMaxLevel();
    const rate = getHealRate();

    if (level >= maxLevel) {
      healRateOfferTitleEl.textContent = formatRate(cfg.healCircle.healRateMax) + " /sn (Maks)";
      healRateOfferDescEl.textContent = "Can istasyonu hızı maksimum seviyede.";
      buyHealRateBtn.textContent = "Maksimum Seviye";
      buyHealRateBtn.disabled = true;
      return;
    }

    const nextRate = Math.min(
      cfg.healCircle.healRateMax,
      rate + cfg.healCircle.healRateStep
    );
    const cost = getHealUpgradeCost(level);
    healRateOfferTitleEl.textContent =
      formatRate(rate) + " → " + formatRate(nextRate) + " /sn";
    healRateOfferDescEl.textContent =
      "Can istasyonunda saniyede doldurmayı artırır (seviye " + level + "/" + maxLevel + ").";
    healRateOfferCostEl.textContent = cost;
    buyHealRateBtn.textContent = "Satın Al (" + cost + " Altın)";
    buyHealRateBtn.disabled = state.gold < cost;
  }

  function updateHealRadiusModal() {
    const level = state.healRadiusLevel;
    const maxLevel = getHealRadiusMaxLevel();
    const radius = getHealRadius();

    if (level >= maxLevel) {
      healRadiusOfferTitleEl.textContent = cfg.healCircle.radiusMax + " px (Maks)";
      healRadiusOfferDescEl.textContent = "Can dairesi yarıçapı maksimum seviyede.";
      buyHealRadiusBtn.textContent = "Maksimum Seviye";
      buyHealRadiusBtn.disabled = true;
      return;
    }

    const nextRadius = Math.min(
      cfg.healCircle.radiusMax,
      radius + cfg.healCircle.radiusStep
    );
    const cost = getHealUpgradeCost(level);
    healRadiusOfferTitleEl.textContent = radius + " → " + nextRadius + " px";
    healRadiusOfferDescEl.textContent =
      "Can dairesini büyütür (seviye " + level + "/" + maxLevel + ").";
    healRadiusOfferCostEl.textContent = cost;
    buyHealRadiusBtn.textContent = "Satın Al (" + cost + " Altın)";
    buyHealRadiusBtn.disabled = state.gold < cost;
  }

  function beginWaveGrace() {
    state.graceActive = true;
    state.graceRemaining = cfg.arena.waveGraceSeconds;
    graceBannerEl.hidden = false;
    graceCountdownEl.textContent = Math.ceil(state.graceRemaining);
    maybeSpawnRubyVein(true);
    maybeSpawnGoldVein(true);
  }

  function advanceWave() {
    state.graceActive = false;
    state.graceRemaining = 0;
    graceBannerEl.hidden = true;
    state.rubyVein = null;
    state.goldVein = null;
    state.wave += 1;
    state.bossSpawned = false;
    state.waveQueue = buildWaveQueue(state.wave);
    state.waveTotalEnemies = state.waveQueue.length;
    state.waveSpawned = 0;
    state.healCircle = buildHealCircle(state.wave, getHealRadius());
    state.healAccum = 0;
    if ((state.wave - 1) % cfg.boss.everyWaves === 0) {
      state.checkpointToastShown = false;
    }
    updateHud();
    openWaveModal();
  }

  function openWaveModal() {
    state.waveBreak = true;
    state.magBoughtThisWave = false;
    state.bulletSpeedBoughtThisWave = false;
    state.moveSpeedBoughtThisWave = false;
    state.projectiles = [];
    state.shellCasings = [];
    state.enemies = [];
    state.enemyProjectiles = [];
    state.laserBeam = null;
    state.grenades = [];
    state.explosions = [];
    state.freezeActive = false;
    state.freezeRemaining = 0;
    state.spawnTimer = 0;
    state.mineCircle = null;
    state.mineTarget = null;
    clearInputs();
    startBtn.disabled = true;
    updateWaveModal();
    setLoadoutPanelOpen(false);
    waveModalEl.hidden = false;
    updateHud();
  }

  function openMarket() {
    if (state.gameOver || state.waveBreak) return;
    state.marketOnly = true;
    state.marketResume = state.running;
    state.running = false;
    state.waveBreak = true;
    clearInputs();
    state.laserBeam = null;
    startBtn.disabled = true;
    updateWaveModal();
    setLoadoutPanelOpen(false);
    waveModalEl.hidden = false;
    updateHud();
  }

  function closeWaveModal() {
    if (state.marketOnly) {
      state.marketOnly = false;
      state.waveBreak = false;
      waveModalEl.hidden = true;
      startBtn.disabled = false;
      if (state.marketResume) {
        state.running = true;
        startBtn.textContent = "Duraklat";
      } else {
        startBtn.textContent =
          state.waveSpawned === 0 && state.enemies.length === 0
            ? "Başlat"
            : "Devam Et";
      }
      state.marketResume = false;
      const activeEl = document.activeElement;
      if (activeEl && typeof activeEl.blur === "function") {
        activeEl.blur();
      }
      updateHud();
      return;
    }
    state.waveBreak = false;
    startBtn.disabled = false;
    waveModalEl.hidden = true;
    const active = document.activeElement;
    if (active && typeof active.blur === "function") {
      active.blur();
    }
    updateHud();
  }

  function takeCheckpoint() {
    state.checkpoint = {
      wave: state.wave,
      gold: state.gold,
      score: state.score,
      rubies: rubies,
      speedLevel: state.speedLevel,
      projectileSpeed: state.projectileSpeed,
      moveSpeedLevel: state.moveSpeedLevel,
      playerSpeed: state.playerSpeed,
      maxAmmo: state.maxAmmo,
      ammo: state.ammo,
      magTierIndex: state.magTierIndex,
      healthLevel: state.healthLevel,
      armorLevel: state.armorLevel,
      healRateLevel: state.healRateLevel,
      healRadiusLevel: state.healRadiusLevel,
      maxHp: state.player.maxHp,
      hp: state.player.hp,
      maxArmor: state.player.maxArmor,
      armor: state.player.armor,
      minigunAmmo: state.minigunAmmo,
      grenadeStock: state.grenadeStock,
      mineStock: state.mineStock,
      freezeBombStock: state.freezeBombStock
    };
  }

  function showCheckpointToast() {
    checkpointToastEl.hidden = false;
    if (checkpointToastTimer) clearTimeout(checkpointToastTimer);
    checkpointToastTimer = setTimeout(function () {
      checkpointToastEl.hidden = true;
    }, 5000);
  }

  function renderRubies() {
    hudRubiesEl.textContent = formatRubyAmount(rubies);
  }

  const INV_SLOT_KINDS = ["", "wood", "stone", "food", "copper", "iron", "gold", "diamond"];
  const BAG_MAX_STACK = 100;
  let activeDrag = null;

  function toggleBag(force) {
    const show = force == null ? bagModalEl.hidden : force;
    bagModalEl.hidden = !show;
    document.body.classList.toggle("bag-open", show);
    if (show) renderBag();
  }

  function transferInventoryToBag(kind, amount, targets = state.bagSlots) {
    let remaining = Math.min(amount, state.inventory[kind] || 0);
    for (const slot of targets) {
      if (remaining <= 0) break;
      if (slot.kind !== kind && slot.kind) continue;
      const moved = Math.min(remaining, BAG_MAX_STACK - (slot.count || 0));
      if (moved <= 0) continue;
      slot.kind = kind;
      slot.count += moved;
      state.inventory[kind] -= moved;
      remaining -= moved;
    }
    return amount - remaining;
  }

  function transferBagToInventory(index, amount) {
    const slot = state.bagSlots[index];
    if (!slot || !slot.kind) return 0;
    const moved = Math.min(amount, slot.count);
    state.inventory[slot.kind] = (state.inventory[slot.kind] || 0) + moved;
    slot.count -= moved;
    if (slot.count <= 0) {
      slot.kind = "";
      slot.count = 0;
    }
    return moved;
  }

  function dragAmount(count, event) {
    return event.shiftKey || activeDrag?.half ? Math.floor(count / 2) : count;
  }

  function moveBagSlot(fromIndex, toIndex, amount) {
    if (fromIndex === toIndex) return;
    const from = state.bagSlots[fromIndex];
    const to = state.bagSlots[toIndex];
    if (!from || !from.kind || !to) return;
    if (to.kind && to.kind !== from.kind) return;
    const moved = Math.min(amount, from.count, BAG_MAX_STACK - to.count);
    if (!moved) return;
    to.kind = from.kind;
    to.count += moved;
    from.count -= moved;
    if (from.count <= 0) state.bagSlots[fromIndex] = { kind: "", count: 0 };
  }

  function renderBag() {
    if (!bagGridEl) return;
    bagGridEl.innerHTML = "";
    state.bagSlots.forEach(function (slot, index) {
      const el = document.createElement("div");
      el.className = "bag-slot";
      el.dataset.index = index;
      el.draggable = Boolean(slot.kind);
      el.addEventListener("dragstart", function (e) {
        if (!slot.kind) { e.preventDefault(); return; }
        activeDrag = { type: "bag", index: index, half: e.shiftKey };
        e.dataTransfer.setData("text/bag-index", String(index));
        e.dataTransfer.effectAllowed = "move";
      });
      el.addEventListener("dragend", function () { activeDrag = null; });
      el.addEventListener("click", function (e) {
        if (!e.shiftKey || !slot.kind) return;
        transferBagToInventory(index, Math.floor(slot.count / 2));
        renderInventory();
        renderBag();
      });
      el.addEventListener("dragover", function (e) {
        e.preventDefault();
        el.classList.add("is-over");
      });
      el.addEventListener("dragleave", function () { el.classList.remove("is-over"); });
      el.addEventListener("drop", function (e) {
        e.preventDefault();
        el.classList.remove("is-over");
        const rawBagIndex = e.dataTransfer.getData("text/bag-index");
        if (rawBagIndex !== "" || (activeDrag && activeDrag.type === "bag")) {
          const fromIndex = Number(rawBagIndex === "" ? activeDrag.index : rawBagIndex);
          if (state.bagSlots[fromIndex]) moveBagSlot(fromIndex, index, dragAmount(state.bagSlots[fromIndex].count, e));
          activeDrag = null;
          renderBag();
          return;
        }
        const kind = e.dataTransfer.getData("text/resource-kind") ||
          (activeDrag && activeDrag.type === "inventory" ? activeDrag.kind : "");
        if (!kind) return;
        transferInventoryToBag(kind, dragAmount(state.inventory[kind] || 0, e), [slot]);
        renderInventory();
        renderBag();
      });
      if (slot.kind) {
        el.classList.add("inv-slot-" + slot.kind);
        const icon = document.createElement("span");
        icon.className = "inv-icon";
        const count = document.createElement("span");
        count.className = "inv-count";
        count.textContent = slot.count;
        el.appendChild(icon);
        el.appendChild(count);
      }
      bagGridEl.appendChild(el);
    });
  }

  resourceSlots.forEach(function (slot) {
    slot.addEventListener("dragstart", function (e) {
      const kind = slot.dataset.kind;
      if (!kind || !(state.inventory[kind] || 0)) {
        e.preventDefault();
        return;
      }
      e.dataTransfer.setData("text/resource-kind", kind);
      e.dataTransfer.effectAllowed = "move";
      activeDrag = { type: "inventory", kind: kind, half: e.shiftKey };
    });
    slot.addEventListener("dragend", function () { activeDrag = null; });
    slot.addEventListener("dragover", function (e) {
      if (e.dataTransfer.types.includes("text/bag-index") ||
          (activeDrag && activeDrag.type === "bag")) e.preventDefault();
    });
    slot.addEventListener("drop", function (e) {
      const rawIndex = e.dataTransfer.getData("text/bag-index");
      if (rawIndex === "" && (!activeDrag || activeDrag.type !== "bag")) return;
      e.preventDefault();
      const index = Number(rawIndex === "" ? activeDrag.index : rawIndex);
      const bagSlot = state.bagSlots[index];
      if (!bagSlot || bagSlot.kind !== slot.dataset.kind) return;
      transferBagToInventory(index, dragAmount(bagSlot.count, e));
      activeDrag = null;
      renderInventory();
      renderBag();
    });
    slot.addEventListener("click", function (e) {
      if (!e.shiftKey) return;
      const kind = slot.dataset.kind;
      const moved = transferInventoryToBag(kind, Math.floor((state.inventory[kind] || 0) / 2));
      if (moved > 0) {
        renderInventory();
        renderBag();
      }
    });
  });

  function renderInventory() {
    for (let i = 0; i < invCountEls.length; i += 1) {
      const key = INV_SLOT_KINDS[i];
      const label = key ? String(state.inventory[key] || 0) : "";
      if (invCountEls[i].textContent !== label) invCountEls[i].textContent = label;
    }
    if (toolSlotEl) {
      const stoneTool = state.pickaxe === "stone";
      toolSlotEl.classList.toggle("inv-slot-tool-stone", stoneTool);
      toolSlotEl.setAttribute("title", stoneTool ? "Taş Kazma" : "Kazma");
    }
  }
  function harvestSwingOffset() {
    if (state.harvestSwing <= 0) return 0;
    const p = 1 - state.harvestSwing / HARVEST_SWING_SECONDS;
    return Math.sin(p * Math.PI) * 0.6;
  }

  function startHarvestSwing() {
    if (state.harvestSwingGap > 0) return;
    state.harvestSwing = HARVEST_SWING_SECONDS;
    state.harvestSwingId += 1;
    state.harvestSwingGap = HARVEST_HOLD_INTERVAL_SECONDS;
  }

  function closestPointOnSegment(px, py, ax, ay, bx, by) {
    const dx = bx - ax;
    const dy = by - ay;
    const len2 = dx * dx + dy * dy || 1;
    let t = ((px - ax) * dx + (py - ay) * dy) / len2;
    t = Math.max(0, Math.min(1, t));
    return { x: ax + t * dx, y: ay + t * dy };
  }

  function harvestSwingContacts() {
    if (!state.resourceMode) return;
    const hand = pickaxePose();
    const bladeAngle = hand.angle;
    const dx = Math.cos(bladeAngle);
    const dy = Math.sin(bladeAngle);
    const bladeHalf = 10;
    const tipDist = hand.tipDist;
    const ax = state.player.x + hand.x - dx * PICKAXE_SPRITE.backOffset;
    const ay = state.player.y + hand.y - dy * PICKAXE_SPRITE.backOffset;
    const bx = state.player.x + hand.x + dx * tipDist;
    const by = state.player.y + hand.y + dy * tipDist;
    for (let i = state.resourceNodes.length - 1; i >= 0; i -= 1) {
      const nd = state.resourceNodes[i];
      const cp = closestPointOnSegment(nd.x, nd.y, ax, ay, bx, by);
      const d = Math.hypot(nd.x - cp.x, nd.y - cp.y);
      if (d > bladeHalf) {
        const rx = nd.w / 2;
        const ry = nd.h / 2;
        const ux = (cp.x - nd.x) / d;
        const uy = (cp.y - nd.y) / d;
        const support = 1 / Math.sqrt((ux / rx) * (ux / rx) + (uy / ry) * (uy / ry));
        if (d - support > bladeHalf) continue;
      }
      if (nd.lastHitSwing === state.harvestSwingId) continue;
      nd.lastHitSwing = state.harvestSwingId;
      nd.shake = HARVEST_SHAKE_SECONDS;
      playSfx(RESOURCE_SFX[nd.kind] || "resourceStone");
      nd.hits = Math.max(0, (nd.hits || 0) - 1);
      state.inventory[nd.kind] = (state.inventory[nd.kind] || 0) + 1;
      if (nd.hits <= 0) {
        state.resourceRespawns.push({
          kind: nd.kind,
          timer: cfg.resources.respawnSeconds
        });
        state.resourceNodes.splice(i, 1);
      }
      renderInventory();
      showGameToast("+1 " + nd.name);
    }
  }

  function showGameToast(text) {
    rubyToastEl.textContent = text;
    rubyToastEl.hidden = false;
    if (rubyToastTimer) clearTimeout(rubyToastTimer);
    rubyToastTimer = setTimeout(function () {
      rubyToastEl.hidden = true;
    }, 2500);
  }

  function showRubyToast(count) {
    showGameToast(count > 1 ? "+" + count + " Yakut!" : "+1 Yakut!");
  }

  function checkRubyMilestones() {
    if (state.score > bestScore) {
      bestScore = state.score;
      saveStoredInt(BEST_SCORE_STORAGE_KEY, bestScore);
    }
    const entitled = Math.floor(bestScore / cfg.ruby.perScore);
    if (entitled <= rubiesEarned) return;
    const gained = entitled - rubiesEarned;
    rubiesEarned = entitled;
    saveStoredInt(RUBY_EARNED_STORAGE_KEY, rubiesEarned);
    rubies += gained;
    saveRubies(rubies);
    renderRubies();
    showRubyToast(gained);
  }

  function showGameOverModal() {
    const section = getCurrentSection();
    clearInputs();
    gameoverScoreEl.textContent = state.score;
    gameoverGoldEl.textContent = state.gold;
    gameoverSectionEl.textContent = section;
    gameoverWaveEl.textContent = ((state.wave - 1) % cfg.boss.everyWaves) + 1;
    retrySectionBtn.textContent = "Bölüm " + section + "'den Başla";
    gameoverModalEl.hidden = false;

    gameoverLockUntil = performance.now() + 3000;
    retrySectionBtn.disabled = true;
    restartAllBtn.disabled = true;
    retrySectionBtn.classList.add("btn-locked");
    restartAllBtn.classList.add("btn-locked");
    if (gameoverLockTimer) clearTimeout(gameoverLockTimer);
    gameoverLockTimer = setTimeout(function () {
      retrySectionBtn.disabled = false;
      restartAllBtn.disabled = false;
      retrySectionBtn.classList.remove("btn-locked");
      restartAllBtn.classList.remove("btn-locked");
    }, 3000);
  }

  function hideGameOverModal() {
    gameoverModalEl.hidden = true;
  }

  function restartSection() {
    const cp = state.checkpoint;
    if (!cp) {
      restartAll();
      return;
    }

    state.wave = cp.wave;
    state.gold = cp.gold;
    state.score = cp.score;
    state.speedLevel = cp.speedLevel;
    state.projectileSpeed = cp.projectileSpeed;
    state.moveSpeedLevel = cp.moveSpeedLevel;
    state.playerSpeed = cp.playerSpeed;
    state.maxAmmo = cp.maxAmmo;
    state.ammo = cp.ammo;
    state.magTierIndex = cp.magTierIndex;
    state.healthLevel = cp.healthLevel;
    state.armorLevel = cp.armorLevel;
    state.healRateLevel = cp.healRateLevel;
    state.healRadiusLevel = cp.healRadiusLevel;
    state.player.maxHp = cp.maxHp;
    state.player.hp = cp.hp;
    state.player.maxArmor = cp.maxArmor;
    state.player.armor = cp.armor;
    state.minigunAmmo = typeof cp.minigunAmmo === "number" ? cp.minigunAmmo : 0;
    state.grenadeStock = typeof cp.grenadeStock === "number" ? cp.grenadeStock : 0;
    state.mineStock = typeof cp.mineStock === "number" ? cp.mineStock : 0;
    state.freezeBombStock = typeof cp.freezeBombStock === "number" ? cp.freezeBombStock : 0;
    if (typeof cp.rubies === "number") {
      rubies = Math.round(cp.rubies * 10) / 10;
      saveRubies(rubies);
      renderRubies();
    }
    state.freezeActive = false;
    state.freezeRemaining = 0;

    state.waveQueue = buildWaveQueue(cp.wave);
    state.waveTotalEnemies = state.waveQueue.length;
    state.waveSpawned = 0;
    state.bossSpawned = false;
    state.graceActive = false;
    state.graceRemaining = 0;
    state.waveBreak = false;
    state.gameOver = false;
    state.running = true;
    state.enemies = [];
    state.projectiles = [];
    state.shellCasings = [];
    state.enemyProjectiles = [];
    state.pickups = [];
    state.laserBeam = null;
    state.mines = [];
    state.explosions = [];
    state.pickups = [];
    state.laserBeam = null;
    state.grenades = [];
    state.explosions = [];
    state.freezeActive = false;
    state.freezeRemaining = 0;
    state.spawnTimer = 0;
    state.reloading = false;
    state.reloadUntil = 0;
    state.lastShotAt = 0;
    state.magBoughtThisWave = false;
    state.bulletSpeedBoughtThisWave = false;
    state.moveSpeedBoughtThisWave = false;
    state.player.x = cfg.arena.width / 2;
    state.player.y = cfg.arena.height / 2;
    state.player.contactCooldown = 0;
    state.healCircle = buildHealCircle(cp.wave, getHealRadius());
    state.healAccum = 0;
    state.rubyVein = null;
    state.goldVein = null;
    state.mineCircle = null;
    state.mineTarget = null;
    state.checkpointToastShown = false;
    clearInputs();

    hideGameOverModal();
    graceBannerEl.hidden = true;
    startBtn.disabled = false;
    startBtn.textContent = "Duraklat";
    updateHud();
  }

  function restartAll() {
    state = createInitialState();
    takeCheckpoint();
    state.running = true;
    clearInputs();

    hideGameOverModal();
    graceBannerEl.hidden = true;
    startBtn.disabled = false;
    startBtn.textContent = "Duraklat";
    updateHud();
  }

  function startResourceMode() {
    closeWaveModal();
    state = createInitialState();
    state.resourceMode = true;
    state.running = true;
    state.waveQueue = [];
    state.waveTotalEnemies = 0;
    state.waveSpawned = 0;
    state.spawnTimer = 0;
    state.checkpointToastShown = true;
    state.resourceNodes = buildResourceNodes();
    clearInputs();

    hideGameOverModal();
    graceBannerEl.hidden = true;
    startBtn.disabled = false;
    startBtn.textContent = "Duraklat";
    updateHud();
  }

  function startBattleMode() {
    closeWaveModal();
    state = createInitialState();
    takeCheckpoint();
    state.running = true;
    clearInputs();

    hideGameOverModal();
    graceBannerEl.hidden = true;
    startBtn.disabled = false;
    startBtn.textContent = "Duraklat";
    updateHud();
  }

  function startReload(now) {
    if (state.weaponType === "minigun" || state.weaponType === "laser") return;
    if (!state.running || state.gameOver || state.reloading || state.ammo >= state.maxAmmo) return;
    state.reloading = true;
    state.reloadUntil = now + cfg.projectile.reloadMs;
    renderAmmoRack();
  }

  function shoot(now) {
    if (state.weaponType === "laser") return;
    if (state.weaponType === "minigun") {
      if (state.minigunAmmo <= 0) return;
      if (now - state.lastShotAt < cfg.weapons.minigun.cooldownMs) return;
      const tip = weaponTip(WEAPON_SPRITES.minigun);
      state.projectiles.push({
        x: tip.x,
        y: tip.y,
        vx: tip.dirX * state.projectileSpeed,
        vy: tip.dirY * state.projectileSpeed,
        damage: cfg.weapons.minigun.damage
      });
      state.minigunAmmo -= 1;
      state.lastShotAt = now;
      triggerMuzzleFlash(tip, now, "minigun");
      applyRecoil(tip, "minigun");
      spawnMinigunCasing(tip);
      renderAmmoRack();
      return;
    }

    if (state.reloading || state.ammo <= 0) return;
    if (now - state.lastShotAt < cfg.projectile.cooldownMs) return;
    const tip = weaponTip(WEAPON_SPRITES[state.weaponType]);
    const dirX = tip.dirX;
    const dirY = tip.dirY;
    const speed = state.projectileSpeed;

    const perpX = -dirY;
    const perpY = dirX;

    const spawnX = tip.x;
    const spawnY = tip.y;

    if (state.barrelType === "triple" && state.ammo >= 3) {
      const offset = cfg.weapons.tripleBarrel.barrelOffset;
      state.projectiles.push({
        x: spawnX,
        y: spawnY,
        vx: dirX * speed,
        vy: dirY * speed
      });
      state.projectiles.push({
        x: spawnX + perpX * offset,
        y: spawnY + perpY * offset,
        vx: dirX * speed,
        vy: dirY * speed
      });
      state.projectiles.push({
        x: spawnX - perpX * offset,
        y: spawnY - perpY * offset,
        vx: dirX * speed,
        vy: dirY * speed
      });
      state.ammo -= 3;
    } else if (state.barrelType === "twin" && state.ammo >= 2) {
      const offset = cfg.weapons.twinBarrel.barrelOffset;
      state.projectiles.push({
        x: spawnX + perpX * offset,
        y: spawnY + perpY * offset,
        vx: dirX * speed,
        vy: dirY * speed
      });
      state.projectiles.push({
        x: spawnX - perpX * offset,
        y: spawnY - perpY * offset,
        vx: dirX * speed,
        vy: dirY * speed
      });
      state.ammo -= 2;
    } else {
      state.projectiles.push({
        x: spawnX,
        y: spawnY,
        vx: dirX * speed,
        vy: dirY * speed
      });
      state.ammo -= 1;
    }
    state.lastShotAt = now;
    if (state.weaponType === "pistol" || state.weaponType === "rifle") {
      triggerMuzzleFlash(tip, now, state.weaponType);
    }
    if (state.weaponType === "rifle") applyRecoil(tip, "rifle");
    playSfx(state.weaponType === "rifle" ? "rifle" : "pistol");
    renderAmmoRack();
  }

  function getBeamGeometry() {
    const { x: px, y: py, dirX, dirY } = weaponTip(WEAPON_SPRITES.laser);
    let tMax = Infinity;
    if (dirX > 0) tMax = Math.min(tMax, (cfg.arena.width - px) / dirX);
    else if (dirX < 0) tMax = Math.min(tMax, -px / dirX);
    if (dirY > 0) tMax = Math.min(tMax, (cfg.arena.height - py) / dirY);
    else if (dirY < 0) tMax = Math.min(tMax, -py / dirY);
    tMax = Math.max(0, tMax);
    return {
      x1: px,
      y1: py,
      x2: px + dirX * tMax,
      y2: py + dirY * tMax,
      dirX: dirX,
      dirY: dirY,
      length: tMax
    };
  }

  function applyBeamDamage(beam) {
    const lg = cfg.weapons.laser;
    let hitAny = false;
    for (let i = state.enemies.length - 1; i >= 0; i--) {
      const e = state.enemies[i];
      const relX = e.x - beam.x1;
      const relY = e.y - beam.y1;
      const along = relX * beam.dirX + relY * beam.dirY;
      if (along < -e.radius || along > beam.length + e.radius) continue;
      const perp = Math.abs(relX * beam.dirY - relY * beam.dirX);
      if (perp > e.radius + lg.beamWidth) continue;
      e.hp -= lg.tickDamage;
      hitAny = true;
      if (e.hp <= 0) {
        state.enemies.splice(i, 1);
        handleEnemyKilled(e);
      }
    }

    // Yakut damarı: lazer hasarı
    const vein = state.rubyVein;
    if (vein) {
      const relX = vein.x - beam.x1;
      const relY = vein.y - beam.y1;
      const along = relX * beam.dirX + relY * beam.dirY;
      if (along >= -vein.radius && along <= beam.length + vein.radius) {
        const perp = Math.abs(relX * beam.dirY - relY * beam.dirX);
        if (perp <= vein.radius + lg.beamWidth) {
          damageRubyVein(lg.tickDamage);
          hitAny = true;
        }
      }
    }

    // Altın madeni: lazer hasarı
    const goldVein = state.goldVein;
    if (goldVein) {
      const relX = goldVein.x - beam.x1;
      const relY = goldVein.y - beam.y1;
      const along = relX * beam.dirX + relY * beam.dirY;
      if (along >= -goldVein.radius && along <= beam.length + goldVein.radius) {
        const perp = Math.abs(relX * beam.dirY - relY * beam.dirX);
        if (perp <= goldVein.radius + lg.beamWidth) {
          damageGoldVein(lg.tickDamage);
          hitAny = true;
        }
      }
    }

    // Maden hedefi: lazer çalışır ama boost uygulanmaz
    const tgt = state.mineTarget;
    if (tgt && tgt.hp > 0) {
      const relX = tgt.x - beam.x1;
      const relY = tgt.y - beam.y1;
      const along = relX * beam.dirX + relY * beam.dirY;
      if (along >= -tgt.radius && along <= beam.length + tgt.radius) {
        const perp = Math.abs(relX * beam.dirY - relY * beam.dirX);
        if (perp <= tgt.radius + lg.beamWidth) {
          damageMineTarget(lg.tickDamage);
          hitAny = true;
        }
      }
    }

    if (hitAny) updateHud();
  }

  function updateLaser(dt) {
    const lg = cfg.weapons.laser;
    state.laserBeam = null;

    if (state.laserOverheat > 0) {
      state.laserOverheat = Math.max(0, state.laserOverheat - dt);
      state.laserEnergy = Math.min(lg.energyMax, state.laserEnergy + lg.regenPerSecond * dt);
      stopLaserSfx();
      if (state.weaponType === "laser") updateEnergyHud();
      return;
    }

    if (state.weaponType !== "laser" || state.resourceMode) {
      state.laserEnergy = Math.min(lg.energyMax, state.laserEnergy + lg.regenPerSecond * dt);
      state.laserTickTimer = 0;
      stopLaserSfx();
      return;
    }

    const wantsFire = pointer.down || keys["Space"];
    if (wantsFire && state.laserEnergy > 0) {
      state.laserEnergy = Math.max(0, state.laserEnergy - lg.drainPerSecond * dt);
      const beam = getBeamGeometry();
      state.laserBeam = beam;
      startLaserSfx();
      state.laserTickTimer -= dt;
      if (state.laserTickTimer <= 0) {
        state.laserTickTimer = lg.tickSeconds;
        applyBeamDamage(beam);
      }
      if (state.laserEnergy <= 0) {
        state.laserEnergy = 0;
        state.laserOverheat = lg.overheatSeconds;
        state.laserBeam = null;
      }
      updateEnergyHud();
      return;
    }

    state.laserEnergy = Math.min(lg.energyMax, state.laserEnergy + lg.regenPerSecond * dt);
    state.laserTickTimer = 0;
    stopLaserSfx();
    updateEnergyHud();
  }

  function update(dt, now) {
    if (!state.running || state.gameOver) return;

    if (state.waveBreak) {
      updateWaveModal();
      return;
    }

    if (
      !state.resourceMode &&
      !state.checkpointToastShown &&
      (state.wave - 1) % cfg.boss.everyWaves === 0
    ) {
      state.checkpointToastShown = true;
      takeCheckpoint();
      showCheckpointToast();
    }

    if (state.reloading && now >= state.reloadUntil) {
      state.reloading = false;
      state.ammo = state.maxAmmo;
    renderAmmoRack();
    marketBtn.disabled = state.waveBreak || state.gameOver;
  }

    state.player.contactCooldown = Math.max(0, state.player.contactCooldown - dt);
    if (state.harvestSwing > 0) {
      state.harvestSwing = Math.max(0, state.harvestSwing - dt);
    }
    if (state.harvestSwingGap > 0) {
      state.harvestSwingGap = Math.max(0, state.harvestSwingGap - dt);
    }
    if (state.resourceMode && pointer.down &&
        state.harvestSwing <= 0 && state.harvestSwingGap <= 0) {
      startHarvestSwing();
    }

    // Oyuncu hareketi
    let mx = 0;
    let my = 0;
    if (keys["KeyW"] || keys["ArrowUp"]) my -= 1;
    if (keys["KeyS"] || keys["ArrowDown"]) my += 1;
    if (keys["KeyA"] || keys["ArrowLeft"]) mx -= 1;
    if (keys["KeyD"] || keys["ArrowRight"]) mx += 1;

    if (mx !== 0 || my !== 0) {
      const len = Math.hypot(mx, my);
      state.player.facingAngle = Math.atan2(my, mx);
      state.player.x += (mx / len) * state.playerSpeed * dt;
      state.player.y += (my / len) * state.playerSpeed * dt;
    } else {
      state.player.facingAngle = Math.atan2(
        pointer.y - state.player.y,
        pointer.x - state.player.x
      );
    }
    updateWalkSfx(mx !== 0 || my !== 0);

    const r = cfg.player.radius;
    state.player.x = Math.max(r, Math.min(cfg.arena.width - r, state.player.x));
    state.player.y = Math.max(r, Math.min(cfg.arena.height - r, state.player.y));

    // Kaynak toplama (Kaynak modu): sallanan kazma hangi kaynaga temas ederse toplanir
    if (state.resourceMode && state.harvestSwing > 0) {
      harvestSwingContacts();
    }

    // Tukenen kaynaklarin yeniden olusumu (Kaynak modu)
    if (state.resourceMode) {
      for (const nd of state.resourceNodes) {
        if (nd.shake > 0) nd.shake = Math.max(0, nd.shake - dt);
      }
      for (let i = state.resourceRespawns.length - 1; i >= 0; i -= 1) {
        const rs = state.resourceRespawns[i];
        rs.timer -= dt;
        if (rs.timer > 0) continue;
        state.resourceRespawns.splice(i, 1);
        const kind = resourceKindByKey(rs.kind);
        if (kind) {
          state.resourceNodes.push(makeResourceNode(kind, state.resourceNodes));
        }
      }
    }

    if (pointer.down && !state.resourceMode) {
      if (state.weaponType === "minigun" && state.minigunAmmo > 0) {
        startMinigunSfx();
        if (minigunSpinUntil === 0) {
          minigunSpinUntil = now + cfg.weapons.minigun.spinUpMs;
        }
        if (now >= minigunSpinUntil && minigunLoopReady) {
          shoot(now);
        }
      } else {
        stopMinigunSfx();
        minigunSpinUntil = 0;
        shoot(now);
      }
    } else {
      stopMinigunSfx();
      minigunSpinUntil = 0;
    }

    updateLaser(dt);
    updateShellCasings(dt);
    updateRecoil(dt);
    resolveResourceCollisions();

    // Mermiler
    for (let i = state.projectiles.length - 1; i >= 0; i--) {
      const p = state.projectiles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (
        p.x < -20 ||
        p.x > cfg.arena.width + 20 ||
        p.y < -20 ||
        p.y > cfg.arena.height + 20
      ) {
        state.projectiles.splice(i, 1);
        continue;
      }
      // Maden dairesi: içerideki mermiler alandan dışarı çıkamaz
      if (state.mineCircle) {
        const mc = state.mineCircle;
        const wasInside =
          Math.hypot(p.x - p.vx * dt - mc.x, p.y - p.vy * dt - mc.y) <= mc.r;
        const isInside = Math.hypot(p.x - mc.x, p.y - mc.y) <= mc.r;
        if (wasInside && !isInside) {
          state.projectiles.splice(i, 1);
        }
      }
    }

    // Düşman üretimi
    if (!state.resourceMode && state.waveSpawned < state.waveTotalEnemies) {
      state.spawnTimer += dt * 1000;
      const interval = Math.max(380, cfg.enemy.spawnIntervalMs - (state.wave - 1) * 75);
      if (state.spawnTimer >= interval) {
        state.spawnTimer = 0;
        const typeKey = state.waveQueue[state.waveSpawned] || "enemy-1";
        state.waveSpawned += 1;
        spawnEnemy(typeKey);
      }
    }

    // Düşman hareketi ve çarpışmalar
    const enemySpeedCap = enemySpeedCapAt(state.wave);
    const baseEnemySpeed = state.enemySpeedOverride !== null
      ? state.enemySpeedOverride
      : cfg.enemy.baseSpeed + (state.wave - 1) * cfg.enemy.speedPerWave;
    const bossNumber = getCurrentSection();
    const bossShot = cfg.boss.projectile;

    if (state.freezeActive && state.freezeRemaining > 0) {
      state.freezeRemaining -= dt;
      if (state.freezeRemaining <= 0) {
        state.freezeActive = false;
        state.freezeRemaining = 0;
        updateHud();
      }
    }

    for (let i = state.enemies.length - 1; i >= 0; i--) {
      const e = state.enemies[i];
      const frozen = state.freezeActive && state.freezeRemaining > 0;
      const dx = state.player.x - e.x;
      const dy = state.player.y - e.y;
      const dist = Math.hypot(dx, dy) || 1;
      if (!frozen) {
        let enemySpeed;
        if (e.playerSpeedRatio) {
          enemySpeed = state.enemySpeedOverride !== null
            ? state.enemySpeedOverride * e.playerSpeedRatio
            : Math.min(
                enemySpeedCap * (e.playerSpeedRatio / cfg.enemy.speedCapRatio),
                cfg.player.maxSpeed * cfg.enemy.speedCapRatio
              );
        } else {
          enemySpeed = baseEnemySpeed * (e.speedFactor || 1);
          if (state.enemySpeedOverride === null) {
            enemySpeed = Math.min(enemySpeed, enemySpeedCap);
          }
        }
        if (!e.stopDistance || dist > e.stopDistance) {
          e.x += (dx / dist) * enemySpeed * dt;
          e.y += (dy / dist) * enemySpeed * dt;
        }

        if (e.projectileCfg) {
          e.fireCooldown -= dt;
          if (e.fireCooldown <= 0 && dist < 420) {
            e.fireCooldown = e.projectileCfg.intervalSeconds;
            pushEnemyProjectile(e.x, e.y, dx / dist, dy / dist, e.projectileCfg);
          }
        }

        if (e.isBoss && bossNumber >= bossShot.enabledFromBoss) {
          e.fireCooldown -= dt;
          if (e.fireCooldown <= 0) {
            e.fireCooldown = bossShot.intervalSeconds;
            if (bossNumber >= bossShot.ringFromBoss) {
              const count =
                bossShot.ringCountBase +
                (bossNumber - bossShot.ringFromBoss) * bossShot.ringCountPerBoss;
              for (let k = 0; k < count; k++) {
                const angle = (Math.PI * 2 * k) / count;
                pushEnemyProjectile(e.x, e.y, Math.cos(angle), Math.sin(angle), bossShot);
              }
            } else {
              const baseAngle = Math.atan2(dy, dx);
              for (const spread of [-0.22, 0, 0.22]) {
                pushEnemyProjectile(
                  e.x,
                  e.y,
                  Math.cos(baseAngle + spread),
                  Math.sin(baseAngle + spread),
                  bossShot
                );
              }
            }
          }
        }

        // Oyuncuya temas
        if (dist < cfg.player.radius + e.radius) {
          if (!e.isBoss || state.player.contactCooldown <= 0) {
            applyDamage(e.contactDamage || 5);
            if (e.isBoss) {
              state.player.contactCooldown = cfg.boss.contactCooldownSeconds;
              const kx = (e.x - state.player.x) / dist;
              const ky = (e.y - state.player.y) / dist;
              e.x += kx * cfg.boss.contactKnockback;
              e.y += ky * cfg.boss.contactKnockback;
            }
            checkPlayerDeath();
            updateHud();
          }
          if (!e.isBoss) {
            state.enemies.splice(i, 1);
            continue;
          }
        }
      }

      // Mermi isabeti
      for (let j = state.projectiles.length - 1; j >= 0; j--) {
        const p = state.projectiles[j];
        if (Math.hypot(p.x - e.x, p.y - e.y) < e.radius + cfg.projectile.radius) {
          state.projectiles.splice(j, 1);
          e.hp -= p.damage != null ? p.damage : state.projectileDamage;
          if (e.hp <= 0) {
            state.enemies.splice(i, 1);
            handleEnemyKilled(e);
          } else {
            if (e.isBoss) {
              updateHud();
              if (Math.random() < cfg.boss.hitDropChance) {
                spawnPickup(
                  randomPickupKind(),
                  cfg.boss.hitDropValue,
                  e.x + (Math.random() * 44 - 22),
                  e.y + (Math.random() * 44 - 22)
                );
              }
            }
          }
          break;
        }
      }
    }

    // Maden hedefi: mermi isabeti (oyuncu daire içindeyken ×2)
    if (state.mineTarget && state.mineTarget.hp > 0) {
      const tgt = state.mineTarget;
      for (let j = state.projectiles.length - 1; j >= 0; j--) {
        const p = state.projectiles[j];
        if (Math.hypot(p.x - tgt.x, p.y - tgt.y) < tgt.radius + cfg.projectile.radius) {
          state.projectiles.splice(j, 1);
          const baseDmg = p.damage != null ? p.damage : state.projectileDamage;
          damageMineTarget(baseDmg * getMineBoostMultiplier());
          break;
        }
      }
    }

    // Yakut damarı: mermi isabeti (her silah işler)
    if (state.rubyVein) {
      const vein = state.rubyVein;
      for (let j = state.projectiles.length - 1; j >= 0; j--) {
        const p = state.projectiles[j];
        if (Math.hypot(p.x - vein.x, p.y - vein.y) < vein.radius + cfg.projectile.radius) {
          state.projectiles.splice(j, 1);
          const baseDmg = p.damage != null ? p.damage : state.projectileDamage;
          damageRubyVein(baseDmg);
          break;
        }
      }
    }

    // Altın madeni: mermi isabeti (her silah işler)
    if (state.goldVein) {
      const goldVein = state.goldVein;
      for (let j = state.projectiles.length - 1; j >= 0; j--) {
        const p = state.projectiles[j];
        if (Math.hypot(p.x - goldVein.x, p.y - goldVein.y) < goldVein.radius + cfg.projectile.radius) {
          state.projectiles.splice(j, 1);
          const baseDmg = p.damage != null ? p.damage : state.projectileDamage;
          damageGoldVein(baseDmg);
          break;
        }
      }
    }

    // Düşman mermileri
    for (let i = state.enemyProjectiles.length - 1; i >= 0; i--) {
      const p = state.enemyProjectiles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (
        p.x < -20 ||
        p.x > cfg.arena.width + 20 ||
        p.y < -20 ||
        p.y > cfg.arena.height + 20
      ) {
        state.enemyProjectiles.splice(i, 1);
        continue;
      }
      if (
        Math.hypot(state.player.x - p.x, state.player.y - p.y) <
        cfg.player.radius + p.radius
      ) {
        state.enemyProjectiles.splice(i, 1);
        applyDamage(p.damage);
        checkPlayerDeath();
        updateHud();
      }
    }

    // El bombaları: uçuş ve fitil
    for (let i = state.grenades.length - 1; i >= 0; i--) {
      const g = state.grenades[i];
      if (g.fuse < 0) {
        const gdx = g.targetX - g.x;
        const gdy = g.targetY - g.y;
        const gDist = Math.hypot(gdx, gdy);
        const step = cfg.weapons.grenade.throwSpeed * dt;
        if (gDist <= step || gDist < 1) {
          g.x = g.targetX;
          g.y = g.targetY;
          g.fuse = cfg.weapons.grenade.fuseSeconds;
        } else {
          g.x += (gdx / gDist) * step;
          g.y += (gdy / gDist) * step;
        }
      } else {
        g.fuse -= dt;
        if (g.fuse <= 0) {
          state.grenades.splice(i, 1);
          explodeGrenade(g);
        }
      }
    }

    // Patlama animasyonları
    for (let i = state.explosions.length - 1; i >= 0; i--) {
      const ex = state.explosions[i];
      ex.age += dt;
      if (ex.age >= ex.ttl) {
        state.explosions.splice(i, 1);
      }
    }

    // Mayınlar: kurulum ve tetikleme
    const mdMine = cfg.weapons.mine;
    for (let i = state.mines.length - 1; i >= 0; i--) {
      const m = state.mines[i];
      if (m.armRemaining > 0) {
        m.armRemaining -= dt;
        continue;
      }
      let triggered = false;
      for (let e = state.enemies.length - 1; e >= 0; e--) {
        if (
          Math.hypot(state.enemies[e].x - m.x, state.enemies[e].y - m.y) <=
          mdMine.triggerRadius + state.enemies[e].radius
        ) {
          triggered = true;
          break;
        }
      }
      if (triggered) {
        state.mines.splice(i, 1);
        explodeMine(m);
      }
    }

    // Zırh kutuları: süre dolması ve toplama
    for (let i = state.pickups.length - 1; i >= 0; i--) {
      const pk = state.pickups[i];
      pk.ttl -= dt;
      pk.pulse += dt * 3;
      if (pk.ttl <= 0) {
        state.pickups.splice(i, 1);
        continue;
      }
      if (Math.hypot(state.player.x - pk.x, state.player.y - pk.y) < cfg.player.radius + pk.radius) {
        collectPickup(pk);
        state.pickups.splice(i, 1);
      }
    }

    // Yakut damarı nabzı
    if (state.rubyVein) {
      state.rubyVein.pulse += dt * 2;
    }

    // Altın madeni nabzı
    if (state.goldVein) {
      state.goldVein.pulse += dt * 2;
    }

    // Yakut madeni dairesi: nabız ve boss sonrası geri sayım
    if (state.mineCircle) {
      state.mineCircle.pulse += dt * 2;
      if (state.mineTarget) state.mineTarget.pulse += dt * 3;
      if (state.mineCircle.countdown !== null) {
        state.mineCircle.countdown -= dt;
        if (state.mineCircle.countdown <= 0) {
          state.mineCircle = null;
          state.mineTarget = null;
        }
      }
    }

    // Can dairesi: içinde durdukça saniyede +1 can
    if (state.healCircle) {
      state.healCircle.pulse += dt * 2;
      if (state.player.hp < state.player.maxHp) {
        const hdx = state.player.x - state.healCircle.x;
        const hdy = state.player.y - state.healCircle.y;
        if (Math.hypot(hdx, hdy) <= state.healCircle.r) {
          state.healAccum += dt * getHealRate();
          if (state.healAccum >= 1) {
            const gained = Math.floor(state.healAccum);
            state.healAccum -= gained;
            state.player.hp = Math.min(state.player.maxHp, state.player.hp + gained);
            updateHud();
          }
        }
      }
    }

    // Dalga sonu / boss sonrası toplama süresi
    if (state.graceActive) {
      state.graceRemaining -= dt;
      graceCountdownEl.textContent = Math.max(0, Math.ceil(state.graceRemaining));
      if (state.graceRemaining <= 0) {
        advanceWave();
      }
    } else if (
      !state.resourceMode &&
      !state.gameOver &&
      state.waveSpawned >= state.waveTotalEnemies &&
      state.enemies.length === 0
    ) {
      const isBossWave = state.wave % cfg.boss.everyWaves === 0;
      if (isBossWave && !state.bossSpawned) {
        state.bossSpawned = true;
        spawnBoss();
        updateHud();
      } else {
        beginWaveGrace();
      }
    }
  }

  function drawGrid() {
    const step = cfg.arena.gridSize;
    const floor = ctx.createLinearGradient(0, 0, 0, cfg.arena.height);
    floor.addColorStop(0, "#263d31");
    floor.addColorStop(0.5, "#1f352a");
    floor.addColorStop(1, "#182b23");
    ctx.fillStyle = floor;
    ctx.fillRect(0, 0, cfg.arena.width, cfg.arena.height);

    // Deterministic terrain details keep the floor stable between frames.
    ctx.save();
    for (let i = 0; i < 150; i += 1) {
      const x = (i * 83 + 31) % cfg.arena.width;
      const y = (i * 137 + 47) % cfg.arena.height;
      const size = 5 + ((i * 17) % 10);
      ctx.fillStyle = i % 5 === 0
        ? "rgba(142, 102, 58, 0.12)"
        : "rgba(91, 139, 77, 0.13)";
      ctx.beginPath();
      ctx.ellipse(x, y, size * 1.8, size, (i % 7) * 0.4, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.strokeStyle = "rgba(126, 170, 100, 0.18)";
    ctx.lineWidth = 1.2;
    ctx.lineCap = "round";
    for (let i = 0; i < 210; i += 1) {
      const x = (i * 61 + 19) % cfg.arena.width;
      const y = (i * 97 + 23) % cfg.arena.height;
      const h = 3 + (i % 4);
      ctx.beginPath();
      ctx.moveTo(x, y + h);
      ctx.lineTo(x - 1.5, y);
      ctx.moveTo(x + 2, y + h);
      ctx.lineTo(x + 3.5, y + 1);
      ctx.stroke();
    }
    ctx.restore();

    ctx.strokeStyle = "rgba(76, 112, 76, 0.24)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let x = step; x < cfg.arena.width; x += step) {
      ctx.moveTo(x, 0);
      ctx.lineTo(x, cfg.arena.height);
    }
    for (let y = step; y < cfg.arena.height; y += step) {
      ctx.moveTo(0, y);
      ctx.lineTo(cfg.arena.width, y);
    }
    ctx.stroke();

    const vignette = ctx.createRadialGradient(
      cfg.arena.width / 2,
      cfg.arena.height / 2,
      180,
      cfg.arena.width / 2,
      cfg.arena.height / 2,
      760
    );
    vignette.addColorStop(0, "rgba(0, 0, 0, 0)");
    vignette.addColorStop(1, "rgba(3, 12, 8, 0.42)");
    ctx.fillStyle = vignette;
    ctx.fillRect(0, 0, cfg.arena.width, cfg.arena.height);
  }

  function drawOverlay(title, subtitle) {
    ctx.fillStyle = "rgba(13, 17, 23, 0.72)";
    ctx.fillRect(0, 0, cfg.arena.width, cfg.arena.height);
    ctx.textAlign = "center";
    ctx.fillStyle = "#e6edf3";
    ctx.font = "700 28px system-ui, sans-serif";
    ctx.fillText(title, cfg.arena.width / 2, cfg.arena.height / 2 - 10);
    ctx.fillStyle = "#8b949e";
    ctx.font = "400 15px system-ui, sans-serif";
    ctx.fillText(subtitle, cfg.arena.width / 2, cfg.arena.height / 2 + 22);
  }

  function drawHealCircle(hc) {
    const glow = 0.5 + 0.5 * Math.sin(hc.pulse);
    ctx.save();
    ctx.fillStyle = "rgba(255, 255, 255, " + (0.1 + 0.06 * glow).toFixed(3) + ")";
    ctx.beginPath();
    ctx.arc(hc.x, hc.y, hc.r, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = "rgba(255, 255, 255, " + (0.45 + 0.3 * glow).toFixed(3) + ")";
    ctx.lineWidth = 2;
    ctx.setLineDash([9, 9]);
    ctx.stroke();
    ctx.setLineDash([]);

    const s = hc.r * 0.4;
    ctx.strokeStyle = "rgba(255, 255, 255, " + (0.7 + 0.3 * glow).toFixed(3) + ")";
    ctx.lineWidth = 5;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(hc.x - s, hc.y);
    ctx.lineTo(hc.x + s, hc.y);
    ctx.moveTo(hc.x, hc.y - s);
    ctx.lineTo(hc.x, hc.y + s);
    ctx.stroke();
    ctx.restore();
  }

  function drawRubyVein(v) {
    const glow = 0.5 + 0.5 * Math.sin(v.pulse);
    ctx.save();
    ctx.shadowColor = "#a371f7";
    ctx.shadowBlur = 10 + 8 * glow;
    ctx.fillStyle = "#a371f7";
    ctx.beginPath();
    ctx.moveTo(v.x, v.y - v.radius);
    ctx.lineTo(v.x + v.radius * 0.7, v.y);
    ctx.lineTo(v.x, v.y + v.radius);
    ctx.lineTo(v.x - v.radius * 0.7, v.y);
    ctx.closePath();
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = "rgba(230, 237, 243, 0.65)";
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.restore();
  }

  function drawGoldVein(v) {
    const glow = 0.5 + 0.5 * Math.sin(v.pulse);
    ctx.save();
    ctx.shadowColor = "#e3b341";
    ctx.shadowBlur = 10 + 8 * glow;
    ctx.fillStyle = "#e3b341";
    ctx.beginPath();
    ctx.moveTo(v.x, v.y - v.radius);
    ctx.lineTo(v.x + v.radius * 0.7, v.y);
    ctx.lineTo(v.x, v.y + v.radius);
    ctx.lineTo(v.x - v.radius * 0.7, v.y);
    ctx.closePath();
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = "rgba(230, 237, 243, 0.65)";
    ctx.lineWidth = 1.5;
    ctx.stroke();
    const barW = v.radius * 2;
    const ratio = Math.max(0, v.hp / cfg.goldVein.hp);
    ctx.fillStyle = "rgba(8, 12, 20, 0.6)";
    ctx.fillRect(v.x - barW / 2, v.y + v.radius + 6, barW, 4);
    ctx.fillStyle = "#e3b341";
    ctx.fillRect(v.x - barW / 2, v.y + v.radius + 6, barW * ratio, 4);
    ctx.restore();
  }

  function drawMineCircle(mc) {
    const glow = 0.5 + 0.5 * Math.sin(mc.pulse);
    ctx.save();
    ctx.fillStyle = "rgba(227, 52, 143, " + (0.08 + 0.05 * glow).toFixed(3) + ")";
    ctx.beginPath();
    ctx.arc(mc.x, mc.y, mc.r, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = "rgba(227, 52, 143, " + (0.55 + 0.35 * glow).toFixed(3) + ")";
    ctx.lineWidth = 3;
    ctx.setLineDash([12, 8]);
    ctx.stroke();
    ctx.setLineDash([]);

    if (mc.countdown !== null) {
      ctx.fillStyle = "#e3348f";
      ctx.font = "700 16px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(
        Math.max(0, Math.ceil(mc.countdown)) + " sn",
        mc.x,
        mc.y + mc.r - 16
      );
    }
    ctx.restore();
  }

  function drawMineTarget(t) {
    const alive = t.hp > 0;
    const glow = 0.5 + 0.5 * Math.sin(t.pulse);
    ctx.save();
    if (alive) {
      ctx.shadowColor = "#e3348f";
      ctx.shadowBlur = 12 + 8 * glow;
    }
    ctx.fillStyle = alive ? "#e3348f" : "#57606a";
    ctx.beginPath();
    ctx.arc(t.x, t.y, t.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = "rgba(230, 237, 243, 0.7)";
    ctx.lineWidth = 2;
    ctx.stroke();

    if (alive) {
      const barW = t.radius * 2 + 14;
      const barH = 6;
      const bx = t.x - barW / 2;
      const by = t.y - t.radius - 14;
      ctx.fillStyle = "rgba(13, 17, 23, 0.85)";
      ctx.fillRect(bx, by, barW, barH);
      ctx.fillStyle = "#e3348f";
      ctx.fillRect(bx, by, barW * Math.max(0, t.hp / t.maxHp), barH);
      ctx.fillStyle = "#e6edf3";
      ctx.font = "700 11px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "alphabetic";
      ctx.fillText(Math.max(0, Math.ceil(t.hp)) + " / " + t.maxHp, t.x, by - 5);
    }
    ctx.restore();
  }

  function drawArmorPickup(pk) {
    const blink = pk.ttl < 3 ? 0.35 + 0.65 * Math.abs(Math.sin(pk.ttl * 10)) : 1;
    const glow = 8 + 6 * (0.5 + 0.5 * Math.sin(pk.pulse));

    ctx.save();
    ctx.globalAlpha = blink;
    ctx.shadowColor = pk.color;
    ctx.shadowBlur = glow;
    ctx.fillStyle = pk.color;
    ctx.beginPath();
    ctx.arc(pk.x, pk.y, pk.radius, 0, Math.PI * 2);
    ctx.fill();

    ctx.shadowBlur = 0;
    ctx.fillStyle = "rgba(13, 17, 23, 0.55)";
    ctx.beginPath();
    ctx.arc(pk.x, pk.y, pk.radius - 4, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#e6edf3";
    ctx.font = "700 12px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("+" + formatRubyAmount(pk.value), pk.x, pk.y + 0.5);
    ctx.restore();
  }

  function drawBoss(e) {
    ctx.save();
    ctx.shadowColor = e.color;
    ctx.shadowBlur = 16;
    ctx.fillStyle = e.color;
    ctx.beginPath();
    ctx.arc(e.x, e.y, e.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = "rgba(230, 237, 243, 0.55)";
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = cfg.boss.coreColor;
    ctx.beginPath();
    ctx.arc(e.x, e.y, e.radius - 11, 0, Math.PI * 2);
    ctx.fill();

    const barW = e.radius * 2;
    const barH = 7;
    const bx = e.x - barW / 2;
    const by = e.y - e.radius - 14;
    ctx.fillStyle = "rgba(13, 17, 23, 0.85)";
    ctx.fillRect(bx, by, barW, barH);
    ctx.fillStyle = e.color;
    ctx.fillRect(bx, by, barW * Math.max(0, e.hp / e.maxHp), barH);

    ctx.fillStyle = "#e6edf3";
    ctx.font = "700 12px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "alphabetic";
    ctx.fillText(Math.max(0, Math.ceil(e.hp)) + " / " + e.maxHp, e.x, by - 6);
    ctx.restore();
  }

  function drawEnemy(e) {
    if (e.isBoss) {
      drawBoss(e);
      return;
    }
    ctx.fillStyle = e.color;
    ctx.beginPath();
    if (e.shape === "diamond") {
      ctx.moveTo(e.x, e.y - e.radius);
      ctx.lineTo(e.x + e.radius, e.y);
      ctx.lineTo(e.x, e.y + e.radius);
      ctx.lineTo(e.x - e.radius, e.y);
      ctx.closePath();
    } else if (e.shape === "triangle") {
      ctx.moveTo(e.x, e.y - e.radius);
      ctx.lineTo(e.x + e.radius * 0.92, e.y + e.radius * 0.72);
      ctx.lineTo(e.x - e.radius * 0.92, e.y + e.radius * 0.72);
      ctx.closePath();
    } else if (e.shape === "square") {
      ctx.rect(e.x - e.radius * 0.85, e.y - e.radius * 0.85, e.radius * 1.7, e.radius * 1.7);
    } else if (e.shape === "hexagon") {
      for (let k = 0; k < 6; k++) {
        const angle = (Math.PI / 3) * k - Math.PI / 6;
        const px = e.x + Math.cos(angle) * e.radius;
        const py = e.y + Math.sin(angle) * e.radius;
        if (k === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
    } else {
      ctx.arc(e.x, e.y, e.radius, 0, Math.PI * 2);
    }
    ctx.fill();

    if (e.shape !== "circle") {
      ctx.strokeStyle = "rgba(230, 237, 243, 0.45)";
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }

    if (e.hp < e.maxHp) {
      const barW = e.radius * 2;
      const barH = 4;
      const bx = e.x - barW / 2;
      const by = e.y - e.radius - 8;
      ctx.fillStyle = "rgba(13, 17, 23, 0.85)";
      ctx.fillRect(bx, by, barW, barH);
      ctx.fillStyle = e.color;
      ctx.fillRect(bx, by, barW * Math.max(0, e.hp / e.maxHp), barH);
    }
  }

  function drawHeldWeapon() {
    if (state.resourceMode) {
      const tool = PICKAXE_SPRITE;
      if (!tool.img.complete || !tool.img.naturalWidth) return;
      const hand = pickaxePose();
      const h = tool.length;
      const w = h * tool.img.naturalWidth / tool.img.naturalHeight;
      ctx.save();
      ctx.translate(state.player.x + hand.x, state.player.y + hand.y);
      ctx.rotate(hand.angle + Math.PI / 2 - hand.tilt);
      ctx.drawImage(tool.img, -w * hand.gripX, tool.backOffset - h, w, h);
      ctx.restore();
      return;
    }
    const art = WEAPON_SPRITES[state.weaponType];
    if (!art || !art.img.complete || !art.img.naturalWidth) return;
    const pose = weaponPose(art);
    const w = art.length;
    const h = w * (art.img.naturalHeight / art.img.naturalWidth);
    ctx.save();
      ctx.translate(state.player.x + pose.x + state.recoil.x, state.player.y + pose.y + state.recoil.y);
      ctx.rotate(pose.angle + state.recoil.rotation);
    ctx.drawImage(art.img, -w * pose.gripX, -h / 2, w, h);
    ctx.restore();
  }

  function heroFacing() {
    const ang = !state.resourceMode && Number.isFinite(state.player.facingAngle)
      ? state.player.facingAngle
      : Math.atan2(pointer.y - state.player.y, pointer.x - state.player.x);
    const deg = ((ang * 180) / Math.PI + 360) % 360;
    // Gorseller natif olarak saga bakar: sag yonler dogrudan, sol yonler ayna ile
    if (deg >= 67.5 && deg < 112.5) return { key: "front", flip: false };
    if (deg >= 112.5 && deg < 157.5) return { key: "downRight", flip: true };
    if (deg >= 22.5 && deg < 67.5) return { key: "downRight", flip: false };
    if (deg >= 157.5 && deg < 202.5) return { key: "side", flip: true };
    if (deg >= 337.5 || deg < 22.5) return { key: "side", flip: false };
    if (deg >= 202.5 && deg < 247.5) return { key: "upRight", flip: true };
    if (deg >= 292.5 && deg < 337.5) return { key: "upRight", flip: false };
    return { key: "back", flip: false };
  }

  // Palm centers at 48px height. Mirroring swaps the near and far hands.
  const RIGHT_PALMS = {
    front: [[-12.5, 11]],
    downRight: [[-7.5, 14], [-11, 7]],
    side: [[-2, 14], [-8, 8]],
    upRight: [[5, 14], [-7, -5]],
    back: [[11, 10]]
  };

  function pickaxePose() {
    const facing = heroFacing();
    const [x, y] = RIGHT_PALMS[facing.key][Number(facing.flip)];
    const aim = Math.atan2(pointer.y - state.player.y, pointer.x - state.player.x);
    // Keep the head outside the silhouette when aiming over the right shoulder.
    const overShoulder = facing.key === 'back' || (facing.key === 'upRight' && !facing.flip);
    const outwardAim = overShoulder ? Math.max(aim, facing.key === 'back' ? -1.52 : -0.76) : aim;
    // Both PNGs have a diagonal shaft. Measure grip and head in image space.
    const tool = PICKAXE_SPRITE;
    const stone = tool.src === PICKAXE_STONE_SRC;
    const gripX = stone ? 0.22 : 0.20;
    const headX = stone ? 0.57 : 0.59;
    const rise = tool.length * 0.88 - tool.backOffset;
    const run = (headX - gripX) * tool.length * (stone ? 0.575 : 0.581);
    return {
      x, y, gripX,
      angle: outwardAim + harvestSwingOffset(),
      tilt: Math.atan2(run, rise),
      tipDist: Math.hypot(run, rise)
    };
  }

  function weaponPose(art) {
    const facing = heroFacing();
    const palm = RIGHT_PALMS[facing.key][Number(facing.flip)];
    const fromHand = art === WEAPON_SPRITES.minigun || art === WEAPON_SPRITES.laser;
    const dx = pointer.x - state.player.x - (fromHand ? palm[0] : 0);
    const dy = pointer.y - state.player.y - (fromHand ? palm[1] : 0);
    return {
      x: palm[0],
      y: palm[1],
      angle: Math.atan2(dy, dx),
      // Weapon PNGs point right. This places their grip over the right palm.
      gripX: art === WEAPON_SPRITES.pistol ? 0.62 : 0.42
    };
  }

  // Transform the sprite's right-edge midpoint using the same pivot as drawHeldWeapon.
  function weaponTip(art) {
    const pose = weaponPose(art);
    const reach = art.length * (1 - pose.gripX);
    const dirX = Math.cos(pose.angle);
    const dirY = Math.sin(pose.angle);
    return {
      x: state.player.x + pose.x + reach * dirX,
      y: state.player.y + pose.y + reach * dirY,
      dirX, dirY
    };
  }

  function triggerMuzzleFlash(tip, now, weaponType) {
    const rifle = weaponType === "rifle";
    const minigun = weaponType === "minigun";
    state.muzzleFlash = {
      x: tip.x,
      y: tip.y,
      dirX: tip.dirX,
      dirY: tip.dirY,
      rifle: rifle,
      minigun: minigun,
      until: now + (rifle ? 105 : minigun ? 55 : 75)
    };
  }

  function applyRecoil(tip, weaponType) {
    const amount = weaponType === "rifle" ? 4.2 : 1.35;
    state.recoil.x -= tip.dirX * amount;
    state.recoil.y -= tip.dirY * amount;
    state.recoil.rotation += (Math.random() - 0.5) * (weaponType === "rifle" ? 0.08 : 0.025);
    if (weaponType === "minigun") {
      state.recoilDrift.x -= tip.dirX * 18;
      state.recoilDrift.y -= tip.dirY * 18;
    }
  }

  function updateRecoil(dt) {
    const damping = Math.min(1, dt * 15);
    state.recoil.x *= 1 - damping;
    state.recoil.y *= 1 - damping;
    state.recoil.rotation *= 1 - damping;
    state.player.x += state.recoilDrift.x * dt;
    state.player.y += state.recoilDrift.y * dt;
    state.recoilDrift.x *= Math.max(0, 1 - dt * 4.5);
    state.recoilDrift.y *= Math.max(0, 1 - dt * 4.5);
    const r = cfg.player.radius;
    state.player.x = Math.max(r, Math.min(cfg.arena.width - r, state.player.x));
    state.player.y = Math.max(r, Math.min(cfg.arena.height - r, state.player.y));
  }

  function spawnMinigunCasing(tip) {
    const side = Math.random() < 0.5 ? -1 : 1;
    const perpX = -tip.dirY * side;
    const perpY = tip.dirX * side;
    state.shellCasings.push({
      x: tip.x - tip.dirX * 5,
      y: tip.y - tip.dirY * 5,
      vx: perpX * (35 + Math.random() * 28) - tip.dirX * 10,
      vy: perpY * (35 + Math.random() * 28) - tip.dirY * 10 - 18,
      rotation: Math.random() * Math.PI,
      spin: (Math.random() - 0.5) * 13,
      life: 0.55
    });
    if (state.shellCasings.length > 32) state.shellCasings.shift();
  }

  function updateShellCasings(dt) {
    for (let i = state.shellCasings.length - 1; i >= 0; i -= 1) {
      const casing = state.shellCasings[i];
      casing.life -= dt;
      casing.x += casing.vx * dt;
      casing.y += casing.vy * dt;
      casing.vy += 70 * dt;
      casing.vx *= Math.max(0, 1 - dt * 2.4);
      casing.vy *= Math.max(0, 1 - dt * 1.2);
      casing.rotation += casing.spin * dt;
      if (casing.life <= 0) state.shellCasings.splice(i, 1);
    }
  }

  function drawShellCasings() {
    ctx.save();
    ctx.fillStyle = "#d7a83c";
    ctx.strokeStyle = "rgba(72, 43, 12, 0.8)";
    ctx.lineWidth = 0.7;
    for (const casing of state.shellCasings) {
      ctx.globalAlpha = Math.min(1, casing.life * 4);
      ctx.save();
      ctx.translate(casing.x, casing.y);
      ctx.rotate(casing.rotation);
      ctx.fillRect(-2.2, -1, 4.4, 2);
      ctx.strokeRect(-2.2, -1, 4.4, 2);
      ctx.restore();
    }
    ctx.restore();
  }

  function drawMuzzleFlash(now) {
    const flash = state.muzzleFlash;
    if (!flash) return;
    const remaining = flash.until - now;
    if (remaining <= 0) {
      state.muzzleFlash = null;
      return;
    }
    const progress = remaining / (flash.rifle ? 105 : flash.minigun ? 55 : 75);
    const size = flash.rifle ? 28 : flash.minigun ? 21 : 18;
    const angle = Math.atan2(flash.dirY, flash.dirX);
    ctx.save();
    ctx.translate(flash.x, flash.y);
    ctx.rotate(angle);
    ctx.globalCompositeOperation = "lighter";
    ctx.globalAlpha = Math.min(1, progress * 1.8);
    const glow = ctx.createRadialGradient(0, 0, 1, 0, 0, size);
    glow.addColorStop(0, "rgba(255,255,220,0.95)");
    glow.addColorStop(0.35, "rgba(255,205,70,0.75)");
    glow.addColorStop(1, "rgba(255,120,20,0)");
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, 0, size, 0, Math.PI * 2);
    ctx.fill();
    if (flash.rifle) {
      ctx.fillStyle = "rgba(255,245,190,0.9)";
      ctx.beginPath();
      ctx.moveTo(2, 0);
      ctx.lineTo(30, -3);
      ctx.lineTo(17, 0);
      ctx.lineTo(30, 3);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = "rgba(255,150,35,0.75)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(-2, 0, 12 + (1 - progress) * 8, 0, Math.PI * 2);
      ctx.stroke();
    }
    if (flash.minigun) {
      ctx.fillStyle = "rgba(255,245,190,0.95)";
      ctx.beginPath();
      ctx.moveTo(2, 0);
      ctx.lineTo(25, -4);
      ctx.lineTo(13, 0);
      ctx.lineTo(25, 4);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = "rgba(255,175,45,0.8)";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(0, 0, 9 + (1 - progress) * 7, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.fillStyle = "rgba(255,225,120,0.95)";
    ctx.beginPath();
    ctx.moveTo(1, 0);
    ctx.lineTo(20, -5);
    ctx.lineTo(10, 0);
    ctx.lineTo(20, 5);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function drawHero() {
    const px = state.player.x;
    const py = state.player.y;
    const facing = heroFacing();
    const img = HERO_SPRITES[facing.key];
    if (img && img.complete && img.naturalWidth) {
      const h = HERO_SPRITE_HEIGHT;
      const w = (h * img.naturalWidth) / img.naturalHeight;
      ctx.save();
      ctx.translate(px + state.recoil.x, py + state.recoil.y);
      ctx.rotate(state.recoil.rotation);
      ctx.scale(facing.flip ? -1 : 1, 1);
      ctx.drawImage(img, -w / 2, -h / 2, w, h);
      ctx.restore();
      return;
    }
    ctx.fillStyle = cfg.player.color;
    ctx.beginPath();
    ctx.arc(px + state.recoil.x, py + state.recoil.y, cfg.player.radius, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawResourceNodes() {
    for (const nd of state.resourceNodes) {
      let shakeX = 0;
      if (nd.shake > 0) {
        shakeX = Math.sin(nd.shake * 70) * 3.5 * (nd.shake / HARVEST_SHAKE_SECONDS);
      }
      const nx = nd.x + shakeX;
      ctx.save();
      ctx.fillStyle = "rgba(4, 10, 7, 0.42)";
      ctx.beginPath();
      ctx.ellipse(nx, nd.y + nd.h * 0.34, nd.w * 0.42, Math.max(5, nd.h * 0.11), 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      if (nd.img && nd.img.complete && nd.img.naturalWidth) {
        ctx.drawImage(nd.img, nx - nd.w / 2, nd.y - nd.h / 2, nd.w, nd.h);
        continue;
      }
      ctx.save();
      ctx.fillStyle = nd.color;
      ctx.beginPath();
      ctx.arc(nx, nd.y, nd.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "rgba(8, 12, 20, 0.55)";
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.restore();
    }
  }

  function resolveResourceCollisions() {
    const player = state.player;
    const playerRadius = cfg.player.radius;
    for (const nd of state.resourceNodes) {
      const dx = player.x - nd.x;
      const dy = player.y - nd.y;
      const distance = Math.hypot(dx, dy);
      const minimum = playerRadius + nd.radius;
      if (distance >= minimum) continue;
      const nx = distance > 0.001 ? dx / distance : Math.cos(player.facingAngle || 0);
      const ny = distance > 0.001 ? dy / distance : Math.sin(player.facingAngle || 0);
      player.x = nd.x + nx * minimum;
      player.y = nd.y + ny * minimum;
    }
  }

  function render() {
    ctx.clearRect(0, 0, cfg.arena.width, cfg.arena.height);
    drawGrid();

    if (state.healCircle) drawHealCircle(state.healCircle);
    if (state.mineCircle) drawMineCircle(state.mineCircle);
    if (state.rubyVein) drawRubyVein(state.rubyVein);
    if (state.goldVein) drawGoldVein(state.goldVein);
    drawResourceNodes();

    // Mermiler
    ctx.fillStyle = cfg.projectile.color;
    for (const p of state.projectiles) {
      ctx.beginPath();
      ctx.arc(p.x, p.y, cfg.projectile.radius, 0, Math.PI * 2);
      ctx.fill();
    }
    drawShellCasings();

    // Düşmanlar
    for (const e of state.enemies) {
      drawEnemy(e);
      if (state.freezeActive && state.freezeRemaining > 0) {
        ctx.save();
        ctx.globalAlpha = 0.35 + 0.35 * Math.abs(Math.sin(performance.now() / 100));
        ctx.strokeStyle = "#4fc3f7";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(e.x, e.y, e.radius + 3, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
    }

    // Düşman mermileri
    for (const p of state.enemyProjectiles) {
      ctx.fillStyle = p.color || "#ffb86c";
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
      ctx.fill();
    }

    // Lazer ışını
    if (state.laserBeam && state.weaponType === "laser") {
      const beam = state.laserBeam;
      const lg = cfg.weapons.laser;
      ctx.save();
      ctx.globalAlpha = 0.9;
      ctx.strokeStyle = lg.color;
      ctx.lineCap = "round";
      ctx.shadowColor = lg.color;
      ctx.shadowBlur = 14;
      ctx.lineWidth = lg.beamWidth * 2;
      ctx.beginPath();
      ctx.moveTo(beam.x1, beam.y1);
      ctx.lineTo(beam.x2, beam.y2);
      ctx.stroke();
      ctx.globalAlpha = 1;
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.arc(beam.x2, beam.y2, lg.beamWidth, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // El bombaları
    for (const g of state.grenades) {
      ctx.fillStyle = "#3fb950";
      ctx.beginPath();
      ctx.arc(g.x, g.y, 7, 0, Math.PI * 2);
      ctx.fill();
      if (g.fuse >= 0) {
        const blink = Math.floor(performance.now() / 120) % 2 === 0;
        ctx.fillStyle = blink ? "#ff4d4d" : "#7a1d1d";
        ctx.beginPath();
        ctx.arc(g.x, g.y, 3, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Patlamalar
    for (const ex of state.explosions) {
      const t = ex.age / ex.ttl;
      ctx.save();
      ctx.globalAlpha = 1 - t;
      ctx.fillStyle = "#ff9040";
      ctx.beginPath();
      ctx.arc(ex.x, ex.y, ex.radius * (0.35 + 0.65 * t), 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
      ctx.strokeStyle = "#ffd166";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(ex.x, ex.y, ex.radius * t, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Mayınlar
    for (const m of state.mines) {
      ctx.fillStyle = m.armRemaining > 0 ? "#8b949e" : "#57606a";
      ctx.beginPath();
      ctx.arc(m.x, m.y, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#30363d";
      ctx.lineWidth = 2;
      ctx.stroke();
      const blink = Math.floor(performance.now() / 200) % 2 === 0;
      ctx.fillStyle =
        m.armRemaining > 0
          ? blink
            ? "#e3b341"
            : "#7a5a1d"
          : blink
            ? "#ff4d4d"
            : "#7a1d1d";
      ctx.beginPath();
      ctx.arc(m.x, m.y, 3, 0, Math.PI * 2);
      ctx.fill();
    }

    // Maden hedefi
    if (state.mineTarget) drawMineTarget(state.mineTarget);

    // Zırh kutuları
    for (const pk of state.pickups) {
      drawArmorPickup(pk);
    }

    // Oyuncu
    // The hero masks the shaft at the palm and wherever it passes behind the head.
    const toolBehindHero = state.resourceMode;
    if (toolBehindHero) drawHeldWeapon();
    drawHero();
    if (!toolBehindHero) drawHeldWeapon();
    drawMuzzleFlash(performance.now());

    if (state.gameOver) {
      drawOverlay("Oyun Bitti", "Bir yeniden başlatma seçeneği seçin");
    } else if (!state.running) {
      drawOverlay("Elewar Prototip Arenası", "Başlamak için 'Başlat' butonuna tıklayın");
    }
  }

  function loop(now) {
    rafId = requestAnimationFrame(loop);
    const dt = lastTime ? Math.min(0.05, Math.max(0, (now - lastTime) / 1000)) : 0;
    lastTime = now;
    try {
      update(dt, now);
      render();
    } catch (err) {
      console.error("Elewar oyun döngüsü hatası:", err);
    }
  }

  function getCanvasCoords(event) {
    const rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) {
      return { x: pointer.x, y: pointer.y };
    }
    const scaleX = cfg.arena.width / rect.width;
    const scaleY = cfg.arena.height / rect.height;
    return {
      x: (event.clientX - rect.left) * scaleX,
      y: (event.clientY - rect.top) * scaleY
    };
  }

  function clearInputs() {
    const held = Object.keys(keys);
    for (let i = 0; i < held.length; i++) {
      keys[held[i]] = false;
    }
    pointer.down = false;
    stopMinigunSfx();
    stopLaserSfx();
    minigunSpinUntil = 0;
  }

  let devConsoleOpen = false;
  let devConsolePaused = false;
  const devConsoleHistory = [];
  let devHistoryIndex = 0;

  function devLog(text, className) {
    const line = document.createElement("div");
    line.className = "dev-console-line" + (className ? " " + className : "");
    line.textContent = text;
    devConsoleLogEl.appendChild(line);
    devConsoleLogEl.scrollTop = devConsoleLogEl.scrollHeight;
  }

  function runDevCommand(raw) {
    const trimmed = raw.trim();
    if (!trimmed) return;
    devLog("> " + trimmed, "is-cmd");
    const parts = trimmed.split(/\s+/);
    const cmd = parts[0].toLowerCase();
    const amount = parts.length > 1 ? parseInt(parts[1], 10) : NaN;

    if (cmd === "yakut" || cmd === "ruby") {
      if (!Number.isFinite(amount)) {
        devLog("Kullanım: yakut <miktar>  (örn. yakut 20, yakut -10)", "is-err");
        return;
      }
      rubies = Math.max(0, rubies + amount);
      saveRubies(rubies);
      renderRubies();
      devLog("Yakut: " + formatRubyAmount(rubies));
      return;
    }

    if (cmd === "gold" || cmd === "altin" || cmd === "altın") {
      if (!Number.isFinite(amount)) {
        devLog("Kullanım: gold <miktar>  (örn. gold 100, gold -25)", "is-err");
        return;
      }
      state.gold = Math.max(0, state.gold + amount);
      updateHud();
      devLog("Altın: " + state.gold);
      return;
    }

    if (cmd === "health" || cmd === "healt" || cmd === "can") {
      if (!Number.isFinite(amount)) {
        devLog("Kullanım: health <miktar>  (örn. health 25, health -40)", "is-err");
        return;
      }
      state.player.hp = Math.max(
        0,
        Math.min(state.player.maxHp, state.player.hp + amount)
      );
      updateHud();
      devLog("Can: " + Math.ceil(state.player.hp) + " / " + state.player.maxHp);
      return;
    }

    if (cmd === "zirh" || cmd === "zırh" || cmd === "armor") {
      if (!Number.isFinite(amount)) {
        devLog("Kullanım: zirh <miktar>  (örn. zirh 25, zirh -40)", "is-err");
        return;
      }
      state.player.armor = Math.max(
        0,
        Math.min(state.player.maxArmor, state.player.armor + amount)
      );
      updateHud();
      devLog("Zırh: " + Math.ceil(state.player.armor) + " / " + state.player.maxArmor);
      return;
    }

    if (cmd === "hiz" || cmd === "hız") {
      if (!Number.isFinite(amount)) {
        devLog("Kullanım: hiz <miktar>  (örn. hiz 30, hiz 0 = varsayılan)", "is-err");
        return;
      }
      if (amount <= 0) {
        state.playerSpeed = cfg.player.speed;
        updateHud();
        devLog("Oyuncu hızı varsayılana döndü: " + formatSpeed(state.playerSpeed));
        return;
      }
      state.playerSpeed = Math.min(40, amount) * 10;
      updateHud();
      devLog(
        "Oyuncu hızı: " + formatSpeed(state.playerSpeed) +
        " (" + state.playerSpeed + " px/sn)"
      );
      return;
    }

    if (cmd === "enemyhiz" || cmd === "enemyhız") {
      if (!Number.isFinite(amount)) {
        devLog("Kullanım: enemyhiz <miktar>  (örn. enemyhiz 15, enemyhiz 0 = normal)", "is-err");
        return;
      }
      if (amount <= 0) {
        state.enemySpeedOverride = null;
        devLog("Düşman hızı normal formüle döndü (tavan aktif).");
        return;
      }
      state.enemySpeedOverride = Math.min(300, amount) * 10;
      devLog(
        "Düşman taban hızı: " + formatSpeed(state.enemySpeedOverride) +
        " (" + state.enemySpeedOverride + " px/sn); tip çarpanları geçerli, tavan devre dışı"
      );
      return;
    }

    if (cmd === "bolum" || cmd === "bölüm") {
      if (!Number.isFinite(amount) || amount < 1) {
        devLog("Kullanım: bolum <sayı>  (örn. bolum 4)", "is-err");
        return;
      }
      startSectionFromConsole(amount);
      devLog(
        "Bölüm " + amount + " hazırlanıyor (dalga " +
        ((amount - 1) * cfg.boss.everyWaves + 1) + ")"
      );
      return;
    }

    if (cmd === "damar") {
      state.rubyVein = buildRubyVein(state.healCircle);
      devLog("Yakut damarı oluşturuldu (sonsuz can, tüm silahlar hasar verir).");
      return;
    }

    if (cmd === "altinmaden") {
      state.goldVein = buildGoldVein(state.healCircle, state.rubyVein);
      devLog("Altın madeni oluşturuldu (100 can; her 10 hasarda 3 altın, kırılınca +10 altın).");
      return;
    }

    if (cmd === "boss") {
      const hasBoss = state.enemies.some(function (e) { return e.isBoss; });
      if (hasBoss) {
        devLog("Boss zaten sahada.", "is-err");
        return;
      }
      state.bossSpawned = true;
      spawnBoss();
      devLog("Boss çağrıldı — yakut madeni dairesi açıldı.");
      return;
    }

    if (cmd === "kaynak") {
      const kindMap = {
        odun: "wood",
        tas: "stone",
        gida: "food",
        bakir: "copper",
        demir: "iron",
        altin: "gold",
        dia: "diamond",
        copper: "copper",
        iron: "iron",
        gold: "gold",
        diamond: "diamond"
      };
      const kindKey = kindMap[(parts[1] || "").toLowerCase()];
      const resAmount = parseInt(parts[2], 10);
      if (!kindKey || !Number.isFinite(resAmount)) {
        devLog("Kullanım: kaynak <odun|tas|gida> <miktar>", "is-err");
        return;
      }
      state.inventory[kindKey] = Math.max(
        0,
        (state.inventory[kindKey] || 0) + resAmount
      );
      renderInventory();
      updateWaveModal();
      devLog("Envanter " + parts[1] + ": " + state.inventory[kindKey]);
      return;
    }

    if (cmd === "yardim" || cmd === "help") {
      devLog("Komutlar:");
      devLog("  yakut <miktar>  — kalıcı yakut ekle/çıkar");
      devLog("  gold <miktar>   — bu oyun için altın ekle/çıkar");
      devLog("  health <miktar> — can ekle/çıkar (can ile de yazılabilir)");
      devLog("  zirh <miktar>   — zırh ekle/çıkar (armor ile de yazılabilir)");
      devLog("  hiz <miktar>    — oyuncu hızını ayarla (0 = varsayılan)");
      devLog("  enemyhiz <miktar> — düşman taban hızını ayarla (0 = normal)");
      devLog("  bolum <sayı>    — o bölümün başından başla (can/zırh dolu)");
      devLog("  kaynak <ad> <miktar> — envanter kaynağı ekle (odun/tas/gida/bakir/demir/altin/dia)");
      devLog("  damar           — yakut damarını şimdi oluştur (test)");
      devLog("  altinmaden      — altın madenini şimdi oluştur (test)");
      devLog("  boss            — boss'u hemen çağır (test)");
      return;
    }

    devLog("Bilinmeyen komut: " + cmd + "  (yardim yazabilirsin)", "is-err");
  }

  function startSectionFromConsole(section) {
    const startWave = (section - 1) * cfg.boss.everyWaves + 1;

    hideDevConsole();
    hideGameOverModal();
    if (state.waveBreak) closeWaveModal();

    state.gameOver = false;
    state.running = true;
    state.wave = startWave;
    state.bossSpawned = false;
    state.waveQueue = buildWaveQueue(startWave);
    state.waveTotalEnemies = state.waveQueue.length;
    state.waveSpawned = 0;
    state.spawnTimer = 0;
    state.enemies = [];
    state.projectiles = [];
    state.shellCasings = [];
    state.enemyProjectiles = [];
    state.pickups = [];
    state.laserBeam = null;
    state.grenades = [];
    state.explosions = [];
    state.mines = [];
    state.freezeActive = false;
    state.freezeRemaining = 0;
    state.graceActive = false;
    state.graceRemaining = 0;
    state.reloading = false;
    state.ammo = state.maxAmmo;
    state.player.x = cfg.arena.width / 2;
    state.player.y = cfg.arena.height / 2;
    state.player.hp = state.player.maxHp;
    state.player.armor = state.player.maxArmor;
    state.player.contactCooldown = 0;
    state.healCircle = buildHealCircle(startWave, getHealRadius());
    state.healAccum = 0;
    state.rubyVein = null;
    state.goldVein = null;
    state.mineCircle = null;
    state.mineTarget = null;
    state.checkpointToastShown = false;
    clearInputs();
    graceBannerEl.hidden = true;
    startBtn.disabled = false;
    startBtn.textContent = "Duraklat";
    updateHud();
    openWaveModal();
  }

  function showDevConsole() {
    devConsoleOpen = true;
    devConsoleEl.hidden = false;
    clearInputs();
    if (state.running && !state.waveBreak && !state.gameOver) {
      devConsolePaused = true;
      state.running = false;
      startBtn.textContent = "Devam Et";
    }
    devConsoleInputEl.focus();
  }

  function hideDevConsole() {
    devConsoleOpen = false;
    devConsoleEl.hidden = true;
    devConsoleInputEl.blur();
    if (devConsolePaused) {
      devConsolePaused = false;
      if (!state.gameOver && !state.waveBreak) {
        state.running = true;
        startBtn.textContent = "Duraklat";
      }
    }
  }

  function toggleDevConsole() {
    if (devConsoleOpen) hideDevConsole();
    else showDevConsole();
  }

  devConsoleFormEl.addEventListener("submit", function (e) {
    e.preventDefault();
    const raw = devConsoleInputEl.value;
    const trimmed = raw.trim();
    if (trimmed) {
      devConsoleHistory.push(trimmed);
      if (devConsoleHistory.length > 50) devConsoleHistory.shift();
      devHistoryIndex = devConsoleHistory.length;
    }
    runDevCommand(raw);
    devConsoleInputEl.value = "";
  });

  devConsoleInputEl.addEventListener("keydown", function (e) {
    if (e.key === "ArrowUp") {
      e.preventDefault();
      if (devHistoryIndex > 0) {
        devHistoryIndex -= 1;
        devConsoleInputEl.value = devConsoleHistory[devHistoryIndex];
      }
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      if (devHistoryIndex < devConsoleHistory.length - 1) {
        devHistoryIndex += 1;
        devConsoleInputEl.value = devConsoleHistory[devHistoryIndex];
      } else {
        devHistoryIndex = devConsoleHistory.length;
        devConsoleInputEl.value = "";
      }
    }
  });

  window.addEventListener("keydown", function (e) {
    if (e.ctrlKey && e.code === "Backquote") {
      e.preventDefault();
      toggleDevConsole();
      return;
    }
    if (devConsoleOpen) {
      if (e.code === "Escape") {
        e.preventDefault();
        hideDevConsole();
      }
      return;
    }
    if (e.code === "KeyI") {
      e.preventDefault();
      if (!e.repeat) toggleBag();
      return;
    }
    const quickCode = e.code.indexOf("Numpad") === 0
      ? "Digit" + e.code.slice(6)
      : e.code;
    if (quickCode === "Digit5") {
      e.preventDefault();
      if (!e.repeat) tryThrowGrenade();
      return;
    }
    if (quickCode === "Digit6") {
      e.preventDefault();
      if (!e.repeat) tryPlaceMine();
      return;
    }
    if (quickCode === "KeyQ") {
      e.preventDefault();
      if (!e.repeat && !state.gameOver && !state.waveBreak) cycleThrowable();
      return;
    }
    if (quickCode === "Space") {
      e.preventDefault();
      if (!e.repeat && !state.gameOver && !state.waveBreak && state.running) useSelectedThrowable();
      return;
    }
    const quickWeapon = QUICK_WEAPONS[quickCode];
    if (quickWeapon) {
      e.preventDefault();
      if (!e.repeat && !state.gameOver) quickEquipWeapon(quickWeapon);
      return;
    }
    if (e.code.indexOf("Arrow") === 0) {
      e.preventDefault();
    }
    if (e.code === "Space") {
      const active = document.activeElement;
      const buttonFocused = !!active && active.tagName === "BUTTON";
      if (!(state.waveBreak && buttonFocused)) {
        e.preventDefault();
      }
    }
    keys[e.code] = true;
    if (e.code === "KeyR") {
      startReload(performance.now());
    }
  });

  if (bagCloseBtn) bagCloseBtn.addEventListener("click", function () { toggleBag(false); });
  if (bagModalEl) bagModalEl.addEventListener("click", function (e) {
    if (e.target === bagModalEl) toggleBag(false);
  });

  window.addEventListener("keyup", function (e) {
    keys[e.code] = false;
  });

  // Pencere odağı kaybolursa basılı girdiler takılı kalmasın
  window.addEventListener("blur", clearInputs);
  document.addEventListener("visibilitychange", function () {
    if (document.hidden) clearInputs();
  });

  // Başka sekmede yakut harcanır/kazanılırsa sayaçları eşitle
  window.addEventListener("storage", function (e) {
    if (e.key === RUBY_STORAGE_KEY || e.key === null) {
      rubies = loadRubies();
      renderRubies();
    }
  });

  // Sağ tık menüsü açıkken klavye olayları yutulabiliyor
  canvas.addEventListener("contextmenu", function (e) {
    e.preventDefault();
  });

  canvas.addEventListener("pointermove", function (e) {
    const pos = getCanvasCoords(e);
    pointer.x = pos.x;
    pointer.y = pos.y;
    // Fare tuşu bırakılmış ama pointerup kaybolmuşsa kendini onarır
    if (pointer.down && e.buttons === 0) {
      pointer.down = false;
    }
  });

  canvas.addEventListener("pointerdown", function (e) {
    if (e.button !== 0) {
      if (e.button === 1) e.preventDefault();
      return;
    }
    const pos = getCanvasCoords(e);
    pointer.x = pos.x;
    pointer.y = pos.y;
    pointer.down = true;
    if (state.resourceMode && state.running && !state.waveBreak) {
      startHarvestSwing();
    }
    if (canvas.setPointerCapture) {
      try {
        canvas.setPointerCapture(e.pointerId);
      } catch (err) {
        // yoksay
      }
    }
  });

  window.addEventListener("pointerup", function () {
    pointer.down = false;
  });

  window.addEventListener("mouseup", function () {
    pointer.down = false;
  });

  canvas.addEventListener("pointercancel", function () {
    pointer.down = false;
  });

  startBtn.addEventListener("click", function () {
    startBtn.blur();
    if (state.waveBreak) return;
    if (state.gameOver) {
      state = createInitialState();
      takeCheckpoint();
    }
    state.running = !state.running;
    if (!state.running) {
      clearInputs();
      state.laserBeam = null;
    }
    startBtn.textContent = state.running ? "Duraklat" : "Devam Et";
    updateHud();
  });

  resetBtn.addEventListener("click", function () {
    resetBtn.blur();
    closeWaveModal();
    state = createInitialState();
    takeCheckpoint();
    startBtn.textContent = "Başlat";
    updateHud();
  });

  marketBtn.addEventListener("click", function () {
    marketBtn.blur();
    openMarket();
  });

  kaynakBtn.addEventListener("click", function () {
    kaynakBtn.blur();
    startResourceMode();
  });

  savasBtn.addEventListener("click", function () {
    savasBtn.blur();
    startBattleMode();
  });

  buyMagBtn.addEventListener("click", function () {
    if (!state.waveBreak || state.magBoughtThisWave) return;
    const tiers = cfg.projectile.magazineTiers;
    const costs = cfg.projectile.magazineCosts;
    if (state.magTierIndex >= tiers.length) return;

    const cost = costs[state.magTierIndex];
    if (state.gold < cost) return;

    state.gold -= cost;
    state.maxAmmo = tiers[state.magTierIndex];
    state.ammo = state.maxAmmo;
    state.reloading = false;
    state.magTierIndex += 1;
    state.magBoughtThisWave = true;
    updateHud();
    updateWaveModal();
  });

  buyMoveSpeedBtn.addEventListener("click", function () {
    if (!state.waveBreak || state.moveSpeedBoughtThisWave) return;
    if (state.playerSpeed >= cfg.player.maxSpeed) return;
    const cost = getMoveSpeedUpgradeCost();
    if (state.gold < cost) return;

    state.gold -= cost;
    state.moveSpeedLevel += 1;
    state.playerSpeed = Math.min(
      cfg.player.maxSpeed,
      state.playerSpeed * cfg.player.speedMultiplier
    );
    state.moveSpeedBoughtThisWave = true;
    updateHud();
    updateWaveModal();
  });

  buyBulletSpeedBtn.addEventListener("click", function () {
    if (!state.waveBreak || state.bulletSpeedBoughtThisWave) return;
    const cost = getSpeedUpgradeCost();
    if (state.gold < cost) return;

    state.gold -= cost;
    state.speedLevel += 1;
    state.projectileSpeed *= cfg.projectile.speedMultiplier;
    state.bulletSpeedBoughtThisWave = true;
    updateHud();
    updateWaveModal();
  });

  buyHealthBtn.addEventListener("click", function () {
    if (!state.waveBreak) return;
    const cost = getHealthUpgradeCost();
    if (state.gold < cost) return;

    state.gold -= cost;
    state.healthLevel += 1;
    state.player.maxHp += 1;
    state.player.hp = Math.min(state.player.maxHp, state.player.hp + 1);
    updateHud();
    updateWaveModal();
  });

  buyArmorBtn.addEventListener("click", function () {
    if (!state.waveBreak) return;
    const cost = getArmorUpgradeCost();
    if (state.gold < cost) return;

    state.gold -= cost;
    state.armorLevel += 1;
    state.player.maxArmor += 1;
    updateHud();
    updateWaveModal();
  });

  buyBarrelBtn.addEventListener("click", function () {
    if (!state.waveBreak) return;
    const twin = cfg.weapons.twinBarrel;

    if (state.twinBarrelOwned) {
      equipBarrel("twin");
      return;
    }

    if (!spendRubies(twin.cost)) return;
    state.twinBarrelOwned = true;
    saveTwinBarrel(true);
    showGameToast(twin.name + " satın alındı ve kuşanıldı!");
    equipBarrel("twin");
  });

  buyTripleBarrelBtn.addEventListener("click", function () {
    if (!state.waveBreak) return;
    const triple = cfg.weapons.tripleBarrel;

    if (state.tripleBarrelOwned) {
      equipBarrel("triple");
      return;
    }

    if (!spendRubies(triple.cost)) return;
    state.tripleBarrelOwned = true;
    saveTripleBarrel(true);
    showGameToast(triple.name + " satın alındı ve kuşanıldı!");
    equipBarrel("triple");
  });

  buyMinigunBtn.addEventListener("click", function () {
    if (!state.waveBreak) return;
    const mg = cfg.weapons.minigun;

    if (state.minigunOwned) {
      equipWeapon("minigun");
      return;
    }

    if (!spendRubies(mg.cost)) return;
    state.minigunOwned = true;
    saveMinigun(true);
    showGameToast(mg.name + " satın alındı ve kuşanıldı!");
    equipWeapon("minigun");
  });

  minigunPackBtns.forEach(function (btn) {
    btn.addEventListener("click", function () {
      if (!state.waveBreak || !state.minigunOwned) return;
      const pack = cfg.weapons.minigun.ammoPacks[parseInt(btn.getAttribute("data-pack"), 10)];
      if (!pack || state.gold < pack.cost) return;
      state.gold -= pack.cost;
      state.minigunAmmo += pack.rounds;
      showGameToast("+" + pack.rounds + " minigun mermisi");
      updateHud();
      updateWaveModal();
    });
  });

  buyLaserBtn.addEventListener("click", function () {
    if (!state.waveBreak) return;
    const lg = cfg.weapons.laser;

    if (state.laserOwned) {
      equipWeapon("laser");
      return;
    }

    if (!spendRubies(lg.cost)) return;
    state.laserOwned = true;
    saveLaser(true);
    showGameToast(lg.name + " satın alındı ve kuşanıldı!");
    equipWeapon("laser");
  });

  buyGrenadeBtn.addEventListener("click", function () {
    if (!state.waveBreak || state.grenadeOwned) return;
    const gd = cfg.weapons.grenade;
    if (!spendRubies(gd.cost)) return;
    state.grenadeOwned = true;
    saveGrenade(true);
    showGameToast(gd.name + " açıldı — marketten bomba paketi alabilirsin");
    updateHud();
    updateWaveModal();
  });

  grenadePackBtns.forEach(function (btn) {
    btn.addEventListener("click", function () {
      if (!state.waveBreak || !state.grenadeOwned) return;
      const pack = cfg.weapons.grenade.packs[parseInt(btn.getAttribute("data-pack"), 10)];
      if (!pack || state.gold < pack.cost) return;
      state.gold -= pack.cost;
      state.grenadeStock += pack.count;
      showGameToast("+" + pack.count + " el bombası");
      updateHud();
      updateWaveModal();
    });
  });

  buyMineBtn.addEventListener("click", function () {
    if (!state.waveBreak || state.mineOwned) return;
    const md = cfg.weapons.mine;
    if (!spendRubies(md.cost)) return;
    state.mineOwned = true;
    saveMine(true);
    showGameToast(md.name + " açıldı — marketten mayın paketi alabilirsin");
    updateHud();
    updateWaveModal();
  });

  minePackBtns.forEach(function (btn) {
    btn.addEventListener("click", function () {
      if (!state.waveBreak || !state.mineOwned) return;
      const pack = cfg.weapons.mine.packs[parseInt(btn.getAttribute("data-pack"), 10)];
      if (!pack || state.gold < pack.cost) return;
      state.gold -= pack.cost;
      state.mineStock += pack.count;
      showGameToast("+" + pack.count + " mayın");
      updateHud();
      updateWaveModal();
    });
  });

  buyFreezeBtn.addEventListener("click", function () {
    if (!state.waveBreak || state.freezeBombOwned) return;
    const fd = cfg.weapons.freezeBomb;
    if (!spendRubies(fd.cost)) return;
    state.freezeBombOwned = true;
    saveFreezeBomb(true);
    showGameToast(fd.name + " açıldı — marketten bomba paketi alabilirsin");
    updateHud();
    updateWaveModal();
  });

  freezePackBtns.forEach(function (btn) {
    btn.addEventListener("click", function () {
      if (!state.waveBreak || !state.freezeBombOwned) return;
      const pack = cfg.weapons.freezeBomb.packs[parseInt(btn.getAttribute("data-pack"), 10)];
      if (!pack || state.gold < pack.cost) return;
      state.gold -= pack.cost;
      state.freezeBombStock += pack.count;
      showGameToast("+" + pack.count + " buz bombası");
      updateHud();
      updateWaveModal();
    });
  });

  buyRifleBtn.addEventListener("click", function () {
    if (!state.waveBreak) return;
    const rifle = cfg.weapons.rifle;

    if (state.rifleOwned) {
      equipWeapon("rifle");
      return;
    }

    if (!spendRubies(rifle.cost)) return;
    state.rifleOwned = true;
    saveRifle(true);
    showGameToast(rifle.name + " satın alındı ve kuşanıldı!");
    equipWeapon("rifle");
  });

  buyHealRateBtn.addEventListener("click", function () {
    if (!state.waveBreak) return;
    if (state.healRateLevel >= getHealRateMaxLevel()) return;
    const cost = getHealUpgradeCost(state.healRateLevel);
    if (state.gold < cost) return;

    state.gold -= cost;
    state.healRateLevel += 1;
    updateHud();
    updateWaveModal();
  });

  buyHealRadiusBtn.addEventListener("click", function () {
    if (!state.waveBreak) return;
    if (state.healRadiusLevel >= getHealRadiusMaxLevel()) return;
    const cost = getHealUpgradeCost(state.healRadiusLevel);
    if (state.gold < cost) return;

    state.gold -= cost;
    state.healRadiusLevel += 1;
    if (state.healCircle) {
      state.healCircle.radius = getHealRadius();
    }
    updateHud();
    updateWaveModal();
  });

  buyStonePickaxeBtn.addEventListener("click", function () {
    if (!state.waveBreak) return;
    if (state.pickaxe !== "tree") return;
    const tool = cfg.tools.stonePickaxe;
    if ((state.inventory.wood || 0) < tool.woodCost) return;
    if ((state.inventory.stone || 0) < tool.stoneCost) return;

    state.inventory.wood -= tool.woodCost;
    state.inventory.stone -= tool.stoneCost;
    state.pickaxe = "stone";
    savePickaxe("stone");
    applyPickaxeSkin("stone");
    renderInventory();
    showGameToast(tool.name + " satın alındı — kazma dönüştürüldü!");
    updateWaveModal();
  });

  retrySectionBtn.addEventListener("click", function () {
    retrySectionBtn.blur();
    restartSection();
  });

  restartAllBtn.addEventListener("click", function () {
    restartAllBtn.blur();
    resetAllUnlocks();
    restartAll();
  });

  waveReadyBtn.addEventListener("click", function () {
    if (state.waveBreak) {
      closeWaveModal();
    }
  });

  btnLoadoutEl.addEventListener("click", function () {
    setLoadoutPanelOpen(loadoutPanelEl.hidden);
  });

  loadoutWeaponBtns.forEach(function (btn) {
    btn.addEventListener("click", function () {
      if (!state.waveBreak) return;
      equipWeapon(btn.getAttribute("data-weapon"));
    });
  });

  loadoutBarrelBtns.forEach(function (btn) {
    btn.addEventListener("click", function () {
      if (!state.waveBreak) return;
      equipBarrel(btn.getAttribute("data-barrel"));
    });
  });

  marketTabButtons.forEach(function (btn, index) {
    btn.addEventListener("click", function () {
      setMarketTab(index);
    });
  });
  setMarketTab(0);

  state = createInitialState();
  takeCheckpoint();
  renderRubies();
  updateHud();
  rafId = requestAnimationFrame(loop);
})();

