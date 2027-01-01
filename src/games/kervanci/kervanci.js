"use strict";

(() => {
  const maps = window.KervanciMaps;
  const session = window.KervanciMapTest;
  const shared = window.KervanciTaifWorld;
  const desert = shared?.desert;
  const harvest = window.KervanciKaynak;
  const combat = window.KervanciSavasHesabi;
  const { world, settings, kinds, assetRoot, bag } = harvest;
  // Only generated regions use terrain, weather, herds and regional collisions.
  let mapTest = world.map === "rural" ? session : null;
  const { state, save } = window.KervanciSave;
  const { secondsPerHour } = window.KervanciIbadet.settings;
  let city = maps[world.map];
  const canvas = document.querySelector("canvas");
  const ctx = canvas.getContext("2d", { alpha: false });
  const dialog = document.getElementById("place-dialog");
  const workshopPanel = document.getElementById("workshop-panel");
  const skillsDialog = document.createElement("dialog");
  const commandDialog = document.getElementById("command-dialog");
  const gameMenu = document.getElementById("game-menu");
  const recipesDialog = document.getElementById("recipes-dialog");
  const improvementsDialog = document.getElementById("improvements-dialog");
  skillsDialog.id = "skills-dialog";
  skillsDialog.setAttribute("aria-label", "Yetenek ağacı");
  document.body.append(skillsDialog);
  const animalMarket = document.getElementById("animal-market");
  const binekler = window.KervanciMounts;
  const mountSlotsBar = document.getElementById("mount-slots-bar");
  const travelerDialog = document.getElementById("traveler-dialog");
  const bagDialog = document.getElementById("bag-dialog");
  const mountSlots = document.getElementById("mount-slots");
  const mountCapacity = document.getElementById("mount-capacity");
  const mountWaterStatus = document.getElementById("mount-water-status");
  const mountCaravanSpeed = document.getElementById("mount-caravan-speed");
  const homeActions = document.getElementById("home-actions");
  const homeStatus = document.getElementById("home-status");
  const homeRent = document.getElementById("home-rent");
  const homeRentDays = document.getElementById("home-rent-days");
  const homeFeedback = document.getElementById("home-feedback");
  const mosque = window.KervanciCami;
  const inn = window.KervanciHanci;
  const characterEditor = document.getElementById("character-editor");
  const characterSelect = document.getElementById("character-select");
  let selectedCharacter = "default";
  try {
    if ((world.character ?? localStorage.getItem("kervanci-character")) === "mustafa") selectedCharacter = "mustafa";
  } catch {}
  const characterEditorFrame = document.getElementById("character-editor-frame");
  const modalOpen = () => shared?.atlas?.open || animalMarket.open || session?.weatherPanel?.open || session?.atlas?.open || session?.panel?.open || commandDialog.open || travelerDialog.open || skillsDialog.open || recipesDialog.open || improvementsDialog.open || characterEditor.open || characterSelect.open || dialog.open || mosque.isOpen() || bag.open || inn.isOpen();
  const playerBusy = () => modalOpen() || changing || drinkStartedAt !== null;
  const prompt = document.getElementById("prompt");
  const keys = new Set();
  const movementKeys = ["KeyW", "KeyA", "KeyS", "KeyD", "ArrowUp", "ArrowLeft", "ArrowDown", "ArrowRight"];
  const sprintKeys = ["ShiftLeft", "ShiftRight"];
  const sprintMultiplier = 1.6;
  const player = { ...maps.taif.spawn, facing: 6, ...world.position,
    radius: session ? window.KervanciRegionConfig.terrain.playerRadius : 14, speed: 130 };
  const homeRecords = state.homes ||= {};
  const CARAVAN_REJOIN_DISTANCE = 50;
  const mounts = state.mounts ||= { donkey: false };
  binekler.prepare(mounts);
  let selectedMount = 0;
  const mountPanel = document.getElementById("mount-panel");
  const mountPicker = document.getElementById("mount-picker");
  const mountPortrait = document.getElementById("mount-portrait");
  const mountLoad = document.getElementById("mount-load");
  const caravanLoadTotal = document.getElementById("caravan-load-total");
  const cargoFeedback = document.getElementById("cargo-feedback");
  const cargoHint = cargoFeedback.textContent;
  let cargoFeedbackTimer;
  function showCargoFeedback(message, blocked = false) {
    clearTimeout(cargoFeedbackTimer);
    cargoFeedback.textContent = message;
    cargoFeedback.dataset.state = blocked ? "blocked" : "ready";
    cargoFeedbackTimer = setTimeout(resetCargoFeedback, 2800);
  }
  function resetCargoFeedback() {
    clearTimeout(cargoFeedbackTimer);
    cargoFeedback.textContent = cargoHint;
    delete cargoFeedback.dataset.state;
  }
  window.addEventListener("kervanci-cargo-feedback", event => {
    showCargoFeedback(event.detail.message, event.detail.blocked);
  });
  function selectMount(index) {
    selectedMount = index;
    mounts.list[index].inventory ||= Array(8).fill(null);
    mounts.inventory = mounts.list[index].inventory;
    document.getElementById("mount-title").textContent = "Binek " + (index + 1) + " · " + mountSpecies(mounts.list[index]).name;
    mountPanel.hidden = false;
    resetCargoFeedback();
    bagDialog.classList.add("with-mount");
    renderMountInventory();
    if (!bagDialog.open) bagDialog.showModal();
  }
  const mountSpecies = binekler.forMount;
  harvest.setMountCapacityResolver(inventory => {
    const mount = mounts.list.find(entry => entry?.inventory === inventory);
    return mount ? mountSpecies(mount).capacityGrams : 0;
  });
  function mountedTerrain(surface) {
    if (desert && !desert.areaAt(player.x).name) return "desert";
    if (surface) return binekler.terrainAt(surface);
    return window.KervanciTerrain.roadAt(city, player.x, player.y) ? "road" : null;
  }

  function ridingSpeed(species, surface, terrain = mountedTerrain(surface)) {
    return binekler.speed(species, binekler.periodAt(state.minute), terrain,
      caravanSpeedFactor * (surface?.speed ?? 1));
  }

  const riding = () => Number.isInteger(mounts.riding) && Boolean(mounts.list[mounts.riding]);
  const {
    mountView, mustafaMountView, riddenStride, beginRide, advanceRide, trailStride, bodyBob, riderSeat, mountTurnPose
  } = window.KervanciMountAnimation.create(assetRoot);
  const mountLegLayers = new Map();
  let hoofAudio = null;
  let lastHoofPhase = -1;
  const hoofVoices = new Set();

  function stopHooves() {
    for (const voice of hoofVoices) {
      voice.stop();
    }
    hoofVoices.clear();
    lastHoofPhase = -1;
  }

  function updateHooves() {
    if (!riding() || !walking || document.hidden) {
      stopHooves();
      return;
    }
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return;
    hoofAudio ||= new AudioContextClass();
    if (hoofAudio.state === "suspended") hoofAudio.resume().catch(() => {});
    const phase = Math.floor(riddenStride(mounts.list[mounts.riding]) / (Math.PI / 2)) % 4;
    if (phase === lastHoofPhase) return;
    lastHoofPhase = phase;
    const voice = hoofAudio.createOscillator();
    const gain = hoofAudio.createGain();
    const time = hoofAudio.currentTime;
    voice.type = "triangle";
    voice.frequency.setValueAtTime(phase % 2 ? 410 : 320, time);
    voice.frequency.exponentialRampToValueAtTime(85, time + .045);
    gain.gain.setValueAtTime(.001, time);
    gain.gain.exponentialRampToValueAtTime(.14, time + .003);
    gain.gain.exponentialRampToValueAtTime(.001, time + .065);
    voice.connect(gain);
    gain.connect(hoofAudio.destination);
    hoofVoices.add(voice);
    voice.onended = () => {
      hoofVoices.delete(voice);
      voice.disconnect();
      gain.disconnect();
    };
    voice.start(time);
    voice.stop(time + .07);
  }
  const caravanBaseSpacing = 102;
  function caravanSpacing() {
    const animalCount = mounts.list.filter(Boolean).length;
    const hasElephant = mounts.list.some(mount => mount?.type === "elephant");
    const baseSpacing = caravanBaseSpacing + (hasElephant ? 24 : 0);
    return animalCount > 3 ? baseSpacing / 2 : baseSpacing;
  }
  const caravanTrail = [];
  let joiningMustang = null;
  const mountRideButton = document.getElementById("mount-ride");
  function updateRideButton() {
    mountRideButton.textContent = riding() && mounts.riding === selectedMount ? "Binekten in" : "Bineğe bin";
  }
  function toggleRide(index) {
    if (special.active) return;
    if (!mounts.list[index] || changing || drinkStartedAt !== null) return;
    lasso.cancel();
    joiningMustang = null;
    moveOrder = null;
    sittingAt = standingAt = null;
    if (mounts.riding === index) {
      mounts.lastRidden = mounts.riding;
      mounts.riding = null;
    } else {
      mounts.riding = index;
      mounts.lastRidden = index;
      beginRide(mounts.list[index]);
    }
    renderMount();
    caravanTrail.length = 0;
    keys.clear();
    held = false;
    nextSwing = null;
    swingKind = null;
    swingEffectPending = false;
    meleeHitPending = false;
    walking = false;
    stopFootsteps();
    save();
    updateRideButton();
    bagDialog.close();
  }
  mountRideButton.addEventListener("click", () => toggleRide(selectedMount));
  window.addEventListener("kervanci-delivery", renderMount);
  function renderCaravanLoad() {
    const load = mounts.list.filter(Boolean).reduce((total, mount) => {
      total.used += harvest.stackWeight(mount.inventory || []);
      total.capacity += mountSpecies(mount).capacityGrams;
      return total;
    }, { used: harvest.weight(), capacity: settings.capacityGrams });
    const kg = grams => (grams / 1000).toLocaleString("tr-TR", { maximumFractionDigits: 2 });
    caravanLoadTotal.textContent = "Toplam: " + kg(load.used) + "/" + kg(load.capacity) + " kg";
    caravanLoadTotal.title = "Çanta ve tüm bineklerin toplam yükü";
  }
  function renderMount() {
    renderCaravanLoad();
    mountPicker.replaceChildren();
    mountPicker.hidden = !mounts.list.some(Boolean);
    mountSlotsBar.replaceChildren();
    mounts.list.forEach((mount, index) => {
      const slot = document.createElement("div");
      const species = mountSpecies(mount);
      slot.className = "mount-slot";
      slot.classList.toggle("is-ridden", Boolean(mount) && mounts.riding === index);
      slot.setAttribute("role", "button");
      slot.tabIndex = 0;
      slot.setAttribute("aria-label", mount ? "Binek " + (index + 1) + " · " + species.name : "Boş binek yuvası " + (index + 1));
      slot.title = mount ? species.name + " · Yük kapasitesi: " + species.capacityGrams / 1000 + " kg" : "Boş binek yuvası";
      if (mount) {
        const image = document.createElement("img");
        image.src = species.icon;
        image.alt = species.name;
        slot.append(image);
      }
      const label = document.createElement("span");
      if (!mount) {
        label.textContent = "Binek";
        slot.append(label);
      }
      if (mount) {
        const usedGrams = harvest.stackWeight(mount.inventory || []);
        const occupancy = document.createElement("div");
        occupancy.className = "mount-occupancy";
        occupancy.setAttribute("role", "meter");
        occupancy.setAttribute("aria-label", "Yük doluluğu");
        occupancy.setAttribute("aria-valuemin", "0");
        occupancy.setAttribute("aria-valuemax", String(species.capacityGrams));
        occupancy.setAttribute("aria-valuenow", String(Math.min(usedGrams, species.capacityGrams)));
        const fill = document.createElement("i");
        fill.style.width = Math.min(100, usedGrams / species.capacityGrams * 100) + "%";
        occupancy.title = (usedGrams / 1000).toLocaleString("tr-TR") + " / " + species.capacityGrams / 1000 + " kg";
        occupancy.append(fill);
        slot.append(occupancy);
        slot.title = occupancy.title;
      }
      slot.addEventListener("click", () => {
        if (!mount) return;
        selectMount(index);
      });
      if (mount) {
        const selector = document.createElement("button");
        selector.type = "button";
        const icon = document.createElement("img");
        icon.src = species.icon;
        icon.alt = "";
        icon.draggable = false;
        selector.dataset.mountIndex = index;
        selector.setAttribute("aria-pressed", String(!mountPanel.hidden && index === selectedMount));
        selector.append(icon, species.name + " " + (index + 1));
        selector.addEventListener("click", () => selectMount(index));
        selector.title = "Bu bineği seç veya yükü doğrudan buraya bırak.";
        cargoDropTarget(selector, source => {
          const inventory = mount.inventory;
          const from = dragStack(source);
          if (!from || source.mountIndex === index) return null;
          const matching = inventory.findIndex(stack => stack?.kind === from.kind &&
            !harvest.items[from.kind].liters && stack.count < harvest.settings.stack);
          const target = matching >= 0 ? matching : inventory.indexOf(null);
          return [inventory, target, species.capacityGrams];
        });
        mountPicker.append(selector);
      }
      mountSlotsBar.append(slot);
    });
  }
  function renderMountInventory() {
    updateRideButton();
    const mount = mounts.list[selectedMount];
    const species = mountSpecies(mount);
    const used = harvest.stackWeight(mounts.inventory);
    mountPortrait.src = species.icon;
    mountCapacity.textContent = "Yük · " + (used / 1000).toLocaleString("tr-TR") + " / " + species.capacityGrams / 1000 + " kg";
    mountLoad.max = species.capacityGrams;
    mountLoad.value = used;
    mountLoad.dataset.load = used >= species.capacityGrams * .9 ? "high" : used >= species.capacityGrams * .7 ? "medium" : "low";
    mountPicker.querySelectorAll("button").forEach(tab =>
      tab.setAttribute("aria-pressed", String(!mountPanel.hidden && Number(tab.dataset.mountIndex) === selectedMount)));
    const travelledHours = mount?.travelSinceWater || 0;
    const remainingHours = Math.max(0, species.waterHours - travelledHours);
    const remainingRealMinutes = remainingHours * secondsPerHour / (60 * (session?.climate.clockRate ?? 1));
    const waterState = travelledHours >= species.waterHours ? "Kritik · Su gerekli" : travelledHours >= species.waterHours * caravanWaterWarning ? "Azalan" : "Yeterli";
    const percentage = binekler.waterPercent(mount);
    const heading = document.createElement("div");
    heading.className = "mount-water-heading";
    const waterLabel = document.createElement("span");
    waterLabel.textContent = "Su durumu · " + waterState + " · %" + Math.round(percentage);
    const speedLabel = document.createElement("strong");
    const format = value => value.toLocaleString("tr-TR", { maximumFractionDigits: 2 });
    const slowdown = Math.round((1 - binekler.waterSpeedFactor(travelledHours, species)) * 100);
    const surface = mapTest?.environment.surface(player.x, player.y, mount.type);
    speedLabel.textContent = "Binek hızı " + format(ridingSpeed(species, surface)) + "×";
    const animals = mounts.list.filter(Boolean);
    const average = animals.reduce((sum, entry) => sum + ridingSpeed(mountSpecies(entry), surface), 0) / animals.length;
    const water = caravanWaterTotals();
    mountCaravanSpeed.textContent = "Kervan suyu " + format(water.current) + " / " + format(water.capacity) +
      " L · Ortalama hız " + format(average) + "×";
    heading.append(waterLabel, speedLabel);
    const agilityLabel = document.createElement("small");
    agilityLabel.textContent = "Çeviklik · " + species.agility;
    const bar = document.createElement("progress");
    bar.max = 100;
    bar.value = percentage;
    bar.setAttribute("aria-label", "Susamaya kalan su seviyesi");
    mountWaterStatus.dataset.water = percentage <= 0 ? "critical" : percentage <= 20 ? "low" : "good";
    const details = document.createElement("small");
    details.textContent = "Susamaya kalan " + format(remainingRealMinutes) +
      " dk yol · Tüketim " + species.waterLiters + " L / " + species.waterHours + " oyun saati" +
      (slowdown ? " · Bu hayvanın kervan hızına etkisi −%" + slowdown : "");
    const waterActions = document.createElement("div");
    waterActions.className = "mount-water-actions";
    const giveOne = document.createElement("button");
    giveOne.type = "button";
    giveOne.textContent = "1 L su ver";
    giveOne.disabled = caravanWaterLiters() < 1 || travelledHours <= 0;
    giveOne.addEventListener("click", () => giveMountWater(1));
    const giveFull = document.createElement("button");
    giveFull.type = "button";
    giveFull.textContent = "Tam su ver";
    giveFull.disabled = caravanWaterLiters() <= 0 || travelledHours <= 0;
    giveFull.addEventListener("click", () => giveMountWater(species.waterLiters));
    waterActions.append(giveOne, giveFull);
    mountWaterStatus.replaceChildren(heading, agilityLabel, bar, details, waterActions);
    mountSlots.replaceChildren();
    mounts.inventory.forEach((stack, index) => {
      const slot = document.createElement("button");
      slot.type = "button";
      slot.className = "mount-item-slot";
      slot.draggable = Boolean(stack);
      if (stack) {
        const item = harvest.items[stack.kind];
        slot.dataset.toolIcon = item.tool || "";
        const weapon = harvest.items[stack.kind]?.tool === "bow" ? "bow" : stack.kind;
        slot.dataset.weaponIcon = ["sword", "bow", "spear"].includes(weapon) ? weapon : "";
        const image = document.createElement("img");
        image.src = assetRoot + item.icon;
        image.alt = "";
        image.draggable = false;
        const count = document.createElement("span");
        count.textContent = item.liters ? format(stack.waterLiters || 0) + "/" + item.liters + " L" : stack.count;
        slot.append(image, count);
      }
      slot.title = harvest.stackTooltip(stack);
      slot.addEventListener("click", () => {
        mountSlots.querySelector(".is-inspected")?.classList.remove("is-inspected");
        slot.classList.toggle("is-inspected", Boolean(stack));
      });
      slot.setAttribute("aria-label", (index + 1) + ". binek yuvası · " + slot.title);
      slot.addEventListener("dragstart", event => {
        if (!stack) return event.preventDefault();
        event.dataTransfer.setData("text/plain", "Kervancı");
        event.dataTransfer.effectAllowed = "move";
        slot.classList.add("is-dragging");
        mountDrag = { group: "mount", mountIndex: selectedMount, index, half: event.shiftKey };
      });
      slot.addEventListener("dragend", () => {
        slot.classList.remove("is-dragging");
        mountDrag = null;
      });
      cargoDropTarget(slot, () => [mounts.inventory, index, species.capacityGrams]);
      mountSlots.append(slot);
    });
  }
  const market = window.KervanciAnimalMarket.create({
    state, stackWeight: harvest.stackWeight,
    ride(index) {
      toggleRide(index);
      storePosition();
    },
    traded(soldIndex) {
      if (soldIndex === selectedMount) {
        mounts.inventory = Array(8).fill(null);
        mountPanel.hidden = true;
        bagDialog.classList.remove("with-mount");
      }
      travelWithCaravan();
      renderMount();
      storePosition();
      document.getElementById("dirhem").textContent = state.dirhem + " dirhem";
    }
  });

  let bagDrag = null;
  let mountDrag = null;
  window.addEventListener("kervanci-inventory-drag", event => { bagDrag = event.detail; });
  window.addEventListener("kervanci-inventory-drag-end", () => { bagDrag = null; });
  const mountCargo = source => mounts.list[source.mountIndex]?.inventory;
  const dragStack = source => source.group === "mount" ? mountCargo(source)?.[source.index] : harvest.getStack(source);
  function cargoDrop(target, event, destination, commit) {
    const source = mountDrag || bagDrag;
    if (!source) return;
    event.preventDefault();
    const stack = dragStack(source);
    const half = source.half || event.shiftKey;
    const plan = destination && harvest.mountTransferPlan(source, destination[0], destination[1],
      half, destination[2], mountCargo(source));
    if (!commit) {
      event.dataTransfer.dropEffect = "move";
      target.dataset.dropState = plan ? "ready" : "blocked";
      return;
    }
    delete target.dataset.dropState;
    const moved = plan && harvest.transferMount(source, destination[0], destination[1], half, destination[2], mountCargo(source));
    if (moved) {
      renderMount();
      renderMountInventory();
      showCargoFeedback(plan.amount + " adet " + harvest.items[stack.kind].name + " taşındı.");
    } else {
      showCargoFeedback("Aktarılamadı. Yuvayı, miktarı ve taşıma sınırını kontrol et.", true);
    }
    mountDrag = null;
    harvest.clearInventoryDrag();
    bagDialog.querySelector(".is-dragging")?.classList.remove("is-dragging");
  }
  function cargoDropTarget(target, getDestination) {
    for (const type of ["dragover", "drop"]) target.addEventListener(type, event => {
      const source = mountDrag || bagDrag;
      if (source) cargoDrop(target, event, getDestination(source), type === "drop");
    });
    target.addEventListener("dragleave", () => { delete target.dataset.dropState; });
  }
  for (const type of ["dragover", "drop"]) bagDialog.addEventListener(type, event => {
    const target = event.target.closest(".item-slot[data-inventory-group]");
    if (!mountDrag || !target) return;
    const entry = { group: target.dataset.inventoryGroup, index: Number(target.dataset.inventoryIndex) };
    cargoDrop(target, event, [mountCargo(mountDrag), entry, 0], type === "drop");
    if (type === "drop") event.stopPropagation();
  }, true);
  const gameTime = () => (state.day - 1) * 1440 + state.minute;
  function homeRecord(home) {
    const listedOwner = home.description.match(/Sahibi: ([^·]+)/)?.[1]?.trim();
    const record = homeRecords[home.id] ||= { owner: listedOwner === "Taif Belediyesi" ? null : listedOwner || null, endsAt: null };
    if (record.endsAt !== null && record.endsAt <= gameTime()) {
      record.owner = null;
      record.endsAt = null;
      save();
    }
    return record;
  }
  function renderHome(home) {
    const record = homeRecord(home);
    const occupied = Boolean(record.owner);
    const remainingDays = record.endsAt === null ? 0 : Math.max(0, Math.ceil((record.endsAt - gameTime()) / 1440));
    const realMinutes = remainingDays * 24 * 5;
    const realText = realMinutes >= 1440 ? (realMinutes / 1440) + " gerçek gün" : (realMinutes / 60) + " gerçek saat";
    homeStatus.textContent = (occupied ? "Dolu · Sahibi: " + record.owner : "Boş · Sahibi: yok") +
      (record.endsAt === null ? "" : " · Kalan: " + remainingDays + " oyun günü / " + realText) +
      " · Kira: " + home.rent + " dirhem/gün";
    homeRent.hidden = occupied;
    homeRentDays.hidden = occupied;
    const selectedDays = Number(homeRentDays.value);
    const selectedMinutes = selectedDays * 24 * 5;
    const selectedReal = selectedMinutes >= 1440 ? (selectedMinutes / 1440) + " gerçek gün" : (selectedMinutes / 60) + " gerçek saat";
    homeRent.textContent = home.rent * selectedDays + " dirhem ile " + selectedDays + " oyun günü kirala (" + selectedReal + ")";
    homeBuy.textContent = home.price + " dirhem ile satın al";
    homeFeedback.textContent = "";
  }
  function rentHome(home) {
    const days = Number(homeRentDays.value);
    const record = homeRecord(home);
    if (record.owner || state.dirhem < home.rent) { homeFeedback.textContent = "Yeterli dirhemin yok."; return; }
    state.dirhem -= home.rent * days; record.owner = "Oyuncu"; record.endsAt = gameTime() + days * 1440;
    save(); renderHome(home); document.getElementById("dirhem").textContent = state.dirhem + " dirhem";
  }
  const {
    poses, walkFrames, walkFps, runFps, drinkClip, createActionClips, createEquipment,
    eastWalkGrips, westWalkGrips, walkArmSteps, walkBodyBob, runArmSteps, runBodyBob, rightArms, heldItemPose
  } = window.KervanciAnimation;
  const sprites = Object.fromEntries(["a", "b", "c", "d", "e"].map(letter => {
    const image = new Image();
    image.src = "../../../assets/image/kahraman/kah01" + letter + ".png";
    return [letter, image];
  }));
  const footsteps = new Audio("../../../assets/sounds/walk_cimen.mp3");
  footsteps.loop = true;
  footsteps.volume = .32;
  let footstepsActive = false;
  const walkSheets = Object.fromEntries(Object.keys(sprites).map(letter => {
    const image = new Image();
    image.src = "../../../assets/image/kahraman/kah01-walk-" + (letter === "c" ? "east" : letter) + ".png";
    return [letter, image];
  }));
  const runSheets = Object.fromEntries(["a", "b", "d", "e"].map(letter => {
    const image = new Image();
    image.src = "../../../assets/image/kahraman/kah01-run-" + letter + ".png";
    return [letter, image];
  }));
  let gaitFrame = 0;
  const southWalk = new Image();
  southWalk.src = "../../../assets/image/kahraman/kah-x2/kah-x2-walk-front.png";
  const eastWalk = new Image();
  eastWalk.src = "../../../assets/image/kahraman/kah-x2/kah-x2-walk-east.png";
  const northWalk = new Image();
  northWalk.src = "../../../assets/image/kahraman/kah-x2/kah-x2-walk-north.png";
  const southeastWalk = new Image();
  southeastWalk.src = "../../../assets/image/kahraman/kah-x2/kah-x2-walk-south-east.png?v=2";
  const northeastWalk = new Image();
  northeastWalk.src = "../../../assets/image/kahraman/kah-x2/kah-x2-walk-north-east.png?v=4";
  const mustafaScale = 2;
  const mustafaSideWalk = { sheet: eastWalk, width: 184,
    grips: [[-7, 2], [-4, 2], [0, 2], [11, 0], [12, -1], [10, 1], [6, 0], [12, -1]] };
  const mustafaSoutheastWalk = { sheet: southeastWalk, width: 144,
    grips: [[-8, 2], [-7, 3], [-6, 3], [-4, 1], [-2, -1], [-2, 1], [-4, 2], [-7, 2]] };
  const mustafaNortheastWalk = { sheet: northeastWalk, width: 144,
    grips: [[9.2, -.4], [7.7, 1.7], [4.9, 3], [2.25, 2.6], [1.1, 2.25], [2.25, 2.6], [4.9, 3], [7.7, 1]] };
  const mustafaWalks = {
    0: mustafaSideWalk,
    1: mustafaSoutheastWalk,
    2: { sheet: southWalk, width: 104,
      grips: [[-8, 0], [-8, 1], [-8, 0], [-8, -1], [-8, -2], [-8, -1], [-8, 0], [-8, 1]] },
    3: { ...mustafaSoutheastWalk, flip: true },
    4: { ...mustafaSideWalk, flip: true },
    5: { ...mustafaNortheastWalk, flip: true },
    6: { sheet: northWalk, width: 112,
      grips: [[6, -6], [6, -6], [8, 1], [8, 3], [8, 3], [8, 4], [7, -3], [6, -6]] },
    7: mustafaNortheastWalk
  };
  function loadMustafaIdle(file, handX, handY) {
    const image = new Image();
    image.src = "../../../assets/image/kahraman/kah-x2/mustafa-idle-" + file;
    return { image, handX, handY };
  }
  const mustafaIdles = {
    a: loadMustafaIdle("front.png?v=3", -6, 2.2),
    b: loadMustafaIdle("south-east.png", -5.1, 2.5),
    c: loadMustafaIdle("east.png", 1.3, 2.8),
    d: loadMustafaIdle("north-east.png", 4.7, 2.6),
    e: loadMustafaIdle("north.png", 6.2, 2.4)
  };
  const spearIdleSheet = new Image();
  spearIdleSheet.src = "../../../assets/image/kahraman/kah-x2/kahraman-durus-mizrak.png";
  // Source bounds and body centers in clockwise game-facing order from east.
  const spearIdleCells = [
    [1051, 0, 110, 430, 1091], [1486, 0, 108, 430, 1532],
    [157, 442, 124, 426, 222], [604, 442, 114, 426, 665],
    [1051, 442, 106, 426, 1090], [1476, 442, 123, 426, 1534],
    [167, 0, 122, 430, 222], [608, 0, 120, 430, 657]
  ];
  function drawSpearIdle(facing) {
    const [x, y, width, height, center] = spearIdleCells[facing];
    const scale = 48 / 360;
    ctx.drawImage(spearIdleSheet, x, y, width, height,
      (x - center) * scale, 24 - 414 * scale,
      width * scale, height * scale);
  }
  // Direction order follows the game's east-to-northeast facing indices.
  const spearThrowSheets = ["dogu", "Guneydoğu", "guney", "guneybati",
    "bati", "kuzeybati", "kuzey", "kuzeydogu"].map(direction => {
    const image = new Image();
    image.src = "../../../assets/image/kahraman/kah-x2/mizrak_atis/frames/mizrak_at_" + direction + ".png";
    return image;
  });
  const bowShotSheets = ["dogu", "guneydogu", "guney", "guneybati",
    "bati", "kuzeybati", "kuzey", "kuzeydogu"].map(direction => {
    const image = new Image();
    image.src = "../../../assets/image/kahraman/kah-x2/ok_atis/frames/" + direction + ".png" +
      (direction === "dogu" || direction === "bati" ? "?v=3" : "");
    return image;
  });
  function drawBowShot(facing, frame) {
    const sheet = bowShotSheets[facing];
    if (!sheet?.naturalWidth) return false;
    const scale = 48 / 360;
    const widthScale = facing === 1 || facing === 3 ? .84 : 1;
    ctx.save();
    ctx.scale(widthScale, 1);
    ctx.drawImage(sheet, frame * 444, 0, 444, 444,
      -222 * scale, 24 - 420 * scale, 444 * scale, 444 * scale);
    ctx.restore();
    return true;
  }
  const SPEAR_RELEASE_DELAY = 0.08;
  const SPEAR_THROW_RECOVERY_MS = 430;
  // Palm positions in frame 5 of each 444px throw strip, in facing order.
  const spearReleaseHands = [[251, 124], [296, 161], [165, 122], [148, 158],
    [190, 135], [127, 100], [275, 96], [317, 108]];
  function spearReleasePoint(facing) {
    if (selectedCharacter !== "mustafa" || !spearThrowSheets[facing]?.naturalWidth) {
      return { x: player.x, y: player.y - 10 };
    }
    const [handX, handY] = spearReleaseHands[facing];
    const scale = (48 / 360) * mustafaScale;
    return {
      x: player.x + (handX - 222) * scale,
      y: player.y + 24 * (1 - mustafaScale) + (24 - 420 * (48 / 360) + handY * (48 / 360)) * mustafaScale
    };
  }
  let spearThrowPose = null;
  function drawSpearThrow(facing, frame) {
    const sheet = spearThrowSheets[facing];
    if (!sheet?.naturalWidth) return false;
    const scale = 48 / 360;
    ctx.drawImage(sheet, frame * 444, 0, 444, 444,
      -222 * scale, 24 - 420 * scale, 444 * scale, 444 * scale);
    return true;
  }
  // Lowered carry uses a shorter displayed shaft and grips near its butt.
  function drawCarriedSpear(x, y, facing, step = 0) {
    if (facing === 0 || facing === 4) {
      const angle = (facing === 0 ? 0 : Math.PI) + Math.sin(step * Math.PI / 4) * .035;
      const tool = { ...equipment.spear, mustafaHeight: 28, grip: [14, 82] };
      drawHeldItem(tool, x, y, angle, facing);
      return;
    }
    const side = Math.sign(x) || (facing === 1 || facing === 3 || facing === 4 ? 1 : -1);
    const angle = Math.PI / 2 - side * (.22 + Math.sin(step * Math.PI / 4) * .035);
    const tool = { ...equipment.spear, mustafaHeight: 28, grip: [14, 122] };
    drawHeldItem(tool, x, y, angle, facing);
  }
  let mustafaWalkDistance = 0;
  let walking = false;
  let running = false;
  const armLayers = new Map();
  const actionClips = createActionClips(settings, {
    chopArc, swordArc, strikeEnemy, looseArrow, thrustEnemy,
    swordRelease: () => playOneShot(swordWhoosh),
    spearRelease: () => playOneShot(spearThrust)
  });
  if (desert) actionClips.axe.map = "d1";
  let drinkSipPlayed = false;
  const meleeReach = { knife: 20, axe: 35, sword: 46, spear: 58 };
  const swordHalfArc = Math.PI / 4;
  const arrows = [];
  const arrowDrops = window.KervanciArrowDrops.create();
  const bowTrajectory = window.KervanciBowTrajectory;
  const arrowImpacts = [];
  let bowCharge = null;
  let spearCharge = null;
  const SPEAR_CHARGE_MS = 2000;
  const swingCooldown = kind => harvest.combatTime(kind, actionClips[kind]?.cooldown ?? 0);
  const PICK_CHARGE_MS = 5000;
  let pickCharge = null;
  const thrownSpears = shared ? (world.spears ||= []) : [];
  const MIN_ARROW_SPEED = 100;
  const MAX_ARROW_SPEED = 2000;
  const ARROW_SPEED_STEP = 5;
  const MIN_BOW_COOLDOWN = 100;
  const MAX_BOW_COOLDOWN = 2000;
  const BOW_COOLDOWN_STEP = 20;
  const cooldownHud = document.getElementById("bow-cooldown");
  const cooldownValue = cooldownHud.querySelector("strong");
  let cooldownRepeatAt = 0;
  let arrowSpeed = 420;
  let speedRepeatAt = 0;
  const speedHud = document.getElementById("bow-speed");
  const speedValue = speedHud.querySelector("strong");
  let arrowRange = 355;
  let showBowRange = false;
  const rangeHud = document.getElementById("bow-range");
  const rangeValue = rangeHud.querySelector("strong");
  const arcHud = document.getElementById("bow-arc");
  const arcValue = arcHud.querySelector("strong");
  const arcHint = arcHud.querySelector("small");
  rangeValue.textContent = arrowRange;
  const arrowLength = 23;
  const swordWhoosh = oneShotSound("kilic_savurma", .55);
  const banditWhoosh = oneShotSound("kilic_savurma", .48);
  const banditHit = oneShotSound("kilic_isabet", .58);
  const spearThrust = oneShotSound("mizrak_saplama", .54);
  const spearImpact = oneShotSound("mizrak_isabet", .58);
  const bowRelease = oneShotSound("yay_atis", .5);
  const arrowImpact = oneShotSound("ok_isabet", .55);
  const rainFallSound = oneShotSound("kilic_savurma", .32);
  rainFallSound.playbackRate = 1.35;
  const rainImpactSound = oneShotSound("ok_isabet", .42);
  const swordImpact = oneShotSound("kilic_isabet", .6);
  const playerDamage = oneShotSound("karakter_hasar", .58);
  const dirhemPickup = oneShotSound("dirhem_toplama", .46);
  const woodCraft = oneShotSound("ahsap_isleme", .53);
  const sandBurst = oneShotSound("kum_dagilma", .52);
  const drinkSip = oneShotSound("su_yudum", .5);
  const equipment = createEquipment(drawBow);
  actionClips.knife = { ...actionClips.sword, cooldown: 400 };
  for (const [kind, item] of Object.entries(harvest.items)) {
    if (item.weapon === "knife") {
      equipment[kind] = { height: 28, mustafaHeight: 19, normalized: true, grip: [.5, .77], axis: [.35, -.7], mirror: 1, mirrorWest: -1 };
    }
    if (item.marketGroup === "sword") {
      equipment[kind] = { ...equipment.sword, normalized: true, grip: [.5, .18], axis: [0, 1] };
    }
    if (!item.tool || kind === item.tool) continue;
    actionClips[kind] = actionClips[item.tool];
    equipment[kind] = { ...equipment[item.tool] };
  }
  for (const [kind, tool] of Object.entries(equipment)) {
    if (tool.draw) continue;
    tool.image = new Image();
    tool.image.src = assetRoot + harvest.items[kind].icon;
  }
  const resourceArt = Object.fromEntries(Object.entries(kinds).map(([kind, def]) => {
    const image = new Image();
    image.src = assetRoot + def.image;
    const stump = def.stump ? new Image() : null;
    if (stump) stump.src = assetRoot + def.stump;
    const sound = def.sound ? new Audio("../../../assets/sounds/kaynak/" + def.sound) : null;
    return [kind, { image, stump, sound }];
  }));
  const { gate, gateTowers, westTowers } = maps.taif;
  const citySolids = desert ? [...city.walls, ...city.places] :
    [...maps.taif.walls, ...gateTowers, ...westTowers, ...maps.taif.places];
  const solidBoxes = () => (desert || world.map === "taif") ? citySolids : city.places;
  for (const node of world.nodes) bowTrajectory.setResourceHeight(node, harvest.treeTiers.get(node));
  for (const map of Object.values(maps)) {
    for (const wall of map.walls) bowTrajectory.setObstacleHeight(wall, "wall");
    for (const place of map.places) {
      const type = place.id === "well" ? "well" : place.id === "animals" ? "fence" : "building";
      bowTrajectory.setObstacleHeight(place, type);
    }
  }
  for (const tower of [...gateTowers, ...westTowers]) bowTrajectory.setObstacleHeight(tower, "wall");
  const clamp = (value, max) => Math.max(0, Math.min(max, value));
  const screen = window.KervanciScreen;
  const camera = { x: 0, y: 0 };
  const graphics = window.KervanciGrafik;
  function resizeView(keepCamera = false) {
    const rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const view = screen.viewport(rect.width, rect.height, city, graphics.density(rect.width, rect.height, window.devicePixelRatio));
    if (canvas.width !== view.pixelsX) canvas.width = view.pixelsX;
    if (canvas.height !== view.pixelsY) canvas.height = view.pixelsY;
    camera.width = view.width;
    camera.height = view.height;
    camera.zoom = view.zoom;
    if (keepCamera !== true) screen.follow(camera, city, player);
    if (pointer) pointer = screen.pointerPosition(camera, rect, lastAim);
  }
  let nearby = null;
  let changing = false;
  let held = false;
  let mining = null;
  const miningRewards = [];
  const nearbyFindRewards = [];
  let nextSwing = null;
  const sittingAnimation = window.KervanciOturma;
  let sittingAt = null;
  let standingAt = null;
  let moveOrder = null;
  let lock = null;
  let lockedSwing = null;
  let drinkStartedAt = null;
  let queuedKind = null;
  let swungAt = -Infinity;
  let swingTreeTarget = null;
  let lastChop = null;
  let lastPickHit = null;
  let swingKind = null;
  let swingItem = null;
  let pickStrike = false;
  let swingAngle = null;
  let aimTarget = null;
  let swingFacing = 0;
  let swingEffectPending = false;
  let meleeHitPending = false;
  let pointer = null;
  let lastAim = null;
  let previousMapSave = 0;
  let noticeUntil = 0;
  const hitTimes = new WeakMap();
  const floors = new Map();
  const taifArt = window.KervanciTaifArt;
  let townFloor;
  async function requestTownFloor() {
    if (!taifArt || townFloor) return;
    townFloor = new Image();
    townFloor.decoding = "async";
    townFloor.fetchPriority = "high";
    townFloor.src = assetRoot + "bina/taif-zemin.webp";
    try {
      await townFloor.decode();
    } catch {
      return loadBuildings("taif", maps.taif);
    }
    if (townFloor.naturalWidth !== maps.taif.width || townFloor.naturalHeight !== maps.taif.height) {
      return loadBuildings("taif", maps.taif);
    }
    // Prepare the decoded texture outside the frame loop, including on first arrival.
    if (window.createImageBitmap) townFloor = await createImageBitmap(townFloor).catch(() => townFloor);
    taifArt.prepare(maps.taif);
    floors.set("taif", townFloor);
  }
  const buildingImages = new Map();
  const fieldTentImage = new Image();
  fieldTentImage.src = assetRoot + "MAP/t1-uretim_cadiri_sprite.png";
  function currentFieldTent() {
    return window.KervanciUretimCadiri?.placeFor(world, shared ? null : window.KervanciKirsal?.id) || null;
  }
  function loadBuildings(mapId, map) {
    for (const place of map.places) {
      if (!place.image) continue;
      const image = new Image();
      image.addEventListener("load", () => floors.delete(mapId));
      buildingImages.set(place, image);
      image.src = assetRoot + place.image;
    }
  }
  for (const [mapId, map] of Object.entries(maps)) {
    if (!map.drawGround && (mapId !== "taif" || !taifArt)) loadBuildings(mapId, map);
  }
  if (world.map === "taif" || desert) requestTownFloor();
  desert?.load(assetRoot);
  const fade = document.getElementById("map-fade");
  const notice = document.getElementById("harvest-notice");
  const dirhemLabel = document.getElementById("dirhem");
  const dirhemDrops = world.dirhemDrops ||= [];
  const loot = window.KervanciLoot;
  if (loot.prune(dirhemDrops, Date.now())) save();
  const hasTrees = () => world.map === "rural" || world.map === "d1";
  const resources = () => hasTrees() ? world.nodes : [];
  const resourceIndex = () => mapTest?.index ?? city.landscape?.nodeIndex ?? city.nodeIndex;
  const nearbyResources = index => index?.query(player.x - 110, player.y - 110,
    player.x + 110, player.y + 110) ?? resources();
  let terrainPlan, habitat, enemyHome, banditHome, enemy, bandit, traveler, fox, pars, lion, deer, localHerd;
  const deerAnimation = window.KervanciDeerAnimation;
  const deerSprites = { idle: new Image(), walk: new Image(), run: new Image() };
  for (const [pose, sprite] of Object.entries(deerSprites)) {
    sprite.src = assetRoot + "hayvan/geyik1/deer_" + pose + "_v2.png";
  }
  for (const weapon of Object.keys(deerAnimation.fallClips)) {
    const sprite = deerSprites[weapon] = new Image();
    sprite.src = assetRoot + "hayvan/geyik1/deer_fall_" + weapon + ".png";
  }
  const deerRadius = 12;
  const foxSprites = { idle: new Image(), walk: new Image(), run: new Image(), fall: new Image() };
  for (const [pose, file] of Object.entries({ idle: "tilki-durus-8yon.png", walk: "tilki-yuruyus-8yon.png", run: "tilki-kosu-8yon.png", fall: "tilki-ok-dusus-8yon.png" })) {
    foxSprites[pose].src = assetRoot + "hayvan/tilki/" + file;
  }
  const parsSprites = { idle: new Image(), walk: new Image(), run: new Image(), attack: new Image(), fall: new Image() };
  for (const [pose, file] of Object.entries({ idle: "pars-durus-8yon.png", walk: "pars-yuruyus-8yon.png", run: "pars-kosu-8yon.png", attack: "pars-saldiri-8yon.png", fall: "pars-dusme-8yon.png" })) {
    parsSprites[pose].src = assetRoot + "hayvan/pars/" + file;
  }
  function obstaclesAlongWildlife(x, y, endX, endY) {
      const dx = endX - x, dy = endY - y, length2 = dx * dx + dy * dy;
      // A big cat may jump over ore but never through the outcrop behind it.
      if (city.landscape?.crosses({x,y}, {x:endX,y:endY})) return [{ height: Infinity }];
      return resources().filter(active).map(node => {
        const t = length2 ? Math.max(0, Math.min(1, ((node.x - x) * dx + (node.y - y) * dy) / length2)) : 0;
        return { x: node.x, y: node.y, radius: radius(node), height: node.height ?? 70, t };
      }).filter(node => Math.hypot(node.x - x - dx * node.t, node.y - y - dy * node.t) <= node.radius + 14)
        .sort((a, b) => a.t - b.t);
  }
  const lionSprites = { idle: new Image(), walk: new Image(), run: new Image(), attack: new Image(), fall: new Image() };
  for (const [pose, file] of Object.entries({ idle: "yuruyus", walk: "yuruyus", run: "kosu", attack: "saldiri", fall: "dusme" })) {
    lionSprites[pose].src = assetRoot + "hayvan/aslan/aslan-" + file + "-8yon.png";
  }
  const deerBody = { height: 19, radiusX: 17, radiusY: 20 };
  const enemyStats = { hp: 3, speed: 94, sight: 156, leash: 260, reach: 37, windup: 420, recover: 1100, damage: 5, reward: 3 };
  const deathFx = { duration: 560, collapse: 240, coinRelease: 165, coinFlight: 240 };
  const sandColors = ["#885739", "#b67b51", "#d9ac72", "#e8c590"];
  let playerHitAt = -Infinity;
  const banditStats = { ...enemyStats, hp: 4, speed: 108, sight: 190, damage: 7, windup: 520 };
  const banditSwingTail = 230;
  const banditHeight = 72;
  const travelerCamel = { type: "camel" };
  const travelerMarket = window.KervanciTrade.mount({
    dialog: travelerDialog, harvest, state, save, getCargo: craftingCargo,
    onTrade() {
      dirhemLabel.textContent = state.dirhem + " dirhem";
      renderMount();
    }
  });
  const travelerNearby = () => {
    if (mapTest || world.map !== "rural") return false;
    return traveler.members().some(member => member.opacity >= .15 &&
      Math.hypot(member.x - player.x, member.y - player.y) <= 160);
  };
  function openTravelerMarket() {
    keys.clear();
    held = false;
    nextSwing = null;
    travelerMarket.open();
  }
  // Shoulder, hand and arm outline in normalized sprite coordinates.
  const banditArms = [
    [[.83,.37,.90,.65, [[.77,.34],[1,.35],[1,.70],[.81,.72],[.81,.51]]],
     [.17,.37,.09,.65, [[.23,.34],[0,.35],[0,.70],[.18,.72],[.19,.51]]]],
    [[.78,.39,.91,.67, [[.72,.35],[.87,.34],[.96,.54],[1,.71],[.83,.73],[.79,.57],[.65,.48]]],
     [.18,.38,.13,.60, [[.15,.35],[.26,.35],[.23,.50],[.21,.65],[.06,.65],[0,.46]]]],
    [[.32,.39,.40,.67, [[.09,.36],[.38,.34],[.53,.40],[.47,.53],[.52,.62],[.52,.73],[.29,.73],[.14,.60],[0,.54]]]],
    [[.21,.38,.15,.67, [[.16,.35],[.30,.35],[.29,.51],[.22,.60],[.27,.71],[.05,.72],[0,.46]]],
     [.85,.36,.93,.61, [[.79,.33],[.93,.33],[1,.64],[.90,.66],[.85,.55]]]],
    [[.18,.37,.09,.67, [[.10,.35],[.25,.35],[.23,.49],[.17,.57],[.18,.72],[0,.72],[0,.45]]],
     [.82,.37,.91,.67, [[.75,.35],[.90,.35],[1,.45],[1,.72],[.82,.72],[.83,.57],[.77,.49]]]],
    [[.16,.36,.08,.60, [[.14,.33],[.25,.34],[.22,.46],[.16,.54],[.15,.64],[0,.65],[0,.51]]],
     [.79,.39,.83,.66, [[.71,.34],[.90,.36],[1,.48],[.96,.64],[.89,.72],[.74,.72],[.74,.57],[.66,.49]]]],
    [null, [.72,.40,.61,.68, [[.61,.34],[.86,.34],[.98,.43],[.92,.56],[.80,.60],[.72,.73],[.48,.73],[.49,.63],[.58,.55],[.51,.45]]]],
    [[.87,.37,.86,.61, [[.80,.33],[.94,.34],[1,.45],[.94,.62],[.80,.65],[.81,.51]]],
     [.23,.40,.09,.67, [[.16,.35],[.30,.35],[.35,.43],[.28,.53],[.18,.60],[.17,.72],[0,.72],[0,.62],[.07,.51]]]]
  ];
  const banditLayers = new Map();
  const banditSprites = Array.from({ length: 8 }, (_, index) => {
    const image = new Image();
    image.src = assetRoot + "npc/eskiya01_" + index + ".png";
    return image;
  });
  const banditFacing = heading => (Math.round(heading / (Math.PI / 4)) + 10) % 8;
  const herdControls = {
    inView: a => inView(a.x, a.y, 140),
    blocked: resourceBlocks,
    damagePlayer: (amount, attacker, now) => damagePlayer(now, amount, { type: "enemy", attacker }),
    attackDamage: (amount, attacker) => combat.attackDamage(amount, attacker.strength, attacker.maxDamageBonuses),
    collect(kind, count, animal) {
      if (harvest.items[kind]?.knifeLoot) return 0;
      const taken = harvest.addItem(kind, count);
      notice.textContent = taken ? animal.species + " · +" + taken + " " + harvest.items[kind].name : "Çantada yer yok.";
      notice.hidden = false;
      noticeUntil = performance.now() + 1750;
      return taken;
    }
  };
  let herds, wildlife;
  function createLocalActors() {
    terrainPlan = maps.rural.landscape?.config;
    habitat = terrainPlan?.habitat;
    enemyHome = maps.rural.enemySpawn;
    fox = window.KervanciFoxAnimation.createFox(habitat?.fox ?? { x: 1250, y: 540 },
      (x, y) => x >= 18 && y >= 18 && x <= maps.rural.width - 18 &&
        y <= maps.rural.height - 18 && !resourceBlocks(x, y, 12));
    pars = window.KervanciParsAnimation.createPars(habitat?.pars ?? { x: 680, y: 380 },
      (x, y) => x >= 18 && y >= 18 && x <= maps.rural.width - 18 &&
        y <= maps.rural.height - 18 && !resourceBlocks(x, y, 14),
      obstaclesAlongWildlife);
    lion = window.KervanciParsAnimation.createPars(habitat?.lion ?? { x: 380, y: 340 },
      (x, y) => x >= 22 && y >= 22 && x <= maps.rural.width - 22 &&
        y <= maps.rural.height - 22 && !resourceBlocks(x, y, 18),
      obstaclesAlongWildlife, { health: 14, radius: 22, scale: .95, torso: window.KervanciLionTorso });
    deer = deerAnimation.createPatrol(habitat?.deer ?? { x: maps.rural.exit.x - 190, y: maps.rural.exit.y - 95 },
      (x, y) => x >= deerRadius && y >= deerRadius &&
        x <= maps.rural.width - deerRadius && y <= maps.rural.height - deerRadius &&
        !resourceBlocks(x, y, deerRadius) && (!habitat || !wildlife.some(a =>
          a.hp && Math.hypot(a.x-x, a.y-y) < deerRadius + a.radius)));
    enemy = {
      ...enemyHome, hp: enemyStats.hp, radius: 15, hitAt: -Infinity, respawnAt: 0,
      alerted: false, returning: false, attackAt: 0, attackAngle: 0, readyAt: 0
    };
    banditHome = habitat?.bandit ?? { x: 1050, y: 783 };
    bandit = { ...enemy, ...banditHome, isBandit: true, shieldTier: 1, hp: banditStats.hp, facing: 4, stride: 0, walking: false, contactAt: -Infinity };
    const travelerRoad = [...(maps.rural.paths[0]?.points ?? [[city.width, city.height / 2], [0, city.height / 2]])].reverse();
    travelerRoad.unshift([-250, travelerRoad[0][1]]);
    if (maps.rural.exit.x > maps.rural.width / 2) travelerRoad.splice(-1, 1, [maps.rural.exit.x, maps.rural.exit.y]);
    traveler = window.KervanciTraveler.create(travelerRoad);
    wildlife = [fox, pars, lion];
    localHerd = habitat && window.KervanciHerds.create(maps.rural, {
      ...herdControls, blocked: (x,y,r) => resourceBlocks(x,y,r,true) || [fox, pars, lion, deer].some(a =>
        (a === deer ? !a.fall : a.hp) && Math.hypot(x-a.x, y-a.y) < r+a.radius)
    });
    if (localHerd) {
      window.KervanciWildlifeArt.bind(localHerd.animals, {});
      wildlife.push(...localHerd.animals);
    }
  }
  createLocalActors();
  const enemies = session ? [] : [enemy, bandit];
  const secondBandit = !shared && !session && !terrainPlan && window.KervanciBanditTwo.create(assetRoot, banditHeight);
  if (secondBandit) {
    const home = { x: 1410, y: 750 };
    for (const offset of [0, -45, 45, -90, 90, -135]) {
      const x = home.x + offset;
      if (world.nodes.every(node => Math.hypot(x - node.x, home.y - node.y) > bandit.radius + harvest.resourceRadius(node))) {
        home.x = x;
        break;
      }
    }
    const stats = { ...banditStats, windup: secondBandit.contacts[0] };
    secondBandit.actor = { ...bandit, ...home, home, stats, animation: secondBandit };
    enemies.push(secondBandit.actor);
  }
  if (desert) {
    herds = window.KervanciHerds.create(city, {
      ...herdControls,
      awake: a => inView(a.x, a.y, 360),
      blocked: (x, y, r) => desert.wildlifeBlocked(x, y, r) || resourceBlocks(x, y, r)
    });
    window.KervanciWildlifeArt.bind(herds.animals, { fox: foxSprites }, { cacheFalls: true });
    window.KervanciWildlifeArt.prepareBirds(herds.animals);
    wildlife = herds.nearby;
  }
  // Special attacks retain this array, so replace its contents in place on arrival.
  const combatTargets = desert ? wildlife : session ? [] : [...enemies, deer, ...wildlife];
  function populateRegion() {
    const environment = mapTest.environment = window.KervanciEnvironment.create(
      mapTest.map, state, mapTest.climate, mapTest.journey?.environment);
    mapTest.weatherArt = window.KervanciEnvironmentArt.create(environment);
    mapTest.herds = herds = window.KervanciHerds.create(mapTest.map, { ...herdControls, environment });
    wildlife = herds.animals;
    window.KervanciWildlifeArt.bind(wildlife,
      { deer: deerSprites, fox: foxSprites, leopard: parsSprites, lion: lionSprites });
    const risk = window.KervanciRegionConfig.risk[mapTest.map.security];
    enemies.length = 0;
    for (const site of mapTest.map.population) {
      if (site.group !== "bandits") continue;
      const stats = { ...banditStats, hp: risk.hp, damage: risk.damage, sight: risk.sight, leash: risk.sight + 105 };
      enemies.push({ ...bandit, ...site, hp: stats.hp, home: { x: site.x, y: site.y },
        stats, hidden: site.ambush, returning: false, alerted: false, attackAt: 0 });
    }
    mapTest.bandits = enemies;
    mapTest.journey?.restore(mapTest, world, thrownSpears);
    loot.prune(dirhemDrops, Date.now());
    combatTargets.splice(0, combatTargets.length, ...wildlife, ...enemies);
  }
  if (mapTest) populateRegion();
  const enemyVisible = (target = enemy) => (!mapTest || target.home) && world.map === "rural" && target.hp > 0 && !target.hidden;
  const targetVisible = target => herds ? target.hp > 0 && !target.hidden && !changing :
    target === deer ? world.map === "rural" && !deer.fall : enemyVisible(target);
  let enemyDeath = null;
  const selectedItem = () => harvest.equippedWeapon()?.kind;
  const debugMustangs = new WeakMap();
  const lasso = window.KervanciLasso.create(assetRoot, {
    targets: () => [city.landscape?.mustang,...(debugMustangs.get(city) || [])].filter(Boolean),
    onEscape: () => combatNotice(performance.now(),"Mustang kurtuldu. Yeniden deneyebilirsin."),
    onTame: joinMustang,
    clear: (from,to) => {
      if (city.landscape?.crosses(from,to)) return false;
      const dx=to.x-from.x, dy=to.y-from.y;
      const steps=Math.ceil(Math.hypot(dx,dy)/6);
      for (let i=1;i<=steps;i++) {
        if (blocked(from.x+dx*i/steps,from.y+dy*i/steps,true)) return false;
      }
      return true;
    }
  });
  const lassoPanel = window.KervanciLasso.panel(document.getElementById("lasso-panel"));
  function joinMustang(horse) {
    const extras=debugMustangs.get(city);
    if (city.landscape?.mustang !== horse && !extras?.includes(horse)) return;
    const slot = binekler.tameMustang(mounts,city.landscape?.mustang !== horse);
    if (slot === null) return combatNotice(performance.now(),binekler.tameBlock(mounts));
    const mount = mounts.list[slot];
    if (city.landscape?.mustang === horse) {
      mounts.mustangReturnsAt = gameTime() + 1440;
      mounts.mustangGeneration = (mounts.mustangGeneration || 0)+1;
      delete city.landscape.mustang;
    } else extras.splice(extras.indexOf(horse),1);
    horse.wild = horse.catchable = false;
    horse.state = "calm";
    horse.owner = mount.id;
    // Walk the last clear rope segment, then merge into this slot on the existing trail.
    const rank = mounts.list.slice(0,slot+1).filter((m,i)=>m && i!==mounts.riding).length;
    joiningMustang = {mount,x:horse.x,y:horse.y,stride:0,index:horse.facing,
      goalX:player.x,goalY:player.y,trail:caravanTrail.at(-1).distance,spacing:rank*caravanSpacing()};
    mountView(mount,horse.facing);
    renderMount();
    storePosition();
    combatNotice(performance.now(),"Mustang ehlileşti ve kervanına katıldı.");
  }
  function approachCaravan(dt) {
    const animal = joiningMustang;
    if (!animal) return;
    if (!riding() || !caravanTrail.length || !mounts.list.includes(animal.mount)) {
      joiningMustang=null;
      return;
    }
    const rules = window.KervanciLasso.settings;
    const head=caravanTrail.at(-1);
    const target=head.distance-animal.spacing;
    if (animal.onTrail) {
      // If the rider sprinted during the approach, catch up along the bends too.
      const stride=head.distance-caravanTrail.at(-2).distance;
      animal.trail+=Math.max(rules.joinSpeed*rules.unitsPerMetre*dt,stride*1.15);
      if (animal.trail>=target) joiningMustang=null;
      return;
    }
    const dx=animal.goalX-animal.x, dy=animal.goalY-animal.y, distance=Math.hypot(dx,dy);
    const gap=Math.max(0,Math.min(rules.joinMetres*rules.unitsPerMetre,animal.trail-target));
    const step=Math.min(rules.joinSpeed*rules.unitsPerMetre*dt,Math.max(0,distance-gap));
    animal.moving=step>0;
    if (step>0) {
      animal.index=banditFacing(Math.atan2(dy,dx));
      animal.x+=dx*step/distance;
      animal.y+=dy*step/distance;
      animal.stride=trailStride(animal.mount,-distance+step,1);
    }
    if (!gap && distance-step<.01) animal.onTrail=true;
  }
  function lassoHorse() {
    const mount = riding() && mounts.list[mounts.riding];
    return mount && mountSpecies(mount).group === "horses" ? mount : null;
  }
  function validLasso() {
    if (changing || drinkStartedAt !== null || document.hidden || state.stats.health.current<=0 ||
        (modalOpen() && !lasso.chase)) lasso.cancel();
    return lasso.validate(lassoHorse(), harvest.equippedWeapon());
  }
  function dashHazard(x,y) {
    return enemies.some(enemy=>enemyVisible(enemy) && Math.hypot(x-enemy.x,y-enemy.y)<125);
  }
  function aimLasso() {
    const target = { x: pointer.x + camera.x, y: pointer.y + camera.y };
    if (target.x !== player.x || target.y !== player.y)
      player.facing = aimFacing(Math.atan2(target.y-player.y,target.x-player.x), player.facing);
    return target;
  }
  function heldEquipment(kind) {
    if (kind === "knife" || kind === "sword") {
      const item = selectedItem();
      if (harvest.items[item]?.weapon === kind) return equipment[item] ?? equipment[kind];
    }
    return equipment[kind];
  }
  const selectedKind = () => {
    const kind = selectedItem();
    const item = harvest.items[kind];
    return item?.weapon === "axe" || item?.weapon === "pickaxe" ? kind : item?.weapon ?? kind;
  };
  const rain = window.KervanciArrowRain.create({
    world, ctx, drawArrow, arrowLength, onWave: hitRainArea,
    onFall: () => playOneShot(rainFallSound),
    onImpact: () => playOneShot(rainImpactSound)
  });
  const special = window.KervanciSpecial.create({
    world, player, enemies: combatTargets, visible: targetVisible, blocked,
    hud: document.getElementById("special-action"),
    sound: kind => window.KervanciSpecialAudio.play(kind),
    hit: (kind, target, damage, now) => {
      window.KervanciSpecialAudio.play("impact");
      hitWithWeapon(target, kind, now, null, damage, special.active?.wear);
    }
  });
  const healing = window.KervanciHealing.create({
    world, state, heal: window.KervanciSave.heal, save,
    notify: () => {
      window.KervanciSpecialAudio.heal();
      window.dispatchEvent(new CustomEvent("kervanci-stat-change", { detail: "health" }));
    }
  });
  const defense = window.KervanciDefense.create({ world, save });
  const defenseHud = document.getElementById("defense-action");
  let defenseDisplay = "";
  function updateDefenseHud() {
    const seconds = Math.ceil(defense.remaining / 1000);
    const active = Math.ceil(defense.activeMs / 1000);
    const percent = Math.floor(100 * (1 - defense.remaining / 30000));
    const display = seconds + ":" + active + ":" + percent;
    if (display === defenseDisplay) return;
    defenseDisplay = display;
    defenseHud.dataset.state = seconds ? "wait" : "ready";
    defenseHud.dataset.active = String(active > 0);
    defenseHud.style.setProperty("--ready", percent + "%");
    defenseHud.querySelector("span").textContent = seconds || "";
    defenseHud.querySelector("b").textContent = active ? "Aktif " + active + " sn" : "";
    defenseHud.setAttribute("aria-label", "Savunma Kalkanı · V · " +
      (active ? "Aktif " + active + " sn · " : "") + (seconds ? seconds + " sn bekleme" : "Hazır"));
  }
  const healingHud = document.getElementById("healing-action");
  let healingDisplay = "";
  function updateHealingHud() {
    const seconds = Math.ceil(healing.remaining / 1000);
    const status = seconds ? "wait" : state.stats.health.current >= state.stats.health.max ? "full" : "ready";
    const percent = Math.floor(100 * (1 - healing.remaining / 30000));
    const display = status + ":" + seconds + ":" + percent;
    if (display === healingDisplay) return;
    healingDisplay = display;
    healingHud.dataset.state = status;
    healingHud.style.setProperty("--ready", percent + "%");
    healingHud.querySelector("span").textContent = seconds || "";
    healingHud.setAttribute("aria-label", "Şifa Dalgası · C · " + (seconds ? seconds + " sn" : status === "full" ? "Can dolu" : "Hazır"));
  }
  let rainShot = false;
  let hasArrows = harvest.count("arrow") > 0;
  window.addEventListener("kervanci-inventory", () => { hasArrows = harvest.count("arrow") > 0; });
  const active = node => node.kind === "wood" ? node.tree?.state === "STANDING" : node.hp !== 0;
  const radius = harvest.resourceRadius;
  function loadTreeFrame(folder, prefix, name, rootX, rootY, degrees = 0) {
    const image = new Image();
    image.src = assetRoot + `agaclar/${folder}/${prefix}${name}.png`;
    return { image, rootX, rootY, angle: degrees * Math.PI / 180 };
  }
  // Each fall entry gives its start on the shared animation timeline and its root in pixels.
  const treeArt = [
    {
      family: "sidre",
      tier: 3,
      prefix: "yeni_sidre",
      fall: [
        [0, 0, 96, 259], [1, 1, 77, 244], [2, 2, 81, 212],
        [3, 3, 73, 159], [3.5, 4, 68, 130], [4, 5, 52, 97]
      ],
      stump: [6, 39, 44]
    },
    {
      family: "akasya",
      tier: 2,
      fall: [
        [0, 0, 116, 238], [1, 1, 101, 234], [2, "1b", 101, 234, 15],
        [3, 3, 36, 232], [3 + 1 / 3, "3b", 36, 232, 15], [3 + 2 / 3, 4, 34, 203],
        [4, "5c", 24, 125, -15], [5, 6, 24, 125]
      ],
      stump: [7, 39, 49]
    },
    {
      family: "hurma",
      tier: 1,
      fall: [
        [0, 0, 147, 330], [.5, "0b", 85, 320],
        [1, 1, 90, 319], [2, 2, 43, 284], [2.5, "2b", 39, 251],
        [3, 3, 42, 231], [4, 4, 26, 196], [5, 5, 20, 177]
      ],
      stump: [7, 38, 51]
    },
    {
      family: "cam",
      tier: 4,
      prefix: "agac-cam",
      scale: .52,
      fall: [
        [0, 0, 65, 231], [1, 1, 58, 228], [2, 2, 50, 220],
        [3, 3, 35, 204], [3.25, 4, 27, 191], [3.5, 5, 30, 167],
        [3.75, 6, 27, 143], [4, 7, 25, 90]
      ],
      stump: [8, 39, 44]
    },
    {
      family: "salkim",
      tier: 6,
      prefix: "agac-salkim",
      fall: [
        [0, 0, 165, 381], [1, 1, 126, 369], [2, 2, 84, 345],
        [3, 3, 60, 304], [3.5, 4, 60, 243], [4, 5, 50, 168]
      ],
      stump: ["kok", 39, 44]
    },
    {
      family: "sakura",
      tier: 7,
      prefix: "agac-sakura",
      fall: [
        [0, 0, 120, 350], [1, 1, 85, 311], [2, 2, 81, 286],
        [3, 3, 73, 252], [3.5, 4, 73, 196], [4, 5, 59, 134]
      ],
      stump: ["kok", 39, 44]
    },
    {
      family: "baobap",
      tier: 8,
      prefix: "boabap",
      fall: [
        [0, 0, 130, 404], [1, 1, 121, 372], [2, 2, 116, 319],
        [3, 3, 111, 268], [3.5, 4, 85, 203], [4, 5, 72, 157]
      ],
      stump: ["kok", 39, 44]
    },
    {
      family: "zeytin",
      tier: 5,
      fall: [
        [0, 0, 132, 391], [1, 1, 116, 367], [2, 2, 117, 323],
        [3, 3, 115, 266], [3.5, 4, 96, 189], [4, 5, 78, 161]
      ],
      stump: ["kok", 39, 44]
    }
  ].map(({ family, tier, prefix = family, scale = .26, fall, stump }) => {
    const folder = `T${tier}-${family}`;
    const frames = fall.map(([start, ...art]) => ({ start, ...loadTreeFrame(folder, prefix, ...art) }));
    return { family, tier, scale: scale * 2, frames, stump: loadTreeFrame(folder, prefix, ...stump), fallen: frames[frames.length - 1] };
  });
  const treeArtByTier = new Map(treeArt.map(art => [art.tier, art]));
  if (session) session.art = { resourceArt, treeArtByTier };
  const woodImages = new Map(["wood", ...harvest.treeWoodKinds].map(kind => {
    const image = new Image();
    image.src = assetRoot + harvest.items[kind].icon;
    return [kind, image];
  }));
  function treeSound(name, volume) {
    const audio = new Audio("../../../assets/sounds/agac/" + name + ".mp3");
    audio.preload = "auto";
    audio.volume = volume;
    return audio;
  }

  const treeAudio = {
    hits: [1, 2, 3].map(index => treeSound("balta_vurma" + index, .58)),
    lowHealth: treeSound("agac_az_can", .42),
    finalHit: treeSound("balta_sonvurus", .62),
    beforeFall: treeSound("agac_devrilme_oncesi", .55),
    fall: treeSound("agac_devrilme", .65),
    fallShort: treeSound("agac_devrilme_kisa", .65)
  };

  function fadeAndStopTreeSound(audio, durationMs, fadeMs = 180) {
    window.setTimeout(() => {
      const startedAt = Date.now();
      const startingVolume = audio.volume;
      const fade = () => {
        const progress = Math.min(1, (Date.now() - startedAt) / fadeMs);
        audio.volume = startingVolume * (1 - progress);
        if (progress >= 1) audio.pause();
        else window.setTimeout(fade, 30);
      };
      fade();
    }, Math.max(0, durationMs - fadeMs));
  }

  function playTreeHit(node, falling) {
    if (!falling) {
      const hits = treeAudio.hits;
      playOneShot(hits[Math.floor(Math.random() * hits.length)]);
      if (node.hp < 10 && treeAudio.lowHealth.paused) playOneShot(treeAudio.lowHealth);
      return;
    }

    playOneShot(treeAudio.finalHit);
    const beforeFall = treeAudio.beforeFall.cloneNode();
    beforeFall.volume = treeAudio.beforeFall.volume;
    const clip = window.KervanciTreeFalls?.[harvest.treeTiers.get(node)];
    if (clip) {
      const falling = treeAudio.fallShort.cloneNode();
      falling.volume = treeAudio.fallShort.volume;
      playOneShot(falling);
      fadeAndStopTreeSound(beforeFall, clip.impactMs);
      // The edited file has a quiet tail after its main crash. Fade that tail
      // shortly after the two-second tree animation reaches its stump frame.
      fadeAndStopTreeSound(falling, clip.durationMs + 800, 200);
    } else {
      beforeFall.addEventListener("ended", () => {
        if (hasTrees() && !changing) playOneShot(treeAudio.fall);
      }, { once: true });
    }
    playOneShot(beforeFall);
  }
  const treeParticles = [];
  const treeOpacity = new WeakMap();
  const woodPulls = [];
  const { canopyOpacity, woodPose } = window.KervanciTreeEffects;
  const treeLandingEffects = window.KervanciTreeEffects.create();
  const { beforeFallMs, fallMs, fadeMs: treeFadeMs } = harvest.treeSettings;
  const mainFallFrameMs = (fallMs - beforeFallMs) / 4;
  function treeBurst(node, now, falling = false) {
    const count = falling ? 12 : 3 + Math.floor(Math.random() * 3);
    for (let i = 0; i < count; i++) {
      treeParticles.push({ x: node.x + (player.x - node.x) * .12, y: node.y + 10,
        vx: (Math.random() - .5) * (falling ? 90 : 55), vy: -15 - Math.random() * 35,
        at: now, life: 350 + Math.random() * 350, leaf: !falling && Math.random() < .12 });
    }
    if (treeParticles.length > 240) treeParticles.splice(0, treeParticles.length - 240);
  }

  function drawTreeFrame({ image, rootX, rootY, angle, rect, row }, x, root, flipped, alpha, scale) {
    if (!row && (!image.complete || !image.naturalWidth)) return;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(x, root);
    if (flipped) ctx.scale(-1, 1);
    if (angle) ctx.rotate(angle);
    if (rect) {
      const [sx, sy, width, height] = rect;
      ctx.drawImage(row ?? image, sx, row ? 0 : sy, width, height, -rootX * scale, -rootY * scale, width * scale, height * scale);
    } else {
      ctx.drawImage(image, -rootX * scale, -rootY * scale, image.naturalWidth * scale, image.naturalHeight * scale);
    }
    ctx.restore();
  }

  function drawTree(node, now, wallNow) {
    const tree = node.tree;
    if (!tree) return;
    const standing = tree.state === "STANDING";
    const stump = tree.state === "STUMP";
    const elapsed = standing ? 0 : Math.max(0, wallNow - tree.fallAt);
    const art = treeArtByTier.get(node.sceneryTier ?? harvest.treeTiers.get(node)) ?? treeArt[0];
    const treeFall = window.KervanciTreeFalls?.[art.tier];
    const frames = !standing && treeFall ? treeFall.getFrames() : null;
    const treeClip = !standing && frames && tree.fallDurationMs === treeFall.durationMs &&
      (frames[0].row || (frames[0].image.complete && frames[0].image.naturalWidth));
    const duration = tree.fallDurationMs ?? fallMs;
    let displayFrame = treeFall?.standing?.image.complete && treeFall.standing.image.naturalWidth
      ? treeFall.standing : art.frames[0];
    if (stump) displayFrame = treeFall?.stump?.image.complete && treeFall.stump.image.naturalWidth
      ? treeFall.stump : art.stump;
    if (treeClip && !stump) {
      const frame = Math.min(frames.length - 1, Math.floor(elapsed * treeFall.fps / 1000));
      displayFrame = frames[frame];
    } else if (!stump && tree.state === "FALLING") {
      const legacyElapsed = elapsed * fallMs / duration;
      const framePosition = legacyElapsed < beforeFallMs
        ? legacyElapsed / beforeFallMs * 3
        : 3 + (legacyElapsed - beforeFallMs) / mainFallFrameMs;
      for (const frame of art.frames) {
        if (frame.start > framePosition) break;
        if (frame.image.complete && frame.image.naturalWidth) displayFrame = frame;
      }
    }
    const { image } = displayFrame;
    if (!displayFrame.row && (!image.complete || !image.naturalWidth)) return;
    const root = node.y + 19;
    const usesNewStaticArt = !!treeFall?.standing && (standing || stump) && displayFrame === (standing ? treeFall.standing : treeFall.stump);
    const usesNewClipArt = !!treeClip;
    const scale = (usesNewClipArt || usesNewStaticArt ? treeFall.drawScale : art.scale) * (node.scale ?? 1);
    const hitAt = standing ? hitTimes.get(node) : undefined;
    const age = hitAt === undefined ? Infinity : now - hitAt;
    const shake = age < 220 ? Math.sin(age * .07) * 1.4 * (1 - age / 220) : 0;
    const overlaps = !stump && player.y < node.y && Math.abs(player.x - node.x) < 50 &&
      player.y + 20 > root - (displayFrame.rect?.[3] ?? image.naturalHeight) * scale && player.y - 24 < root - 12;
    let alpha = 1;
    const fade = treeOpacity.get(node);
    if (fade) {
      const target = overlaps ? .35 : 1;
      const step = Math.min(1, (now - fade.time) / treeFadeMs);
      alpha = fade.alpha + (target - fade.alpha) * step;
      if (!overlaps && alpha >= .998) treeOpacity.delete(node);
      else {
        fade.alpha = alpha;
        fade.time = now;
      }
    } else if (overlaps) {
      treeOpacity.set(node, { alpha: 1, time: now });
    }
    const flipped = standing ? !!node.mirror : tree.direction < 0;
    const landed = stump && Number.isFinite(tree.fallAt) && elapsed >= duration;
    if (landed && !treeClip) {
      const canopy = canopyOpacity(elapsed - duration);
      if (canopy > 0) drawTreeFrame(art.fallen, node.x, root, flipped, alpha * canopy, scale);
    }
    if (standing && !displayFrame.angle) {
      drawStandingTree(node, displayFrame, art, root, flipped, scale, shake, alpha);
      return;
    }
    drawTreeFrame(displayFrame, node.x + shake, root, flipped, alpha, scale);
    // The atlas already contains needles and dust at impact and during the fade.
    if (treeClip) return;
    const contactAt = tree.fallAt + (beforeFallMs + mainFallFrameMs) * duration / fallMs;
    if ((tree.state === "FALLING" && wallNow >= contactAt) || landed) {
      treeLandingEffects.draw(ctx, node, root, contactAt, wallNow, camera, art.family);
    }
  }

  function validWoodDrop(x, y, source) {
    // Pending rural drops can also land while the player is back in town.
    const area = desert?.map ?? maps.rural;
    if (area.landscape?.obstacleAt(x, y, 10)) return false;
    if (mapTest && window.KervanciTerrain.obstacleAt(mapTest.map, x, y, 10)) return false;
    if (x < 18 || y < 18 || x > area.width - 18 || y > area.height - 18) return false;
    if (area.places.some(box => x > box.x - 12 && x < box.x + box.w + 12 &&
        y > box.y - 12 && y < box.y + box.h + 12)) return false;
    if ([area.exit, area.eastExit].some(exit => exit && Math.hypot(x - exit.x, y - exit.y) < 45)) return false;
    return !world.nodes.some(node => node !== source && active(node) && Math.hypot(x - node.x, y - node.y) < radius(node) + 10);
  }

  function drawWoodDrops(now) {
    const wallNow = Date.now();
    for (const drop of harvest.treeDrops) {
      const woodArt = woodImages.get(drop.kind) ?? woodImages.get("wood");
      if (!woodArt.complete || !woodArt.naturalWidth) continue;
      const age = wallNow - drop.landed;
      const t = Math.min(1, Math.max(0, age / 350));
      const pose = drop.id?.includes("-fall-") ? woodPose(age) : { alpha: 1, lift: Math.sin(t * Math.PI) * 10 };
      const y = drop.y - pose.lift;
      ctx.save();
      ctx.globalAlpha = pose.alpha;
      for (let i = 0; i < Math.min(3, drop.count); i++) {
        ctx.drawImage(woodArt, drop.x - 9 + i * 3, y - 9 - i * 3, 18, 13);
      }
      ctx.fillStyle = "#ffe0a0";
      ctx.font = "bold 11px system-ui";
      ctx.fillText(String(drop.count), drop.x + 8, y - 9);
      ctx.restore();
    }
    for (let i = treeParticles.length - 1; i >= 0; i--) {
      const p = treeParticles[i];
      const t = (now - p.at) / p.life;
      if (t >= 1) { treeParticles.splice(i, 1); continue; }
      const seconds = (now - p.at) / 1000;
      ctx.save();
      ctx.globalAlpha = 1 - t;
      ctx.fillStyle = p.leaf ? "#718b36" : "#c3975f";
      ctx.fillRect(p.x + p.vx * seconds, p.y + p.vy * seconds + 45 * seconds * seconds, p.leaf ? 4 : 3, 2);
      ctx.restore();
    }
    for (let i = woodPulls.length - 1; i >= 0; i--) {
      const pull = woodPulls[i];
      const t = (now - pull.at) / 300;
      if (t >= 1) { woodPulls.splice(i, 1); continue; }
      const woodArt = woodImages.get(pull.kind) ?? woodImages.get("wood");
      if (!woodArt.complete || !woodArt.naturalWidth) continue;
      ctx.drawImage(woodArt, pull.x + (player.x - pull.x) * t - 8, pull.y + (player.y - pull.y) * t - 8, 16, 12);
    }
  }
  function positionLocalActors() {
    for (const offset of [0, -45, 45, -90, 90, -135, 135]) {
      const x = banditHome.x + offset;
      if (world.nodes.some(node => Math.hypot(x - node.x, banditHome.y - node.y) < bandit.radius + radius(node))) continue;
      bandit.x = banditHome.x = x;
      break;
    }
    if (shared && world.map === "rural") shared.restore(world.actors, enemies, wildlife, deer, localHerd);
  }
  positionLocalActors();
  if (shared) {
    shared.storage.beforeSave = () => {
      world.character = selectedCharacter;
      if (world.map === "rural" && !shared.switching) {
        world.actors = shared.snapshot(enemies, wildlife, deer);
      }
    };
  }
  const canRefill = node => !hasTrees() ||
    Math.hypot(player.x - node.x, player.y - node.y) >= player.radius + radius(node);

  function storePosition() {
    const pose = special.active?.kind === "spear" && blocked(player.x, player.y) ? special.active : player;
    world.position = { x: pose.x, y: pose.y, facing: player.facing };
    if (session?.journey) {
      if (session.expedition) world.character = selectedCharacter;
      session.journey.capture(session, state, thrownSpears);
      session.showSave?.();
    }
    save();
  }

  function crossRegion(gate) {
    const atlas = window.KervanciHicaz;
    const next = atlas.regions.get(gate.to).settings;
    const started = performance.now();
    const map = window.KervanciRegionGenerator.generate(next, session.catalog);
    const spawn = atlas.arrival(map, gate, session.journey.here);
    const elapsed = performance.now() - started;
    changeMap({ to: "rural", map, elapsed, spawn, facing: spawn.facing, message: gate.name +
      " · " + window.KervanciRegionConfig.risk[next.security].info });
  }

  function switchZone(exit) {
    storePosition();
    for (const list of [dirhemDrops, harvest.treeDrops, thrownSpears, woodPulls, treeParticles, miningRewards, nearbyFindRewards]) list.length = 0;
    floors.delete("rural");
    if (!exit.map) {
      mapTest = herds = null;
      wildlife = [];
      combatTargets.length = enemies.length = 0;
      session.enterTown(exit.to);
      harvest.bindTrees();
      return;
    }
    mapTest = session;
    mapTest.install(exit.map);
    harvest.bindTrees();
    for (const node of world.nodes) bowTrajectory.setResourceHeight(node, harvest.treeTiers.get(node));
    populateRegion();
    mapTest.elapsed = exit.elapsed;
    mapTest.regionChanged?.();
  }

  function updateRegion() {
    document.getElementById("region").textContent = city.name;
    canvas.setAttribute("aria-label", city.name + " haritası");
  }

  function switchTaifRegion(id) {
    storePosition();
    shared.switching = true;
    try {
      shared.move(world, id, kinds, thrownSpears);
      floors.delete("rural");
      for (const list of [woodPulls, treeParticles, miningRewards, nearbyFindRewards]) list.length = 0;
      enemyDeath = null;
      harvest.bindTrees();
      for (const node of world.nodes) bowTrajectory.setResourceHeight(node, harvest.treeTiers.get(node));
      if (id !== "taif") {
        createLocalActors();
        enemies.splice(0, enemies.length, enemy, bandit);
        combatTargets.splice(0, combatTargets.length, ...enemies, deer, ...wildlife);
        positionLocalActors();
      }
    } finally {
      shared.switching = false;
    }
  }

  function changeMap(exit) {
    lasso.cancel();
    joiningMustang = null;
    unlock();
    if (exit.to === "taif") requestTownFloor();
    changing = true;
    moveOrder = null;
    sittingAt = standingAt = null;
    pickCharge = spearCharge = null;
    mining = null;
    bowCharge = null;
    drinkStartedAt = null;
    keys.clear();
    held = false;
    nextSwing = null;
    swingAngle = null;
    aimTarget = null;
    swingKind = null;
    swingEffectPending = false;
    meleeHitPending = false;
    arrows.length = 0;
    arrowImpacts.length = 0;
    arrowDrops.clear();
    rain.clear();
    special.clear();
    healing.clear();
    swungAt = -Infinity;
    lastChop = null;
    lastPickHit = null;
    enemy.attackAt = 0;
    enemy.alerted = false;
    enemy.returning = true;
    bandit.attackAt = 0;
    bandit.contactAt = -Infinity;
    bandit.walking = false;
    bandit.alerted = false;
    bandit.returning = true;
    if (secondBandit) Object.assign(secondBandit.actor, {
      attackAt: 0, contactAt: -Infinity, walking: false, alerted: false, returning: true
    });
    notice.hidden = true;
    fade.classList.add("dark");
    setTimeout(() => {
      if (shared && world.region !== (exit.region || exit.to)) switchTaifRegion(exit.region || exit.to);
      if (exit.map || (session?.expedition && exit.to !== "rural")) switchZone(exit);
      world.map = exit.to;
      city = maps[world.map];
      Object.assign(player, exit.spawn, { facing: exit.facing });
      mapTest?.environment.paths.resetAnchor();
      caravanTrail.length = 0;
      pointer = null;
      resizeView();
      storePosition();
      updateRegion();
      session?.refreshRoute?.();
      nearby = null;
      prompt.hidden = true;
      if (exit.message) {
        notice.textContent = exit.message;
        notice.hidden = false;
        noticeUntil = performance.now() + 3000;
      }
      fade.classList.remove("dark");
      changing = false;
    }, 180);
  }

  function blocked(x, y, piercing = false) {
    const r = player.radius;
    if (x < r || y < r || x > city.width - r || y > city.height - r) return true;
    // Holding a movement key at a city gate must leave E in reach, inside the walls.
    if ((session?.expedition || shared && world.map === "taif") && !mapTest && ((world.map === "homes" ? x > city.exit.x : x < city.exit.x) ||
        (city.eastExit && x > city.eastExit.x) || (city.gate && y > city.gate.y - r))) return true;
    if (mapTest && window.KervanciTerrain.obstacleAt(mapTest.map, x, y, r)) return true;
    if (resourceBlocks(x, y, r)) return true;
    if (!piercing && enemies.some(target => enemyVisible(target) &&
        Math.hypot(x - target.x, y - target.y) < r + target.radius)) return true;
    const solids = solidBoxes();
    const tent = currentFieldTent();
    return (tent ? [...solids, tent] : solids).some(box => {
      const dx = x - box.x - clamp(x - box.x, box.w);
      const dy = y - box.y - clamp(y - box.y, box.h);
      return dx * dx + dy * dy < r * r;
    });
  }

  function resourceBlocks(x, y, r, terrainChecked = false) {
    const reach = r + 32;
    if (!terrainChecked && city.landscape?.obstacleAt(x, y, r)) return true;
    const index = resourceIndex();
    const nearbyNodes = index ? index.query(x - reach, y - reach, x + reach, y + reach) : resources();
    return nearbyNodes.some(node => active(node) && node.kind !== "food" &&
      !["wildPalm", "oasisFlax", "desertHemp", "wildHemp"].includes(node.kind) &&
      Math.hypot(x - node.x, y - node.y) < r + radius(node));
  }

  const caravanWaterStatus = document.getElementById("caravan-water-status");
  const caravanWaterWarning = .8;
  let caravanSpeedFactor = 1;
  let nextRideDisplay = 0;

  function travelWithCaravan(seconds = 0) {
    let speedFactor = 1;
    const needsWater = [];
    const thirsty = [];
    mounts.list.forEach((mount, index) => {
      if (!mount) return;
      const species = mountSpecies(mount);
      const hours = binekler.travel(mount, seconds / secondsPerHour, allCaravanWaterskins);
      const label = species.name + " " + (index + 1);
      if (hours >= species.waterHours) {
        thirsty.push(label);
        speedFactor = Math.min(speedFactor, binekler.waterSpeedFactor(hours, species));
      } else if (hours >= species.waterHours * caravanWaterWarning) {
        needsWater.push(label);
      }
    });
    const messages = [];
    if (thirsty.length) messages.push("Susayan binekler · " + thirsty.join(", "));
    if (needsWater.length) messages.push("Yakında su gerekli · " + needsWater.join(", "));
    const message = messages.join(" | ");
    if (caravanWaterStatus.textContent !== message) caravanWaterStatus.textContent = message;
    if (caravanWaterStatus.hidden === Boolean(message)) caravanWaterStatus.hidden = !message;
    caravanSpeedFactor = speedFactor;
  }

  function waterCaravanAtWell() {
    const waterskins = allCaravanWaterskins();
    for (const stack of waterskins) stack.waterLiters = harvest.items[stack.kind].liters;
    let units = 0;
    for (const mount of mounts.list) {
      if (!mount || !mount.travelSinceWater) continue;
      const species = mountSpecies(mount);
       units += Math.min(1, mount.travelSinceWater / species.waterHours) * species.waterLiters;
      mount.travelSinceWater = 0;
    }
    travelWithCaravan();
    return units;
  }

  function caravanWaterskins() {
    return mounts.list.flatMap(mount => mount?.inventory || []).filter(stack => stack && harvest.items[stack.kind]?.liters);
  }

  function allCaravanWaterskins() {
    return [...(harvest.world.bag || []), ...caravanWaterskins()].filter(stack => stack && harvest.items[stack.kind]?.liters);
  }

  function caravanWaterLiters() {
    return allCaravanWaterskins().reduce((sum, stack) => sum + (stack.waterLiters || 0), 0);
  }

  function giveMountWater(liters) {
    const mount = mounts.list[selectedMount];
    if (!mount) return;
    const species = mountSpecies(mount);
    const hours = mount.travelSinceWater || 0;
    const needed = Math.min(liters, species.waterLiters * hours / species.waterHours);
    if (needed <= 0) return;
    let remaining = needed;
    for (const stack of allCaravanWaterskins()) {
      const drawn = Math.min(remaining, stack.waterLiters || 0);
      stack.waterLiters -= drawn;
      remaining -= drawn;
      if (remaining <= 0) break;
    }
    const given = needed - remaining;
    if (given <= 0) return;
    mount.travelSinceWater = Math.max(0, hours - given * species.waterHours / species.waterLiters);
    travelWithCaravan();
    harvest.render();
    renderMountInventory();
    renderMount();
    storePosition();
    showCargoFeedback(species.name + " · " +
      given.toLocaleString("tr-TR", { maximumFractionDigits: 3 }) + " L su verildi.");
  }

  function caravanWaterTotals() {
    const waterskins = [
      ...(harvest.world.bag || []),
      ...caravanWaterskins()
    ].filter(stack => stack && harvest.items[stack.kind]?.liters);
    return waterskins.reduce((totals, stack) => {
      totals.current += stack.waterLiters || 0;
      totals.capacity += harvest.items[stack.kind].liters;
      return totals;
    }, { current: 0, capacity: 0 });
  }

  const waterskinMarket = document.getElementById("waterskin-market");
  const waterskinGrid = waterskinMarket.querySelector(".waterskin-market-grid");
  const waterskinFeedback = document.getElementById("waterskin-market-feedback");
  const waterskinBalance = document.getElementById("waterskin-market-balance");
  const equipmentMarket = new Map(["shield", "sword", "spear", "knife", "axe", "pickaxe", "bow", "arrow"].map(group => [group, {
    grid: document.getElementById(group + "-market-grid"),
    feedback: document.getElementById(group + "-market-feedback")
  }]));
  const updateWaterskinBalance = () => {
    waterskinBalance.textContent = state.dirhem.toLocaleString("tr-TR") + " dirhem";
  };
  const waterskinMessages = [
    "Kırbalar tertemiz ve kupkuru teslim edildi. Suyunu kuyudan çekiver, esnafın da bir sınırı var.",
    "Biz deri satarız, su değil! Çöle çıkmadan kuyuya bir uğra da kum yutmayasın.",
    "Kırbalar boş verildi. 'Su da içinde miydi?' diye sorma, öyle olsa dükkanı kapatır kendimiz içeriz.",
    "Hayırlı olsun! Kırbalar tüy gibi hafif, çünkü içleri hava dolu. Kuyudan doldurmayı unutma.",
    "Tebrikler, artık bol miktarda kaliteli çöl havasına sahipsin. Susuz kalmak istemiyorsan kuyuya uğra.",
    "Kırbalar boş. Dolu sanıp yola çıkarsan, çölde deve bile sana güler.",
    "Su dahil değildir. (İstersen çöl serabından doldurmayı dene, ama pek tavsiye etmeyiz.)",
    "Kırbalar boş verildi. Unutma: Kuyudan su doldurmak bedava, çölde susuz kalmak ise oldukça pahalı."
  ];
  const waterskinWarning = document.createElement("dialog");
  waterskinWarning.className = "waterskin-market-warning";
  waterskinWarning.setAttribute("aria-label", "Esnafın hatırlatması");
  const waterskinWarningText = document.createElement("p");
  const waterskinWarningForm = document.createElement("form");
  waterskinWarningForm.method = "dialog";
  const waterskinWarningClose = document.createElement("button");
  waterskinWarningClose.textContent = "Tamam";
  waterskinWarningForm.append(waterskinWarningClose);
  waterskinWarning.append(waterskinWarningText, waterskinWarningForm);
  document.body.append(waterskinWarning);
  for (const [kind, item] of Object.entries(harvest.items)) {
    if (!item.liters) continue;
    const card = document.createElement("article");
    card.className = "waterskin-market-card";
    const image = document.createElement("img");
    image.src = assetRoot + item.icon;
    image.alt = "";
    const name = document.createElement("h4");
    name.textContent = item.name;
    const capacity = document.createElement("p");
    capacity.textContent = item.liters + " litre";
    const price = document.createElement("strong");
    price.textContent = item.price + " dirhem";
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = "Satın al";
    button.setAttribute("aria-label", item.name + " satın al");
    button.addEventListener("click", () => {
      const slot = harvest.world.bag.indexOf(null);
      if (state.dirhem < item.price || slot < 0 || harvest.weight() + item.grams > harvest.settings.capacityGrams) {
        waterskinFeedback.textContent = "Yeterli dirhem, boş çanta yuvası ve taşıma kapasitesi gerekli.";
        return;
      }
      harvest.world.bag[slot] = { kind, count: 1, waterLiters: 0 };
      const previousMessage = state.lastWaterskinMessage;
      const availableMessages = waterskinMessages.filter((_, index) => index !== previousMessage);
      const message = availableMessages[Math.floor(Math.random() * availableMessages.length)];
      state.lastWaterskinMessage = waterskinMessages.indexOf(message);
      state.dirhem -= item.price;
      save();
      harvest.render();
      document.getElementById("dirhem").textContent = state.dirhem + " dirhem";
      updateWaterskinBalance();
      waterskinFeedback.textContent = item.name + " boş olarak çantana eklendi.";
      waterskinWarningText.textContent = message;
      waterskinWarning.showModal();
    });
    card.append(image, name, capacity, price, button);
    waterskinGrid.append(card);
  }
  for (const [kind, item] of Object.entries(harvest.items)) {
    const section = equipmentMarket.get(item.arrowMarket ? "arrow" : item.marketGroup ?? item.tool);
    if (!section) continue;
    const cost = item.marketPrice ?? item.price;
    const { grid, feedback } = section;
    const card = document.createElement("article");
    card.className = "waterskin-market-card";
    const image = document.createElement("img");
    image.src = assetRoot + item.icon;
    image.alt = "";
    const name = document.createElement("h4");
    name.textContent = item.name;
    const price = document.createElement("strong");
    price.textContent = cost.toLocaleString("tr-TR") + " dirhem";
    const buy = document.createElement("button");
    buy.type = "button";
    buy.textContent = "Satın al";
    buy.setAttribute("aria-label", item.name + " satın al");
    buy.addEventListener("click", () => {
      feedback.hidden = false;
      if (state.dirhem < cost) {
        feedback.textContent = "Bu ürün için yeterli dirhemin yok.";
        return;
      }
      if (harvest.storeItem(kind, 1) !== 1) {
        feedback.textContent = "Envanterinde yeterli yer veya taşıma kapasitesi yok.";
        return;
      }
      state.dirhem -= cost;
      save();
      harvest.render();
      dirhemLabel.textContent = state.dirhem + " dirhem";
      updateWaterskinBalance();
      feedback.textContent = item.name + " envanterine eklendi.";
    });
    card.append(image, name, price, buy);
    grid.append(card);
  }

  let riddenSteering = null;
  function update(dt, now) {
    if (riding() && !caravanTrail.length) seedCaravanTrail();
    walking = false;
    running = false;
    if (playerBusy() || (lasso.chase && gameMenu.open)) { riddenSteering = null; return; }
    const axis = (a, b) => Number(keys.has(a) || keys.has(b));
    let x = axis("KeyD", "ArrowRight") - axis("KeyA", "ArrowLeft");
    let y = axis("KeyS", "ArrowDown") - axis("KeyW", "ArrowUp");
    if (x || y) {
      moveOrder = null;
      sittingAt = standingAt = null;
    }
    if (standingAt !== null && now - standingAt >= sittingAnimation.sitDuration) standingAt = null;
    const waypoint = moveOrder?.path[0];
    if (waypoint) {
      x = waypoint.x - player.x;
      y = waypoint.y - player.y;
    }
    const mount = riding() ? mounts.list[mounts.riding] : null;
    const surface = mapTest?.environment.surface(player.x, player.y, mount?.type);
    const terrain = mount && mountedTerrain(surface);
    const multiplier = mount ? ridingSpeed(mountSpecies(mount), surface, terrain) : (surface?.speed ?? 1);
    let distance = 0;
    if (!mount || !(x || y) || special.active || spearCharge || lasso.locked) riddenSteering = null;
    if (spearCharge && pointer) {
      const dx = pointer.x + camera.x - player.x;
      const dy = pointer.y + camera.y - player.y;
      if (dx || dy) {
        spearCharge.facing = aimFacing(Math.atan2(dy, dx), spearCharge.facing);
        player.facing = spearCharge.facing;
      }
    }
    if (!special.active && !spearCharge && !lasso.locked && (x || y)) {
      const beforeX = player.x;
      const beforeY = player.y;
      const sprinting = !waypoint && sprintKeys.some(key => keys.has(key));
      let speed = player.speed * multiplier * (sprinting ? sprintMultiplier : 1) * harvest.movementSupplyMultiplier();
      let steeringError = 0;
      if (mount) {
        if (riddenSteering?.mount !== mount) riddenSteering = { mount, heading: player.facing * Math.PI / 4 };
        const desired = Math.atan2(y, x);
        const turn = binekler.steer(mountSpecies(mount), riddenSteering.heading, desired, dt, sprinting);
        riddenSteering.heading = turn.heading;
        steeringError = turn.remaining;
        player.facing = (Math.round(turn.heading / (Math.PI / 4)) % 8 + 8) % 8;
        speed *= turn.speedFactor;
        const length = Math.hypot(x, y);
        if (waypoint) {
          // Follow the collision-checked route exactly. Turn at corners before advancing.
          if (steeringError > .12) speed = 0;
        } else {
          x = Math.cos(turn.heading) * length;
          y = Math.sin(turn.heading) * length;
        }
      } else {
        player.facing = (Math.round(Math.atan2(y, x) / (Math.PI / 4)) + 8) % 8;
      }
      const step = Math.min(waypoint ? 1 : Infinity, speed * dt / Math.hypot(x, y));
      // Fast mounts also test intermediate positions at low frame rates.
      const steps = mapTest ? Math.max(1, Math.ceil(speed * dt / 6)) : 1;
      for (let i = 0; i < steps; i++) {
        if (waypoint) {
          const nextX = player.x + x * step / steps, nextY = player.y + y * step / steps;
          if (blocked(nextX, nextY)) {
            if (moveOrder.pursuit) unlock();
            moveOrder = null;
            combatNotice(now, "Yol kapandı.");
            break;
          }
          player.x = nextX;
          player.y = nextY;
        } else {
          if (x && !blocked(player.x + x * step / steps, player.y)) player.x += x * step / steps;
          if (y && !blocked(player.x, player.y + y * step / steps)) player.y += y * step / steps;
        }
      }
      walking = player.x !== beforeX || player.y !== beforeY;
      distance = Math.hypot(player.x - beforeX, player.y - beforeY);
      if (walking && !sprinting && selectedCharacter === "mustafa" && mustafaWalks[player.facing]) {
        mustafaWalkDistance += distance;
      }
      if (walking && riding()) {
        advanceRide(mounts.list[mounts.riding], distance);
        recordCaravanStep(distance);
        if (!document.hidden) travelWithCaravan(dt * (session?.climate.clockRate ?? 1) * (mapTest?.environment.conditions.thirst ?? 1));
      }
      running = walking && sprinting;
    }
    if (waypoint && moveOrder && Math.hypot(player.x - waypoint.x, player.y - waypoint.y) < .01) {
      moveOrder.path.shift();
    }
    if (moveOrder && !moveOrder.path.length) {
      if (moveOrder.target) drinkAtShore(now);
      else moveOrder = null;
    }
    if (now >= nextRideDisplay) {
      nextRideDisplay = now + 150;
      const boost = (running ? sprintMultiplier : 1) * harvest.movementSupplyMultiplier();
      market.updateRide(mount, terrain, multiplier * boost);
    }
    if (mapTest) mapTest.measure(player, mount?.type, surface, distance);
    screen.follow(camera, city, player, 1 - Math.exp(-8 * dt));
    if (desert?.locate(player.x)) updateRegion();
    if (lasso.phase === "aim" && pointer) aimLasso();
    const exit = (session ? session.gates : [city.exit, city.eastExit]).find(entry =>
      entry && Math.hypot(player.x - entry.x, player.y - entry.y) <= 66);
    const tent = currentFieldTent();
    const place = exit || (tent && placeIsNear(tent) ? tent : null) ||
      mapTest?.environment.nearWater(player.x, player.y) || city.places.find(placeIsNear);
    if (place !== nearby) {
      nearby = place;
      prompt.hidden = !place;
      prompt.classList.toggle("south-gate", exit?.side === "south");
      prompt.textContent = place ? place.name + (place.to ? " · E - Geçiş" :
        place.id === "well" ? " · E - Su iç ve binekleri sula" : place.id === "dry" ? "" : " · E - Etkileşim") : "";
    }
  }

  function placeIsNear(place) {
    if (place.id === "fieldworkshop") return window.KervanciUretimCadiri.entranceContains(place, player.x, player.y, player.radius);
    if (place.id === "well") {
      const x = player.x - clamp(player.x - place.x, place.w) - place.x;
      const y = player.y - clamp(player.y - place.y, place.h) - place.y;
      return Math.hypot(x, y) <= 42;
    }
    return Math.abs(player.x - (place.x + place.w / 2)) <= 46 &&
      player.y >= place.y + place.h && player.y <= place.y + place.h + 72;
  }

  function terrain(city) {
    if (mapTest) return mapTest.ground(mapTest.map);
    const layer = document.createElement("canvas");
    layer.width = city.width;
    layer.height = city.height;
    const ground = layer.getContext("2d");
    ground.fillStyle = "#c79c68";
    ground.fillRect(0, 0, city.width, city.height);
    ground.lineCap = "round";
    ground.lineJoin = "round";
    for (const path of city.paths) {
      ground.beginPath();
      path.points.forEach(([x, y], index) => index ? ground.lineTo(x, y) : ground.moveTo(x, y));
      ground.lineWidth = path.width + 10;
      ground.strokeStyle = "#b78a59";
      ground.stroke();
      ground.lineWidth = path.width;
      ground.strokeStyle = "#dbb789";
      ground.stroke();
    }
    let seed = 701;
    const rand = () => ((seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296);
    for (let i = 0; i < 6000; i++) {
      ground.fillStyle = i % 2 ? "#77513625" : "#fff0cc32";
      ground.fillRect(rand() * city.width, rand() * city.height, 1 + rand() * 5, 1 + rand() * 2);
    }
    // The walls, buildings and their shadows never change during a visit.
    ground.lineCap = "butt";
    ground.lineJoin = "miter";
    if (city === maps.taif) {
      ground.fillStyle = "#6c4732";
      ground.fillRect(gate.x - gate.width / 2, gate.y, gate.width, 8);
      for (const wall of [...gateTowers, ...westTowers]) drawWall(ground, wall);
    } else {
      drawWall(ground, { x: city.exit.x - 16, y: city.exit.y - 65, w: 32, h: 28 });
      drawWall(ground, { x: city.exit.x - 16, y: city.exit.y + 37, w: 32, h: 28 });
    }
    for (const wall of city.walls) drawWall(ground, wall);
    for (const place of city.places) drawPlace(ground, place);
    return layer;
  }

  function drawWall(ctx, { x, y, w, h }) {
    ctx.fillStyle = "#68482f45";
    ctx.fillRect(x + 10, y + 10, w, h);
    ctx.fillStyle = "#946b49";
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = "#b78d61";
    ctx.fillRect(x, y, w, h - 8);
    ctx.fillStyle = "#d1ae82";
    const horizontal = w > h;
    for (let d = 0; d < (horizontal ? w : h) - 16; d += 28) {
      ctx.fillRect(x + (horizontal ? d : 0), y + (horizontal ? 0 : d), 15, 11);
    }
  }

  const placeName = place => place.id.startsWith("TE-") ?
    place.id + " · " + (homeRecord(place).owner ? "Dolu" : "Boş") : place.name;

  function drawPlace(ctx, place) {
    const { x, y, w, h, tint, id } = place;
    const center = x + w / 2;
    const image = buildingImages.get(place);
    if (image?.complete && image.naturalWidth) {
      const scale = Math.min(w / image.naturalWidth, h / image.naturalHeight);
      const width = image.naturalWidth * scale, height = image.naturalHeight * scale;
      ctx.drawImage(image, center - width / 2, y + h - height, width, height);
      return;
    }
    ctx.fillStyle = "#5e3e2d44";
    ctx.fillRect(x + 10, y + 12, w, h);
    ctx.fillStyle = tint;
    ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = "#694a35";
    ctx.lineWidth = 5;
    ctx.strokeRect(x + 3, y + 3, w - 6, h - 6);
    ctx.fillStyle = "#f5d7a536";
    ctx.fillRect(x + 10, y + 10, w - 20, h - 30);
    ctx.fillStyle = "#4a3528";
    if (id === "well") {
      ctx.beginPath();
      ctx.arc(center, y + h / 2, 18, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#567875";
      ctx.fillRect(center - 10, y + h / 2 + 3, 20, 5);
    } else {
      // Roof parapets, tiles and front windows give the city buildings depth.
      ctx.fillStyle = "#49302055";
      ctx.fillRect(x + 8, y + h - 30, w - 16, 5);
      ctx.strokeStyle = "#64452e88";
      ctx.lineWidth = 1.5;
      for (let tileY = y + 18; tileY < y + h - 32; tileY += 15) {
        ctx.beginPath();
        ctx.moveTo(x + 12, tileY);
        ctx.lineTo(x + w - 12, tileY);
        ctx.stroke();
      }
      ctx.fillStyle = "#493326";
      ctx.fillRect(x + 20, y + h - 24, 16, 12);
      ctx.fillRect(x + w - 36, y + h - 24, 16, 12);
      ctx.fillRect(center - 18, y + h - 19, 36, 19);
    }
  }

  function drawFieldTent(tent) {
    const { x, y, w, h } = tent;
    ctx.save();
    ctx.fillStyle = "#38271845";
    ctx.beginPath();
    ctx.ellipse(x + w / 2, y + h - 9, w * .46, h * .12, 0, 0, Math.PI * 2);
    ctx.fill();
    if (fieldTentImage.complete && fieldTentImage.naturalWidth) {
      if (player.x > x && player.x < x + w && player.y > y - 35 && player.y < y + h - 12)
        ctx.globalAlpha = .48;
      ctx.drawImage(fieldTentImage, x, y, w, h);
    } else {
      drawPlace(ctx, tent);
    }
    ctx.restore();
  }

  function drawEntrance(place) {
    const { x, y, w, h } = place;
    const center = x + w / 2;
    if (!inView(center, y + h / 2, Math.max(w, h) / 2 + 85)) return;
    ctx.fillStyle = "#382719";
    ctx.font = "600 16px system-ui";
    ctx.textAlign = "center";
    if (!session?.expedition) ctx.fillText(placeName(place), center, y - 10);
    ctx.strokeStyle = nearby === place ? "#fff2a9" : "#7d563bb0";
    ctx.lineWidth = 2;
    if (place.id === "fieldworkshop") {
      const e = window.KervanciUretimCadiri.entrance(place);
      ctx.beginPath();
      ctx.ellipse(e.x, e.y, e.rx, e.ry, 0, 0, Math.PI * 2);
      ctx.stroke();
    } else ctx.strokeRect(center - 46, y + h + 4, 92, 68);
  }

  function splitMountLegs(image, rig) {
    if (mountLegLayers.has(image)) return mountLegLayers.get(image);
    const { width, height } = image;
    const makeLayer = (w = width, h = height) => {
      const canvas = document.createElement("canvas");
      canvas.width = w;
      canvas.height = h;
      return canvas;
    };
    const body = makeLayer();
    const bodyContext = body.getContext("2d");
    bodyContext.drawImage(image, 0, 0);
    bodyContext.globalCompositeOperation = "destination-out";
    const legs = rig.legs.map(([[x, y], phase, outline]) => {
      const columns = outline.map(([px]) => px * width);
      const left = Math.max(0, Math.floor(Math.min(...columns)));
      const top = Math.max(0, Math.floor(Math.min(...outline.map(([, py]) => py)) * height));
      const leg = makeLayer(Math.ceil(Math.max(...columns)) - left, height - top);
      const legContext = leg.getContext("2d");
      legContext.translate(-left, -top);
      const mask = new Path2D();
      outline.forEach(([px, py], i) => {
        if (i === 0) mask.moveTo(px * width, py * height);
        else mask.lineTo(px * width, py * height);
      });
      mask.closePath();
      legContext.clip(mask);
      legContext.drawImage(image, 0, 0);
      // Keep a narrow overlap at the joint as the leg rotates.
      bodyContext.save();
      bodyContext.beginPath();
      bodyContext.rect(0, top + 5, width, height);
      bodyContext.clip();
      bodyContext.fill(mask);
      bodyContext.stroke(mask);
      bodyContext.restore();
      return { layer: leg, left, top, x, y, phase };
    });
    const layers = { body, legs };
    mountLegLayers.set(image, layers);
    return layers;
  }

  function seedCaravanTrail() {
    const heading = player.facing * Math.PI / 4;
    const trailLength = caravanSpacing() * (mounts.list.length - 1);
    for (let step = 0; step < trailLength; step += 6) {
      const distance = Math.min(step + 6, trailLength);
      const x = player.x - Math.cos(heading) * distance;
      const y = player.y - Math.sin(heading) * distance;
      if (blocked(x, y)) break;
      caravanTrail.push({ x, y, distance: -distance });
    }
    caravanTrail.reverse();
    caravanTrail.push({ x: player.x, y: player.y, distance: 0 });
  }

  function recordCaravanStep(distance) {
    const head = caravanTrail.at(-1);
    const total = head.distance + distance;
    caravanTrail.push({ x: player.x, y: player.y, distance: total });
    const spacing = caravanSpacing();
    const cutoff = total - spacing * (mounts.list.length - 1);
    while (caravanTrail.length > 2 && caravanTrail[1].distance < cutoff) caravanTrail.shift();
  }

  function caravanFollowers() {
    if (!riding() || caravanTrail.length < 2) return [];
    const animals = mounts.list.filter((mount, index) => mount && index !== mounts.riding);
    const head = caravanTrail.at(-1);
    let segment = caravanTrail.length - 1;
    const followers = [];
    const spacing = caravanSpacing();
    for (let rank = 1; rank <= animals.length; rank++) {
      const joining = joiningMustang?.onTrail && animals[rank-1]===joiningMustang.mount;
      const distance = joining ? joiningMustang.trail : head.distance - rank * spacing;
      if (distance < caravanTrail[0].distance) break;
      if (rank>1 && animals[rank-2]===joiningMustang?.mount) segment=caravanTrail.length-1;
      while (segment > 1 && caravanTrail[segment - 1].distance > distance) segment--;
      const from = caravanTrail[segment - 1];
      const to = caravanTrail[segment];
      const fraction = (distance - from.distance) / (to.distance - from.distance);
      const heading = Math.atan2(to.y - from.y, to.x - from.x);
      const mount = animals[rank - 1];
      followers.push({
        x: from.x + (to.x - from.x) * fraction,
        y: from.y + (to.y - from.y) * fraction,
        index: banditFacing(heading),
        mount,
        stride: trailStride(mount, distance, rank)
      });
    }
    return followers;
  }

  const caravanMap = () => session?.journey?.here ?? world.region ?? world.map;

  function toggleCaravanSeparation(rejoin) {
    if (special.active || changing || drinkStartedAt !== null) return;
    const parked = mounts.parked;
    if (rejoin) {
      if (!parked) return;
      if (parked.map !== caravanMap() || !parked.animals.some(animal =>
        Math.hypot(player.x - animal.x, player.y - animal.y) <= CARAVAN_REJOIN_DISTANCE)) {
        combatNotice(performance.now(), "Birleştirmek için bıraktığın kervana yaklaş.");
        return;
      }
      for (const animal of parked.animals) mounts.list[animal.slot] = animal.mount;
      delete mounts.parked;
      combatNotice(performance.now(), "Kervan yeniden bir arada.");
    } else {
      if (parked || !riding() || mounts.list.filter(Boolean).length < 2) return;
      if (!caravanTrail.length) seedCaravanTrail();
      const poses = caravanFollowers();
      const tail = caravanTrail[0];
      const animals = [];
      mounts.list.forEach((mount, slot) => {
        if (!mount || slot === mounts.riding) return;
        const { x, y, index, stride } = poses.find(pose => pose.mount === mount) ?? {
          x: tail.x, y: tail.y, index: (player.facing + 2) % 8, stride: 0
        };
        animals.push({ slot, mount, x, y, index, stride });
        mounts.list[slot] = null;
      });
      mounts.parked = { map: caravanMap(), animals };
      selectedMount = mounts.riding;
      mounts.inventory = mounts.list[selectedMount].inventory;
      combatNotice(performance.now(), "Kervan burada kaldı. Yaklaşınca Shift + 9 ile birleştir.");
    }
    caravanTrail.length = 0;
    travelWithCaravan();
    renderMount();
    storePosition();
  }

  function drawTurningMount({ x, y, turn: { index, tilt } }, drawPose) {
    if (!tilt) {
      drawPose(index);
      return;
    }
    ctx.save();
    ctx.translate(x, y + 14);
    ctx.rotate(tilt);
    ctx.translate(-x, -(y + 14));
    drawPose(index);
    ctx.restore();
  }

  function drawCaravanMount({ x, y, stride, mount }, index, moving = walking) {
    const frame = mountView(mount, index);
    if (!frame) return;
    const { view, image, rig } = frame;
    ctx.save();
    ctx.translate(x, y);
    ctx.beginPath();
    const { shadow } = view;
    ctx.ellipse(shadow.x, 14 + shadow.y, shadow.radius, 7, shadow.angle, 0, Math.PI * 2);
    ctx.fillStyle = "#37261755";
    ctx.fill();
    const left = -view.width / 2;
    const top = 14 - view.height;
    if (moving) drawWalkingMount(image, index, view, rig, left, top, bodyBob(stride, moving), stride);
    else ctx.drawImage(image, left, top, view.width, view.height);
    ctx.restore();
  }

  function caravanHitches({ x, y, mount, stride, rider }, index) {
    const painted = rider && selectedCharacter === "mustafa" ? mustafaMountView(mount, index) : null;
    const frame = painted ?? mountView(mount, index);
    if (!frame) return null;
    const { view } = frame;
    const bob = bodyBob(stride, walking);
    const anchor = ([u, v]) => ({
      x: x + (u - .5) * view.width,
      y: y + 14 - (1 - v) * view.height + bob
    });
    return { rear: anchor(view.hitch), halter: anchor(view.muzzle) };
  }

  function turningCaravanHitches(animal) {
    const { index, tilt } = animal.turn;
    const hitches = caravanHitches(animal, index);
    if (!hitches || !tilt) return hitches;
    const groundY = animal.y + 14;
    const cos = Math.cos(tilt);
    const sin = Math.sin(tilt);
    const rotate = point => {
      const dx = point.x - animal.x;
      const dy = point.y - groundY;
      return { x: animal.x + dx * cos - dy * sin, y: groundY + dx * sin + dy * cos };
    };
    return { rear: rotate(hitches.rear), halter: rotate(hitches.halter) };
  }

  function drawCaravanRopes(leader, followers) {
    if (!followers.length) return;
    ctx.save();
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    let previous = leader ? turningCaravanHitches(leader) : null;
    for (const follower of followers) {
      const current = turningCaravanHitches(follower);
      const from = previous?.rear;
      const to = current?.halter;
      previous = current;
      if (!from || !to) continue;
      const sway = walking ? Math.sin(follower.stride * 1.7) * 1.5 : 0;
      const midX = (from.x + to.x) / 2;
      const midY = (from.y + to.y) / 2 + 3 + sway;
      ctx.beginPath();
      ctx.moveTo(from.x, from.y);
      ctx.quadraticCurveTo(midX, midY, to.x, to.y);
      ctx.strokeStyle = "#3c2718";
      ctx.lineWidth = 3.5;
      ctx.stroke();
      ctx.strokeStyle = "#d2aa70";
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawWalkingMount(image, index, view, rig, left, top, bob, stride) {
    const { body, legs } = splitMountLegs(image, rig);
    const heading = index * Math.PI / 4;
    for (const leg of legs) {
      const cycle = stride + leg.phase * Math.PI / 2;
      const swing = Math.cos(cycle);
      const lift = Math.max(0, Math.sin(cycle));
      const jointX = leg.x * view.width;
      const jointY = leg.y * view.height;
      ctx.save();
      ctx.translate(left + jointX, top + jointY + bob);
      ctx.rotate(Math.sin(heading) * swing * rig.legRotation);
      // Shorten the projected leg during its airborne phase.
      ctx.scale(1, 1 + Math.cos(heading) * swing * rig.legSwing - lift * rig.legLift -
        bob / Math.max(12, view.height - jointY));
      ctx.scale(view.width / body.width, view.height / body.height);
      ctx.drawImage(leg.layer, leg.left - leg.x * body.width, leg.top - leg.y * body.height);
      ctx.restore();
    }
    ctx.drawImage(body, left, top + bob, view.width, view.height);
  }

  function drawMountedPlayer(now, leader, index) {
    const { mount, stride } = leader;
    const painted = selectedCharacter === "mustafa" ? mustafaMountView(mount, index) : null;
    const frame = painted ?? mountView(mount, index);
    if (!frame) return;
    const { view, image: animal, rig } = frame;
    const [letter, flip] = poses[(index + 6) % 8];
    const rider = sprites[letter];
    if (!painted && !rider.naturalWidth) return;
    const left = -view.width / 2;
    const top = 14 - view.height;
    const bob = bodyBob(stride, walking);
    const seat = riderSeat(view, left, top, stride, walking);
    const tug = lasso.tug;
    const angle = (index-2)*Math.PI/4;
    const recoil = tug ? {pivot:painted ? top+43+seat.bob : seat.y,
      shear:.18*tug*Math.cos(angle), stretch:.10*tug*Math.sin(angle)} : null;
    if (selectedItem() === "lasso" && mountSpecies(mount).group === "horses")
      leader.hand = window.KervanciLasso.grip(player,index,leader.turn.tilt,seat,top,painted,recoil,mount.type);
    function leanBack() {
      ctx.translate(0,recoil.pivot);
      ctx.transform(1,0,recoil.shear,1+recoil.stretch,0,0);
      ctx.translate(0,-recoil.pivot);
    }
    ctx.save();
    ctx.translate(player.x, player.y);
    ctx.beginPath();
    const shadow = view.shadow;
    ctx.ellipse(shadow.x, 14 + shadow.y, shadow.radius, 7, shadow.angle, 0, Math.PI * 2);
    ctx.fillStyle = "#37261755";
    ctx.fill();
    if (now - playerHitAt < 210) ctx.filter = "brightness(1.4)";
    const drawMount = () => {
      if (walking) drawWalkingMount(animal, index, view, rig, left, top, bob, stride);
      else ctx.drawImage(animal, left, top, view.width, view.height);
    };
    if (painted) {
      if (!recoil) drawMount();
      else {
        // Mustafa and his horse share a sprite. Only the upper body leans back.
        for (const upper of [false,true]) {
          ctx.save();
          ctx.beginPath();
          ctx.rect(left-16,recoil.pivot,view.width+32,upper ? -view.height : view.height);
          ctx.clip();
          if (upper) leanBack();
          drawMount();
          ctx.restore();
        }
      }
      ctx.restore();
      return;
    }
    const { x: seatX, y: seatY, tilt } = seat;
    const width = 42 * rider.naturalWidth / rider.naturalHeight;
    // Feet are cropped into two seated legs, with the torso anchored to the saddle.
    const drawLegs = (profile = false) => {
      ctx.save();
      ctx.translate(seatX, seatY);
      ctx.scale(flip ? -1 : 1, 1);
      const split = Math.floor(rider.naturalHeight * .72);
      const half = Math.floor(rider.naturalWidth / 2);
      if (profile) {
        ctx.drawImage(rider, 0, split, rider.naturalWidth, rider.naturalHeight - split,
          -width * .24, -1, width * .48, 12);
      } else {
        ctx.drawImage(rider, 0, split, half, rider.naturalHeight - split,
          -width * .5 - 1, -2, width * .5, 13);
        ctx.drawImage(rider, half, split, rider.naturalWidth - half, rider.naturalHeight - split,
          1, -2, width * .5, 13);
      }
      ctx.restore();
    };
    if (view.front) drawLegs();
    drawMount();
    if (!view.front) drawLegs(index !== 4);
    ctx.save();
    if (recoil) leanBack();
    ctx.translate(seatX, seatY);
    ctx.rotate(tilt);
    ctx.scale(flip ? -1 : 1, 1);
    const torsoHeight = Math.floor(rider.naturalHeight * .72);
    ctx.drawImage(rider, 0, 0, rider.naturalWidth, torsoHeight,
      -width / 2, -30, width, 30);
    ctx.restore();
    ctx.restore();
  }

  // Start lifting during the existing wait for contact. The harvest clock still owns every hit.
  function mustafaChopPose(now, kind, clip) {
    const impact = clip.duration * clip.contactPhase;
    const pending = kind === swingKind && swingEffectPending;
    const queued = nextSwing !== null && queuedKind === kind && pointer !== null;
    // Fast axes can schedule another swing while the previous blow is still recoiling.
    if (lastChop?.kind === kind && now - lastChop.at < lastChop.recovery) {
      return { facing: lastChop.facing, target: lastChop.target,
        phase: (now - lastChop.at) / lastChop.recovery, repeat: pending || queued };
    }
    if (!pending && !queued) return null;
    const target = pending ? swingTreeTarget : aimedResource();
    const interval = harvest.axeInterval(Date.now(), target, kind);
    const contact = (pending ? swungAt : nextSwing) + impact;
    const until = contact - now;
    const lift = interval * .6;
    if (until > lift) return null;
    let facing = swingFacing;
    if (!pending) {
      const angle = Math.atan2(pointer.y + camera.y - player.y, pointer.x + camera.x - player.x);
      facing = (Math.round(angle / (Math.PI / 4)) + 8) % 8;
    }
    return { facing, phase: -until / lift,
      repeat: lastChop?.kind === kind && contact - lastChop.at <= interval + 32, target };
  }

  function mustafaMiningPose(now, kind, clip) {
    if (swingKind !== kind) return null;
    if (swingEffectPending) {
      const lift = clip.duration * clip.contactPhase;
      const repeat = lastPickHit?.kind === kind && swungAt - lastPickHit.start < clip.cooldown + 80;
      return { facing: swingFacing, mining: true, repeat, phase: (now - swungAt) / lift - 1,
        target: pickContactPoint(aimedResource()) };
    }
    // Start recoil on the frame that actually played the hit, even after a slow frame.
    if (lastPickHit?.start !== swungAt) return null;
    const recovery = Math.max(100, swungAt + clip.cooldown - lastPickHit.at);
    const phase = (now - lastPickHit.at) / recovery;
    if (phase >= 1) return null;
    return { facing: swingFacing, mining: true, phase, target: lastPickHit.point,
      repeat: held && nextSwing !== null && queuedKind === kind };
  }

  function pickContactPoint(rock) {
    if (!rock || kinds[rock.kind].tool !== "pickaxe") return null;
    // Strike the upper face of the ore, just past the right shoulder when facing north.
    return { x: rock.x + (swingFacing === 6 ? 16 : 0), y: rock.y - kinds[rock.kind].h * .28 };
  }

  const playerFootOffset = 15;
  // Original GIF timing repeats every four frames (60, 70, 60, 60 ms).
  const extraEffects = {};
  let honeyVisualAt = -Infinity;
  function drawExtraEffect(key, elapsed, duration, x, y, angle = 0) {
    if (elapsed < 0 || elapsed >= duration) return;
    let sheet = extraEffects[key];
    if (!sheet) {
      sheet = extraEffects[key] = new Image();
      sheet.src = "../../../assets/efekt/" + key + ".webp";
    }
    if (!sheet.naturalWidth) return;
    const ms = elapsed / duration * 3000, t = ms % 250;
    const frame = Math.min(47, Math.floor(ms / 250) * 4 + (t < 60 ? 0 : t < 130 ? 1 : t < 190 ? 2 : 3));
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.globalCompositeOperation = "screen";
    ctx.globalAlpha = Math.min(1, (duration - elapsed) / (duration * .15));
    ctx.drawImage(sheet, frame % 8 * 240, Math.floor(frame / 8) * 135, 240, 135, -85, -48, 170, 96);
    ctx.restore();
  }

  let chiliSheet;
  function drawChiliAura(wallNow) {
    if (!(world.chiliUntil > wallNow)) return;
    if (!chiliSheet) {
      const source = new Image();
      chiliSheet = source;
      source.onload = () => {
        const atlas = document.createElement("canvas");
        atlas.width = source.naturalWidth;
        atlas.height = source.naturalHeight;
        const paint = atlas.getContext("2d");
        paint.drawImage(source, 0, 0);
        // Remove the black matte once and retain the soft flame edges.
        const pixels = paint.getImageData(0, 0, atlas.width, atlas.height);
        const data = pixels.data;
        for (let i = 0; i < data.length; i += 4) {
          const peak = Math.max(data[i], data[i + 1], data[i + 2]);
          data[i + 3] = peak < 10 ? 0 : peak;
          if (peak < 10) continue;
          for (let channel = i; channel < i + 3; channel++) data[channel] *= 255 / peak;
        }
        paint.putImageData(pixels, 0, 0);
        chiliSheet = atlas;
      };
      source.src = "../../../assets/efekt/chili-64.webp";
      return;
    }
    if (chiliSheet.tagName !== "CANVAS") return;
    const elapsed = Math.max(0, harvest.chiliDurationMs - (world.chiliUntil - wallNow));
    const t = elapsed % 250;
    const frame = Math.floor(elapsed / 250) % 16 * 4 + (t < 60 ? 0 : t < 130 ? 1 : t < 190 ? 2 : 3);
    ctx.drawImage(chiliSheet, frame % 8 * 240, Math.floor(frame / 8) * 135, 240, 135,
      player.x - 144, player.y + playerFootOffset - 46, 288, 92);
  }

  function drawPlayer(now, leader) {
    if (leader) {
      drawTurningMount(leader, index => drawMountedPlayer(now, leader, index));
      return;
    }
    const action = special.active;
    const kind = action?.kind ?? selectedKind();
    const tool = heldEquipment(kind);
    const clip = actionClips[kind];
    const isMustafa = selectedCharacter === "mustafa";
    const harvesting = isMustafa && !action && clip?.harvest;
    let strike = null;
    if (harvesting) {
      strike = clip.mining ? mustafaMiningPose(now, kind, clip) : mustafaChopPose(now, kind, clip);
    }
    const bowAimPose = kind === "bow" ? bowCharge?.pose : null;
    const swinging = action || bowAimPose || (!harvesting && isSwinging(kind, now));
    const facing = strike?.facing ?? action?.facing ?? bowAimPose?.facing ?? (swinging ? swingFacing : player.facing);
    const [letter, flip] = poses[facing];
    const image = sprites[letter];
    const runSheet = running ? runSheets[letter] : null;
    const sheet = runSheet?.complete && runSheet.naturalWidth ? runSheet : walkSheets[letter];
    ctx.save();
    ctx.translate(player.x, player.y);
    ctx.fillStyle = "#37261755";
    ctx.beginPath();
    ctx.ellipse(1, playerFootOffset, 16, 7, 0, 0, Math.PI * 2);
    ctx.fill();
    if (now - playerHitAt < 210) {
      ctx.strokeStyle = "#c84135";
      ctx.lineWidth = 2;
      ctx.stroke();
    }
    if (isMustafa && (sittingAt !== null || standingAt !== null)) {
      const sitProgress = sittingAt !== null
        ? (now - sittingAt) / sittingAnimation.sitDuration
        : 1 - (now - standingAt) / sittingAnimation.sitDuration;
      const sipProgress = drinkStartedAt !== null && now >= drinkStartedAt
        ? (now - drinkStartedAt) / drinkClip.duration : null;
      if (sittingAnimation.draw(ctx, player.facing, sitProgress, sipProgress, playerFootOffset + 7)) {
        ctx.restore();
        return;
      }
    }
    const height = 48;
    if (kind === "knife" && !action && isSwinging(kind, now)) {
      drawExtraEffect("knife-special-48", now - swungAt, clip.duration, 0, -5, swingFacing * Math.PI / 4 + Math.PI / 4);
    }
    if (action) {
      ctx.save();
      if (isMustafa && (kind === "sword" || kind === "knife")) ctx.translate(0, -28);
      window.KervanciSpecial.drawTrail(ctx, action);
      ctx.restore();
      const lean = action.kind === "spear" ? 4 * Math.sin(Math.PI * action.phase) : 0;
      ctx.translate(lean * action.dx, lean * action.dy - 2 * Math.sin(Math.PI * action.progress));
    }
    if (isMustafa) {
      ctx.translate(0, height / 2);
      ctx.scale(mustafaScale, mustafaScale);
      ctx.translate(0, -height / 2);
    }
    const mustafaWalk = isMustafa ? mustafaWalks[facing] : null;
    const idle = isMustafa ? mustafaIdles[letter] : null;
    if (isMustafa && (kind === "sword" || kind === "knife") && swinging) {
      strike = { sword: true, facing, aim: swingAngle, spin: action, clip, idle,
        phase: action?.phase ?? (now - swungAt) / clip.duration,
        restAngle: facing * Math.PI / 4 + heldItemPose.restAngleOffset };
    }
    if (isMustafa && kind === "spear" && swinging) {
      const phase = action?.phase ?? (now - swungAt) / clip.duration;
      strike = { spear: true, phase, clip, idle, aim: action?.direction ?? spearPose(phase).angle,
        charge: action, restAngle: facing * Math.PI / 4 + heldItemPose.restAngleOffset };
    }
    if (isMustafa && kind === "bow" && swinging) {
      strike = mustafaBowStrike(bowAimPose ? clip.releasePhase - .0001 : bowAnimationPhase(now), bowAimPose);
    }
    let throwDrawn = false;
    if (isMustafa && kind === "spear" && !action && drinkStartedAt === null) {
      if (spearCharge) {
        const angle = pointer ? Math.atan2(pointer.y + camera.y - player.y, pointer.x + camera.x - player.x) : facing * Math.PI / 4;
        const facing = spearCharge.facing ?? aimFacing(angle);
        const progress = Math.min(1, (now - spearCharge.started) / spearCharge.duration);
        throwDrawn = drawSpearThrow(facing, Math.min(4, Math.floor(progress * 5)));
      } else if (spearThrowPose) {
        const elapsed = now - spearThrowPose.started;
        if (elapsed < SPEAR_THROW_RECOVERY_MS) {
          const frame = elapsed < 80 ? 4 : elapsed < 180 ? 5 : elapsed < 300 ? 6 : 7;
          throwDrawn = drawSpearThrow(spearThrowPose.facing, frame);
        } else spearThrowPose = null;
      }
    }
    let bowDrawn = false;
    if (isMustafa && kind === "bow" && !action && swinging && drinkStartedAt === null) {
      const elapsed = now - swungAt;
      const frame = bowAimPose ? 3 : elapsed < 70 ? 4 : elapsed < 150 ? 5 : elapsed < 260 ? 6 : 7;
      bowDrawn = drawBowShot(bowAimPose?.facing ?? facing, frame);
    }
    if (bowDrawn) {
      // The sheet includes the bow and the nocked arrow.
    } else if (throwDrawn) {
      // The sprite already includes the held spear until the release frame.
    } else if (drinkStartedAt !== null && image.complete && image.naturalWidth) {
      drawDrinkingPlayer(image, (now - drinkStartedAt) / drinkClip.duration);
    } else if (strike && idle.image.naturalWidth) {
      window.KervanciMustafaAnimation.draw(ctx, idle.image, letter, flip, strike, player, tool, drawHeldItem);
    } else if (walking && !swinging && mustafaWalk &&
        mustafaWalk.sheet.naturalWidth === mustafaWalk.width * walkFrames &&
        mustafaWalk.sheet.naturalHeight === 256) {
      const frame = Math.floor(running ? gaitFrame : mustafaWalkDistance * walkFps / player.speed) % walkFrames;
      const { sheet, width: frameWidth, grips, flip } = mustafaWalk;
      const width = height * frameWidth / 256;
      const horizontalScale = flip ? -1 : 1;
      if (running && facing !== 2 && facing !== 6) {
        ctx.translate(0, 20);
        ctx.transform(1, 0, -.09 * horizontalScale, 1, 0, 0);
        ctx.translate(0, -20);
      }
      ctx.save();
      ctx.scale(horizontalScale, 1);
      ctx.drawImage(sheet, frame * frameWidth, 0, frameWidth, 256, -width / 2, -height / 2, width, height);
      ctx.restore();
      if (tool && grips) {
        const [handX, handY] = grips[frame];
        if (kind === "spear") drawCarriedSpear(handX * horizontalScale, handY, facing, frame);
        else drawHeldItem(tool, handX * horizontalScale, handY, facing * Math.PI / 4 + heldItemPose.restAngleOffset, facing);
      }
    } else if (isMustafa && kind === "spear" && !walking && !swinging && idle?.image.naturalWidth) {
      const width = height * idle.image.naturalWidth / idle.image.naturalHeight;
      const handX = idle.handX * (flip ? -1 : 1);
      ctx.save();
      ctx.scale(flip ? -1 : 1, 1);
      ctx.drawImage(idle.image, -width / 2, -height / 2, width, height);
      ctx.restore();
      drawCarriedSpear(handX, idle.handY, facing);
    } else if (isMustafa && kind === "spear" && !walking && !swinging && spearIdleSheet.naturalWidth) {
      drawSpearIdle(facing);
    } else if (!walking && !swinging && idle?.image.naturalWidth) {
      const width = height * idle.image.naturalWidth / idle.image.naturalHeight;
      const horizontalScale = flip ? -1 : 1;
      const handX = idle.handX * horizontalScale;
      const mirrorSword = kind === "sword" && letter === "d" && flip;
      const restOffset = mirrorSword ? -heldItemPose.restAngleOffset : heldItemPose.restAngleOffset;
      const angle = harvesting ? Math.PI / 2 - Math.sign(handX) * .48 : facing * Math.PI / 4 + restOffset;
      const idleTool = mirrorSword ? { ...tool, mirror: -tool.mirror } : tool;
      const behindBody = harvesting && letter !== "c";
      if (behindBody) drawHeldItem(tool, handX, idle.handY, angle, facing);
      ctx.save();
      ctx.scale(horizontalScale, 1);
      ctx.drawImage(idle.image, -width / 2, -height / 2, width, height);
      ctx.restore();
      if (idleTool && !behindBody) drawHeldItem(idleTool, handX, idle.handY, angle, facing);
    } else if (walking && !swinging && sheet.complete && image.naturalWidth &&
        sheet.naturalWidth === image.naturalWidth * walkFrames && sheet.naturalHeight === image.naturalHeight) {
      const index = Math.floor(gaitFrame) % walkFrames;
      const frameWidth = image.naturalWidth;
      const frameHeight = image.naturalHeight;
      const width = height * frameWidth / frameHeight;
      if (running) {
        // Lean into travel around the feet. Apply to both the character and the grip.
        const direction = facing * Math.PI / 4;
        if (letter === "c") ctx.translate(0, runBodyBob[index] * .7);
        ctx.translate(0, 20);
        ctx.transform(1, 0, -.13 * Math.cos(direction), 1 - .06 * Math.sin(direction), 0, 0);
        ctx.translate(0, -20);
      }
      if (tool) {
        const grip = walkingGrip(facing, flip, index, frameWidth, frameHeight, sheet === runSheet);
        drawHeldItem(tool, ...grip, facing * Math.PI / 4 + heldItemPose.restAngleOffset, facing);
      }
      ctx.scale(flip ? -1 : 1, 1);
      ctx.drawImage(sheet, index * frameWidth, 0, frameWidth, frameHeight,
        -width / 2, -height / 2, width, height);
    } else if (image.complete && image.naturalWidth) {
      if (tool) {
        let phase = action?.phase ?? (swinging ? (now - swungAt) / clip.duration : null);
        if (kind === "bow" && swinging) {
          phase = bowAimPose ? clip.releasePhase - .0001 : bowAnimationPhase(now);
        }
        drawArmedPlayer(image, facing, flip, kind, phase);
      } else {
        const width = height * image.naturalWidth / image.naturalHeight;
        ctx.scale(flip ? -1 : 1, 1);
        ctx.drawImage(image, -width / 2, -height / 2, width, height);
      }
    }
    ctx.restore();
  }

  function startSitting(now) {
    const remaining = standingAt === null ? 0 : Math.max(0, sittingAnimation.sitDuration - (now - standingAt));
    sittingAt = now - remaining;
    standingAt = null;
    keys.clear();
    pickCharge = bowCharge = spearCharge = null;
    held = false;
    walking = false;
    mining = null;
    nextSwing = null;
    swingKind = null;
    swingEffectPending = false;
    meleeHitPending = false;
    stopFootsteps();
  }

  function startDrinking(now) {
    moveOrder = null;
    drinkSipPlayed = false;
    if (selectedCharacter === "mustafa") {
      if (riding()) toggleRide(mounts.riding);
      if (sittingAt === null) startSitting(now);
      drinkStartedAt = Math.max(now, sittingAt + sittingAnimation.sitDuration);
    } else {
      drinkStartedAt = now;
      player.facing = drinkClip.facing;
      held = walking = false;
      nextSwing = swingKind = null;
      swingEffectPending = meleeHitPending = false;
      stopFootsteps();
    }
    notice.textContent = "Su içiyorsun…";
    notice.hidden = false;
    noticeUntil = drinkStartedAt + drinkClip.duration;
  }

  function drinkAtShore(now) {
    const { target } = moveOrder;
    moveOrder = null;
    if (mapTest.environment.nearWater(player.x, player.y)?.id !== "well") {
      combatNotice(now, "Kaynakta yeterli su kalmadı.");
      return;
    }
    player.facing = aimFacing(Math.atan2(target.y - player.y, target.x - player.x), player.facing);
    startDrinking(now);
  }

  function finishDrinking(now) {
    if (drinkStartedAt === null) return;
    const elapsed = now - drinkStartedAt;
    if (!drinkSipPlayed && elapsed >= drinkClip.duration * drinkClip.sipEnd) {
      drinkSipPlayed = true;
      playOneShot(drinkSip);
    }
    if (elapsed < drinkClip.duration) return;
    drinkStartedAt = null;
    if (mapTest && !mapTest.environment.drink()) return combatNotice(now, "Kaynakta yeterli su kalmadı.");
    state.stats.thirst.current = state.stats.thirst.max;
    const waterDrawn = waterCaravanAtWell();
    storePosition();
    window.dispatchEvent(new CustomEvent("kervanci-stat-change", { detail: "thirst" }));
    harvest.render();
    notice.textContent = waterDrawn > 0
      ? "Susuzluk göstergen doldu. Binekler " +
        (waterDrawn < .01 ? "0,01’den az" : waterDrawn.toLocaleString("tr-TR", { maximumFractionDigits: 2 })) +
        " birim su içti."
      : "Susuzluk göstergen doldu. Kervandaki kırbalar dolduruldu.";
    notice.hidden = false;
    noticeUntil = now + 1500;
  }

  function walkingGrip(facing, flip, index, width, height, runFrame) {
    if (facing === 0) return eastWalkGrips[index];
    if (facing === 4) return westWalkGrips[index];
    const [x, y] = rightArms[facing].grip;
    const scale = 48 / height;
    const armSteps = runFrame ? runArmSteps : walkArmSteps;
    const bodyBob = runFrame ? runBodyBob : walkBodyBob;
    const armOffset = armSteps[index] * (x < width / 2 ? -1 : 1);
    return [(x - width / 2) * scale * (flip ? -1 : 1),
      (y + bodyBob[index] + armOffset - height / 2) * scale];
  }

  function isSwinging(kind, now) {
    if (kind === "bow" && swingKind === "bow") return bowAnimationPhase(now) < 1;
    return kind === swingKind && now - swungAt < (actionClips[kind]?.duration ?? 0);
  }

  function bowAnimationPhase(now) {
    const clip = actionClips.bow;
    return (now - swungAt) / clip.duration + (rainShot ? 0 : clip.releasePhase);
  }

  function canUseClip(clip) {
    if (riding() || special.active || sittingAt !== null || standingAt !== null) return false;
    return clip && harvest.weaponUsable(harvest.equippedWeapon()) && harvest.durability(harvest.equippedWeapon()) > 0 &&
      (!clip.map || world.map === clip.map) && !playerBusy();
  }

  function unlock() {
    if (moveOrder?.pursuit) moveOrder = null;
    lock = null;
  }

  function selectEnemy(enemy) {
    nextSwing = mining = null;
    held = false;
    lock = { enemy, item: selectedItem(), repath: 0 };
  }

  function wildlifeAirborne(enemy) {
    return enemy.type === "stork" || enemy.type === "crow" || enemy.type === "hawk" || enemy.type === "lark" ||
      enemy.type === "oriole" || enemy.type === "kingfisher" ||
      (enemy.type === "partridge" && enemy.state === "flight");
  }
  function wildlifeBodyOffset(enemy) {
    if (enemy.type === "partridge") return enemy.state === "flight" ? enemy.bodyHeight : 28;
    return enemy.bodyHeight ?? 12;
  }
  function wildlifeHitRadiusX(enemy) {
    return enemy.type === "hawk" ? 46 : enemy.type === "oriole" || enemy.type === "kingfisher" ? 28 :
      enemy.type === "partridge" ? (enemy.state === "flight" ? 20 : 12) : enemy.radius;
  }
  function wildlifeHitRadiusY(enemy) {
    if (enemy.type === "hawk") return 46;
    if (enemy.type === "stork") return 38;
    if (enemy.type === "crow") return 30;
    if (enemy.type === "lark") return 32;
    if (enemy.type === "oriole" || enemy.type === "kingfisher") return 26;
    if (enemy.type === "partridge") return enemy.state === "flight" ? 20 : 15;
    return enemy.bodyHeight ? Math.max(8, enemy.bodyHeight * .83) : 14;
  }

  function pursue(now) {
    if (!lock) return;
    const { enemy, item } = lock;
    const kind = selectedKind(), clip = actionClips[kind];
    if (item !== selectedItem() || !combatTargets.includes(enemy) || !targetVisible(enemy) ||
        enemy.hp <= 0 || !canUseClip(clip) || document.hidden || rain.pending ||
        movementKeys.some(key => keys.has(key))) return unlock();
    const bow = kind === "bow";
    const point = { x: enemy.x, y: enemy.y };
    if (bow || (kind === "spear" && (enemy === deer || wildlifeAirborne(enemy))))
      point.y -= enemy.isBandit ? 30 : enemy === deer ? deerBody.height : wildlifeBodyOffset(enemy);
    const dx = point.x - player.x, dy = point.y - player.y;
    const distance = Math.hypot(dx, dy);
    const reach = bow ? arrowRange : meleeReach[kind] + enemy.radius;
    if (distance > Math.max(720, reach + 120)) return unlock();
    if (bow && !harvest.count("arrow")) {
      unlock();
      return showNoArrows(now);
    }
    if (distance > reach) {
      if (now < lock.repath) return;
      lock.repath = now + 300;
      const stop = bow ? reach * .85 : reach - 3;
      const goal = { x: point.x - dx * stop / distance, y: point.y - dy * stop / distance };
      const path = sittingAnimation.routeToPoint(player, goal, blocked);
      if (!path) {
        unlock();
        return combatNotice(now, "Hedefe giden yol kapalı.");
      }
      moveOrder = { path, pursuit: true };
      return;
    }
    moveOrder = null;
    player.facing = (Math.round(Math.atan2(dy, dx) / (Math.PI / 4)) + 8) % 8;
    if (meleeHitPending || swingEffectPending || now < swungAt + swingCooldown(swingKind)) return;
    const shot = bow && { arcHeight: bowTrajectory.DEFAULT_ARC };
    if (bow) {
      bowPreview(shot, point);
      if (shot.path.blocked) {
        unlock();
        return combatNotice(now, "Atış yolu kapalı.");
      }
    }
    beginSwing(now, kind, clip, point);
    lockedSwing = enemy;
    if (bow) {
      swingEffectPending = false;
      looseArrow(now, shot.path);
    }
  }

  function attack(now) {
    const kind = selectedKind();
    const clip = actionClips[kind];
    if (rain.pending && (kind !== "bow" || !canUseClip(clip) || document.hidden)) rain.clear();
    if (!canUseClip(clip) || !harvest.canUsePickaxe(kind) || document.hidden) {
      mining = null;
      nextSwing = null;
      swingEffectPending = false;
      meleeHitPending = false;
      return;
    }
    if (kind !== swingKind || selectedItem() !== swingItem) {
      swingEffectPending = false;
      meleeHitPending = false;
    }
    const swingAge = now - swungAt;
    const effectAt = clip.duration * (clip.releasePhase ?? clip.contactPhase);
    updateMining(now, kind, clip);
    if (swingEffectPending && swingAge >= effectAt) {
      swingEffectPending = false;
      if (clip.harvest) {
        if (world.map === "rural" || (desert && !clip.mining)) {
          if (clip.mining) {
            const rock = pickStrike ? null : aimedResource();
            if (selectedCharacter === "mustafa") {
              lastPickHit = { kind, start: swungAt, at: now, point: pickContactPoint(rock) };
            }
            if (rock && kinds[rock.kind].tool === "pickaxe") {
              const sound = resourceArt[rock.kind].sound;
              if (sound) playOneShot(sound);
              hitTimes.set(rock, now);
            }
            if (pickStrike) strikeEnemy(now);
            else startMining(now, kind);
          }
          else {
            const target = resourceInReach(swingAngle);
            if (selectedCharacter === "mustafa") {
              lastChop = { kind, facing: swingFacing, at: swungAt + effectAt, target,
                recovery: harvest.axeInterval(Date.now(), target, kind) * .4 };
            }
            const contactAt = target && target === swingTreeTarget
              ? performance.timeOrigin + swungAt + effectAt : Date.now();
            if (target?.kind === "wood") collectResource(target, now, kind, contactAt);
            else if (!swingTreeTarget) strikeEnemy(now);
          }
        }
      } else if (kind === "bow" || swingAge < clip.duration) {
        // A slow frame during a fullscreen transition can skip the entire release window.
        clip.release(now);
      }
    }
    if (meleeHitPending && swingAge >= clip.duration * clip.contactPhase) {
      meleeHitPending = false;
      if (swingAge < clip.duration) clip.attack(now);
    }
    if (nextSwing === null || now < nextSwing) return;
    if (queuedKind !== kind || (clip.mining && !held)) {
      nextSwing = null;
      return;
    }
    let start = now;
    let interval = swingCooldown(kind);
    const chopping = clip.harvest && !clip.mining && hasTrees();
    const tree = chopping ? aimedResource() : null;
    const treeTarget = tree?.kind === "wood" ? tree : null;
    if (chopping) {
      // A fast repeat must not replace a swing before its contact frame.
      if (swingEffectPending && swingTreeTarget) return;
      if (treeTarget && !harvest.treeCutProfile(treeTarget, kind)) {
        showRequiredAxe(treeTarget, now);
        nextSwing = null;
        return;
      }
      interval = harvest.axeInterval(Date.now(), treeTarget, kind);
      if (treeTarget) {
        // Keep the scheduled cadence across normal frame delays without replaying missed swings.
        start = Math.max(nextSwing, now - 32, (world.lastHit || 0) + interval - performance.timeOrigin - effectAt);
      } else {
        start = Math.max(now, now + (world.lastHit || 0) + interval - Date.now() - Math.ceil(effectAt));
      }
      if (start > now) {
        nextSwing = start;
        return;
      }
    }
    nextSwing = clip.repeat && held && (chopping || world.map === "rural") ?
      start + interval : null;
    const point = pointer && { x: pointer.x + camera.x, y: pointer.y + camera.y };
    beginSwing(start, kind, clip, point);
    swingTreeTarget = treeTarget;
  }

  function beginSwing(now, kind, clip, point) {
    lockedSwing = null;
    swungAt = now;
    swingTreeTarget = null;
    swingKind = kind;
    swingItem = selectedItem();
    pickStrike = false;
    rainShot = rain.pending;
    swingAngle = point && (point.x !== player.x || point.y !== player.y)
      ? Math.atan2(point.y - player.y, point.x - player.x)
      : player.facing * Math.PI / 4;
    swingFacing = (Math.round(swingAngle / (Math.PI / 4)) + 8) % 8;
    aimTarget = kind === "bow" || kind === "spear" ? point : null;
    player.facing = swingFacing;
    swingEffectPending = clip.harvest || Boolean(clip.release);
    meleeHitPending = Boolean(clip.attack);
  }

  let lastToolCombatHit = -Infinity;
  function strikeEnemy(now) {
    if (lockedSwing) {
      if (targetVisible(lockedSwing)) strikeTarget(lockedSwing, now);
      return;
    }
    const weapon = harvest.items[swingItem]?.weapon;
    if (weapon === "knife" && (world.map === "rural" || desert)) {
      const corpse = wildlife.find(animal => {
        if (animal.hp || animal.hidden || !Object.keys(animal.drops || {}).some(kind => harvest.items[kind]?.knifeLoot)) return false;
        const dx = animal.x - player.x, dy = animal.y - player.y;
        return Math.hypot(dx, dy) <= meleeReach.knife + animal.radius && swordArcContains(dx, dy, animal.radius);
      });
      if (corpse) {
        const kind = Object.keys(corpse.drops).find(id => harvest.items[id]?.knifeLoot);
        const wear = harvest.wearRecord(harvest.equippedWeapon());
        if (wear.remaining > 0) {
          const taken = harvest.addItem(kind, 1);
          if (taken) {
            delete corpse.drops[kind];
            if (!Object.keys(corpse.drops).length) corpse.drops = null;
            harvest.wearEquipment(wear, 1);
            storePosition();
          }
          notice.textContent = taken ? "+1 " + harvest.items[kind].name : "Çantada yer yok.";
          notice.hidden = false;
          noticeUntil = now + 1750;
        }
        return;
      }
      const plant = resourceInReach(swingAngle, "knife");
      if (plant) {
        collectResource(plant, now, swingItem);
        return;
      }
    }
    const combatInterval = weapon === "axe" || weapon === "pickaxe" ? 1200 : 0;
    if (combatInterval && now - lastToolCombatHit < combatInterval) return;
    if (combatInterval) lastToolCombatHit = now;
    for (const target of combatTargets) {
      if (targetVisible(target)) strikeTarget(target, now);
    }
  }

  function strikeTarget(enemy, now) {
    if (enemy.type === "stork" || enemy.type === "crow" || enemy.type === "hawk" || enemy.type === "lark" ||
        enemy.type === "oriole" || enemy.type === "kingfisher" ||
        (enemy.type === "partridge" && enemy.state === "flight")) return;
    const dx = enemy.x - player.x;
    const dy = enemy.y - player.y;
    const distance = Math.hypot(dx, dy);
    const weapon = harvest.items[swingItem]?.weapon;
    const reach = meleeReach[weapon] ?? meleeReach.sword;
    if (distance > reach + enemy.radius) return;
    if (!swordArcContains(dx, dy, enemy.radius) &&
        !(enemy === deer && swordArcContains(dx, dy - deerBody.height, deerBody.radiusX))) return;
    if ((enemy === deer || herds || city.landscape) && distance > 0) {
      const ray = { x: player.x, y: player.y, dx: dx / distance, dy: dy / distance };
      if (firstResourceContact(ray) <= Math.max(0, distance - enemy.radius)) return;
    }
    const item = harvest.items[swingItem];
    hitWithWeapon(enemy, item.weapon, now, swordImpact, item.damage);
  }

  function swordArcContains(dx, dy, radius) {
    const angle = Math.atan2(dy, dx) - swingAngle;
    const offset = Math.abs(Math.atan2(Math.sin(angle), Math.cos(angle)));
    const spread = Math.asin(Math.min(radius / Math.max(Math.hypot(dx, dy), 1), 1));
    return offset <= swordHalfArc + spread;
  }

  function thrustEnemy(now) {
    const { x, y, angle } = spearPose(actionClips.spear.contactPhase);
    const ray = { x: player.x + x, y: player.y + y, dx: Math.cos(angle), dy: Math.sin(angle) };
    const spear = equipment.spear;
    const reach = meleeReach.spear;
    const { target, distance } = firstEnemyContact(ray);
    if (target && distance <= reach && distance < firstResourceContact(ray)) {
      hitWithWeapon(target, "spear", now, spearImpact, harvest.items[swingItem].damage);
    }
  }

  function hitWithWeapon(target, weapon, now, sound, amount, wear = harvest.wearRecord(harvest.equippedWeapon())) {
    if (wildlifeAirborne(target) && weapon !== "spear" && weapon !== "arrow") return;
    if (wear.remaining <= 0) return;
    hitCombatTarget(target, weapon, now, sound, amount, wear.weaponTier);
    harvest.wearEquipment(wear, 1);
  }

  function hitCombatTarget(target, weapon, now, sound, amount, tier = 1) {
    const hpBefore = target.hp;
    const shield = harvest.items["shield" + target.shieldTier];
    const remaining = target.shieldDurability ?? shield?.maxDurability ?? 0;
    const attackDamage = combat.attackDamage(amount, state.stats.strength.current, world.maxDamageBonuses, state);
    const damage = harvest.damageAfterArmor(attackDamage, weapon, target.shieldTier, remaining, target.strength);
    if (shield && attackDamage > damage) target.shieldDurability = Math.max(0, remaining - (attackDamage - damage));
    applyCombatDamage(target, weapon, now, sound, damage);
    if (weapon === "spear" && hpBefore > 0 && target.hp === 0) {
      const type = target.type ?? (target === fox ? "fox" : target === pars ? "leopard" : target === lion ? "lion" : null);
      const intestine = harvest.animalIntestines[type];
      if (intestine) (target.drops ||= {})[intestine] = 1;
    }
    const xpDamage = combat.combatXpDamage(amount, weapon, shield, remaining, hpBefore - target.hp);
    harvest.awardCombatXp(weapon === "arrow" ? "bow" : weapon, xpDamage, tier);
  }

  function applyCombatDamage(target, weapon, now, sound, damage) {
    if (!damage) return;
    if (weapon === "axe" || weapon === "knife" || weapon === "pickaxe") weapon = "sword";
    const herd = herds || (target.def && localHerd);
    if (herd && !target.isBandit) {
      if (herd.hit(target, damage, weapon, now) && sound) playOneShot(sound);
      return;
    }
    if (wildlife.includes(target)) {
      if (!target.hp || damage <= 0) return;
      target.hp = Math.max(0, target.hp - damage);
      target.hitAt = now;
      if (!target.hp) target.deadAt = now;
      if (sound) playOneShot(sound);
      return;
    }
    if (target !== deer) {
      damageEnemy(now, sound, target, damage);
    } else if (damage > 0 && deer.hit(weapon, now, damage) && sound) {
      playOneShot(sound);
    }
  }

  function attachWildlifeArrow(target, point, now, spearStack = null) {
    const facing = (target.row - 2) * Math.PI / 4;
    const body = target.frame(now);
    const x = point.x - body.x, y = (point.y - body.y) / .65;
    // Keep the tip embedded even when the contact was at the hitbox edge.
    const inset = (target === pars ? 6 : 3) / Math.max(1, Math.hypot(x, y));
    const c = Math.cos(facing), s = Math.sin(facing);
    const ax = Math.cos(point.angle), ay = Math.sin(point.angle) / .65;
    (target.attachedArrows ||= []).push({
      x: (x * c + y * s) * Math.min(1, inset), y: (-x * s + y * c) * Math.min(1, inset),
      dx: ax * c + ay * s, dy: -ax * s + ay * c, spear: Boolean(spearStack), spearStack
    });
  }

  function drawWildlifeArrows(target, body) {
    if (!body || !target.attachedArrows?.length) return;
    const angle = (target.row - 2) * Math.PI / 4;
    const c = Math.cos(angle), s = Math.sin(angle);
    for (const arrow of target.attachedArrows || []) {
      const x = body.x + arrow.x * c - arrow.y * s;
      const y = body.y + .65 * (arrow.x * s + arrow.y * c);
      const dx = arrow.dx * c - arrow.dy * s;
      const dy = .65 * (arrow.dx * s + arrow.dy * c);
      const direction = Math.atan2(dy, dx);
      if (arrow.spear) {
        const reach = 80 / 160 * equipment.spear.mustafaHeight * mustafaScale;
        drawThrownSpear(x - Math.cos(direction) * reach, y - Math.sin(direction) * reach, direction);
      } else drawArrow(x, y, direction);
    }
  }

  const SPEAR_PICKUP_MS = 2000;
  let spearPickup = null;
  function nearbyEmbeddedSpear(now) {
    if (world.map !== "rural" && !desert) return null;
    for (const item of deer.spearDrops || []) {
      if (Math.hypot(player.x - item.x, player.y - item.y) <= player.radius + 34)
        return { animal: deer, item, x: item.x, y: item.y };
    }
    for (const animal of wildlife) {
      if (animal.hp || !animal.attachedArrows?.some(a => a.spear)) continue;
      const body = animal.frame(now);
      const angle = (animal.row - 2) * Math.PI / 4;
      const c = Math.cos(angle), s = Math.sin(angle);
      for (const item of animal.attachedArrows) {
        if (!item.spear) continue;
        const x = body.x + item.x * c - item.y * s;
        const y = body.y + .65 * (item.x * s + item.y * c);
        if (Math.hypot(player.x - x, player.y - y) <= player.radius + 34) return { animal, item, x, y };
      }
    }
    return null;
  }
  function updateSpearPickup(now) {
    const found = !playerBusy() && !changing && !document.hidden && nearbyEmbeddedSpear(now);
    if (!spearPickup || !found || found.item !== spearPickup.item) {
      spearPickup = null;
      return;
    }
    if (now - spearPickup.started < SPEAR_PICKUP_MS) return;
    const stack = found.item.spearStack ?? { kind: typeof found.item.spear === "string" ? found.item.spear : "spear" };
    if (harvest.recoverEquipment(stack)) {
      const drops = found.animal === deer ? deer.spearDrops : found.animal.attachedArrows;
      drops.splice(drops.indexOf(found.item), 1);
      save();
      harvest.render();
      combatNotice(now, "+1 m\u0131zrak");
    }
    spearPickup = null;
  }
  function drawSpearPickup(now) {
    const found = nearbyEmbeddedSpear(now);
    if (!found || playerBusy()) return;
    const key = nearby?.to ? "Y" : "E";
    const progress = spearPickup?.item === found.item ? Math.min(1, (now - spearPickup.started) / SPEAR_PICKUP_MS) : 0;
    ctx.save();
    ctx.translate(found.x, found.y - 24);
    ctx.fillStyle = "#322318df";
    ctx.beginPath(); ctx.arc(0, 0, 11, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "#f4d187"; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.arc(0, 0, 10, -Math.PI / 2, -Math.PI / 2 + progress * Math.PI * 2); ctx.stroke();
    ctx.fillStyle = "#fff1ca"; ctx.font = "bold 11px system-ui"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillText(key, 0, 0);
    ctx.restore();
  }

  function damageEnemy(now, impactSound, target, damage = 1) {
    target.hp = Math.max(0, target.hp - damage);
    target.hitAt = now;
    if (impactSound) playOneShot(impactSound);
    if (target.isBandit) {
      const bandit = target;
      if (!bandit.hp) {
        bandit.attackAt = 0;
        bandit.respawnAt = now + (mapTest ? 60000 : 20000);
        for (let i = 0; i < 3; i++) {
          const angle = i * Math.PI * 2 / 3;
          dirhemDrops.push(loot.mark({
            x: bandit.x + Math.cos(angle) * 12,
            y: bandit.y + Math.sin(angle) * 8,
            amount: 3
          }, Date.now()));
        }
        save();
      }
      return;
    }
    if (enemy.hp === 0) {
      enemy.respawnAt = now + 12000;
      enemy.attackAt = 0;
      const drop = loot.mark({ x: enemy.x, y: enemy.y, amount: enemyStats.reward },
        Date.now(), deathFx.coinRelease + deathFx.coinFlight);
      const grains = Array.from({ length: 22 }, (_, index) => {
        const angle = index * Math.PI * 2 / 22 + Math.random() * .3;
        const distance = 10 + Math.random() * 20;
        return {
          dx: Math.cos(angle) * distance, dy: Math.sin(angle) * distance * .55,
          size: 1 + Math.random() * 2, lift: 5 + Math.random() * 12,
          color: sandColors[index % sandColors.length]
        };
      });
      enemyDeath = { at: now, drop, grains };
      playOneShot(sandBurst);
      dirhemDrops.push(drop);
      save();
    }
  }

  function handAnchor(facing) {
    const [letter, flip] = poses[facing];
    const image = sprites[letter];
    const [gx, gy] = rightArms[facing].grip;
    // Keep the aim point consistent even before the character art loads.
    const width = image.naturalWidth || 72;
    const height = image.naturalHeight || 103;
    return {
      x: (gx - width / 2) * (flip ? -1 : 1) * 48 / height,
      y: (gy - height / 2) * 48 / height
    };
  }

  function bowAim(lift = 0, pose = null) {
    const { x, y } = handAnchor(pose?.facing ?? swingFacing);
    const direction = pose?.direction ?? swingAngle;
    const origin = { x: x + Math.cos(direction) * 16, y: y + Math.sin(direction) * 16 };
    const angle = aimFromOrigin(origin, direction, pose?.target ?? aimTarget);
    return { x: origin.x, y: origin.y - lift * 9, angle: angle - Math.cos(angle) * lift * .55 };
  }

  function mustafaBowStrike(phase, pose = null) {
    const facing = pose?.facing ?? swingFacing;
    const rain = !pose && rainShot;
    const [letter] = poses[facing];
    return { bow: true, phase, clip: actionClips.bow, idle: mustafaIdles[letter],
      restAngle: facing * Math.PI / 4 + heldItemPose.restAngleOffset,
      aim: bowAim(rain ? 1 : 0, pose).angle, rain, drawArrow, arrowLength };
  }

  // Project the nocked arrow's tip from Mustafa's local coordinates into the world.
  function mustafaReleasePoint(aimPose = null) {
    const animation = window.KervanciMustafaAnimation;
    const [, flip] = poses[aimPose?.facing ?? swingFacing];
    const pose = animation.bowPose(mustafaBowStrike(actionClips.bow.releasePhase, aimPose), flip);
    const tip = animation.shaftLength - animation.fullDraw;
    return {
      x: player.x + (flip ? -1 : 1) * mustafaScale * (pose.x + Math.cos(pose.angle) * tip),
      y: player.y + 24 + mustafaScale * (pose.y + Math.sin(pose.angle) * tip - 24)
    };
  }

  function aimFromOrigin(origin, direction = swingAngle, target = aimTarget) {
    let angle = direction;
    if (target) {
      const x = target.x - player.x - origin.x;
      const y = target.y - player.y - origin.y;
      if (x * Math.cos(direction) + y * Math.sin(direction) > 1) angle = Math.atan2(y, x);
    }
    return angle;
  }

  function specialDamage(kind) {
    const weapon = equipment[kind];
    return harvest.items[selectedItem()].damage * (weapon.specialMultiplier ?? 1);
  }

  function startSpecial(now) {
    if (modalOpen() || changing || document.hidden || bowCharge) return;
    const kind = selectedKind();
    const ability = window.KervanciSpecial.abilities[kind];
    if (ability && !harvest.durability(harvest.equippedWeapon())) return showBrokenEquipment(now);
    if (!ability) return combatNotice(now, "Kılıç, mızrak veya yay kuşan.");
    if (riding()) return combatNotice(now, "Özel saldırı için binekten in.");
    const wait = special.remaining(kind);
    if (wait) return combatNotice(now, ability.name + " için " + Math.ceil(wait / 1000) + " sn kaldı.");
    if (kind === "bow" && !harvest.count("arrow")) return showNoArrows(now);
    if (!canUseClip(actionClips[kind]) || nextSwing !== null ||
        now < swungAt + swingCooldown(swingKind)) {
      return combatNotice(now, "Önce mevcut eylemi bitir.");
    }
    notice.hidden = true;
    if (kind !== "bow") {
      if (!special.start(kind, now, specialDamage(kind))) return;
      special.active.wear = harvest.wearRecord(harvest.equippedWeapon());
      held = false;
      mining = null;
      swingKind = queuedKind = aimTarget = null;
      swingEffectPending = meleeHitPending = false;
      swingFacing = player.facing;
      swingAngle = swingFacing * Math.PI / 4;
      save();
      return;
    }
    const point = pointer && { x: pointer.x + camera.x, y: pointer.y + camera.y };
    const target = rain.prepare(player, point, arrowRange, city);
    queuedKind = "bow";
    beginSwing(now, "bow", actionClips.bow, target);
  }

  let rainWear = null;
  function hitRainArea(center, radius, damage, now) {
    for (const target of combatTargets) {
      if (!targetVisible(target)) continue;
      const dx = target.x - center.x, dy = target.y - center.y;
      if (rainWear && dx * dx + dy * dy <= radius * radius) hitWithWeapon(target, "arrow", now, null, damage, rainWear);
    }
  }

  function looseArrow(now, path = null) {
    if (!path && !rain.pending) return;
    const ammo = harvest.takeArrow();
    if (!ammo) {
      if (rain.pending) rain.clear();
      showNoArrows(now);
      return;
    }
    const wear = harvest.wearRecord(harvest.equippedWeapon());
    if (path) {
      arrows.push({ path, progress: 0, damage: harvest.items[selectedItem()].damage, wear, ammo });
    } else {
      const origin = bowAim(1);
      const tip = arrowLength - bowStringX(1);
      const release = selectedCharacter === "mustafa" ? mustafaReleasePoint() : {
        x: player.x + origin.x + Math.cos(origin.angle) * tip,
        y: player.y + origin.y + Math.sin(origin.angle) * tip
      };
      special.start("bow", now);
      rainWear = wear;
      rain.release(now, { ...release, angle: origin.angle }, specialDamage("bow"));
    }
    save();
    harvest.render();
    playOneShot(bowRelease);
  }

  // Keep the current pose near sector boundaries while aiming.
  function aimFacing(direction, previous) {
    const sector = Math.PI / 4;
    if (previous != null) {
      const delta = Math.atan2(Math.sin(direction - previous * sector), Math.cos(direction - previous * sector));
      if (Math.abs(delta) < sector / 2 + .075) return previous;
    }
    return (Math.round(direction / sector) + 8) % 8;
  }
  function bowPreview(charge, target = { x: pointer.x + camera.x, y: pointer.y + camera.y }) {
    charge.cursor = lastAim;
    const direction = Math.atan2(target.y - player.y, target.x - player.x);
    const facing = aimFacing(direction, charge.pose?.facing);
    charge.pose = { direction, facing, target };
    const mustafa = selectedCharacter === "mustafa";
    const origin = bowAim(0, charge.pose);
    const tip = arrowLength - bowStringX(1);
    const start = mustafa ? mustafaReleasePoint(charge.pose) : {
      x: player.x + origin.x + Math.cos(origin.angle) * tip,
      y: player.y + origin.y + Math.sin(origin.angle) * tip
    };
    const launchHeight = Math.max(8, player.y + 15 - start.y);
    const nodes = resources().filter(active).map(node => ({
      x: node.x, y: node.y, radius: radius(node), height: node.height
    }));
    const solids = solidBoxes();
    charge.path = bowTrajectory.create(start, target, charge.arcHeight, launchHeight, arrowRange, city, point =>
      nodes.some(node => bowTrajectory.hitsObstacle(point, node)) ||
      city.landscape?.blocksShot(point) ||
      solids.some(box => bowTrajectory.hitsObstacle(point, box)));
  }

  function updateArcHud() {
    const visible = Boolean(bowCharge?.path);
    if (arcHud.hidden === visible) arcHud.hidden = !visible;
    if (!visible) return;
    const value = String(Math.round(bowCharge.arcHeight));
    if (value !== arcValue.textContent) arcValue.textContent = value;
    const hint = bowCharge.path.blocked
      ? (bowCharge.desiredHeight < bowTrajectory.MAX_ARC ? "Aşmak için kavisi artır" : "Engel var · Hedefi değiştir")
      : "";
    if (hint !== arcHint.textContent) arcHint.textContent = hint;
    arcHint.hidden = !hint;
  }

  function showNoArrows(now) {
    combatNotice(now, "Ok kalmadı");
  }

  function showBrokenEquipment(now) {
    combatNotice(now, "Ekipmanın dayanıklılığı tükendi.");
  }

  function combatNotice(now, message) {
    notice.textContent = message;
    notice.hidden = false;
    noticeUntil = now + 1400;
  }

  function rayContact(ray, x, y, r) {
    const dx = x - ray.x;
    const dy = y - ray.y;
    const along = dx * ray.dx + dy * ray.dy;
    const across = dx * ray.dy - dy * ray.dx;
    if (Math.abs(across) > r) return Infinity;
    const halfChord = Math.sqrt(r * r - across * across);
    if (along + halfChord < 0) return Infinity;
    return Math.max(0, along - halfChord);
  }

  function firstResourceContact(ray) {
    let contact = city.landscape?.rayDistance(ray) ?? Infinity;
    for (const node of resources()) {
      if (active(node)) contact = Math.min(contact, rayContact(ray, node.x, node.y, radius(node)));
    }
    return contact;
  }

  function firstEnemyContact(ray) {
    let target = null;
    let distance = Infinity;
    for (const candidate of combatTargets) {
      if (!targetVisible(candidate)) continue;
      const hit = candidate === deer ? deerRayContact(ray) : wildlife.includes(candidate) ?
        window.KervanciArrowDrops.contact(ray, candidate.x, candidate.y - wildlifeBodyOffset(candidate),
          wildlifeHitRadiusX(candidate), wildlifeHitRadiusY(candidate)) :
        rayContact(ray, candidate.x, candidate.y, candidate.radius);
      if (hit < distance) {
        target = candidate;
        distance = hit;
      }
    }
    return { target, distance };
  }

  function deerRayContact(ray) {
    return window.KervanciArrowDrops.contact(ray, deer.x, deer.y - deerBody.height, deerBody.radiusX, deerBody.radiusY);
  }

  function firstArrowEnemyContact(ray) {
    let target = null, distance = Infinity;
    for (const candidate of combatTargets) {
      if (!targetVisible(candidate)) continue;
      // Sprite bodies extend above the ground anchor used for movement collisions.
      const hit = candidate === deer ? deerRayContact(ray) : wildlife.includes(candidate) ?
        window.KervanciArrowDrops.contact(ray, candidate.x, candidate.y - wildlifeBodyOffset(candidate),
          wildlifeHitRadiusX(candidate), wildlifeHitRadiusY(candidate)) :
        window.KervanciArrowDrops.contact(ray, candidate.x, candidate.y - (candidate.isBandit ? 30 : 8),
          candidate.isBandit ? 13 : 17, candidate.isBandit ? 33 : 15);
      if (hit < distance) { target = candidate; distance = hit; }
    }
    return { target, distance };
  }

  function spearAimPoint(point) {
    return targetAt(point)?.point ?? point;
  }

  function targetAt(point) {
    let selected = null;
    let nearest = Infinity;
    for (const candidate of combatTargets) {
      if (!targetVisible(candidate)) continue;
      const airborne = wildlifeAirborne(candidate);
      const centerY = candidate.y - (candidate.isBandit ? 30 : candidate === deer ? deerBody.height : wildlifeBodyOffset(candidate));
      const radiusX = candidate === deer ? deerBody.radiusX : candidate.type === "hawk" ? 58 :
        candidate.type === "lark" ? 36 : candidate.type === "oriole" || candidate.type === "kingfisher" ? 34 :
        candidate.type === "partridge" ? (airborne ? 22 : 14) : candidate.radius + 6;
      const radiusY = candidate.isBandit ? 33 : candidate === deer ? deerBody.radiusY : candidate.type === "hawk" ? 46 :
        candidate.type === "lark" ? 28 : candidate.type === "oriole" || candidate.type === "kingfisher" ? 28 :
        candidate.type === "partridge" ? (airborne ? 22 : 16) : 20;
      const distance = ((point.x - candidate.x) / radiusX) ** 2 + ((point.y - centerY) / radiusY) ** 2;
      if (distance <= 1 && distance < nearest) {
        selected = { enemy: candidate, point: { x: candidate.x, y: centerY } };
        nearest = distance;
      }
    }
    return selected;
  }

  function updateArrows(dt, now) {
    if (modalOpen() || changing || document.hidden) return;
    for (let i = arrows.length - 1; i >= 0; i--) {
      const arrow = arrows[i];
      let flightDt = dt;
      if (arrow.delay > 0) {
        const wait = Math.min(arrow.delay, flightDt);
        arrow.delay -= wait;
        flightDt -= wait;
        if (flightDt <= 0) continue;
      }
      const path = arrow.path;
      const next = Math.min(path.stop, arrow.progress + (arrow.spear ? 700 : arrowSpeed) * flightDt / path.distance);
      const from = bowTrajectory.point(path, arrow.progress);
      const to = bowTrajectory.point(path, next);
      const length = Math.hypot(to.x - from.x, to.y - from.y);
      const ray = { x: from.x, y: from.y, dx: (to.x - from.x) / (length || 1), dy: (to.y - from.y) / (length || 1) };
      const { target, distance } = firstArrowEnemyContact(ray);
      const hitEnemy = target && distance <= length && !(path.blocked && next === path.stop && distance === length);
      const t = hitEnemy ? arrow.progress + (next - arrow.progress) * distance / length : next;
      arrow.progress = t;
      if (!hitEnemy && t < path.stop) continue;
      const end = bowTrajectory.point(path, t);
      if (!arrow.spear) {
        if (hitEnemy && wildlife.includes(target)) attachWildlifeArrow(target, end, now);
        else arrowDrops.drop(end.x, end.groundY, end.angle, now, end.y, Math.atan2(path.dy, path.dx), arrow.ammo);
      }
      arrows.splice(i, 1);
      if (hitEnemy) {
        if (arrow.spear) {
          hitCombatTarget(target, "spear", now, spearImpact, arrow.damage * equipment.spear.chargedMultiplier, harvest.items[arrow.stack.kind].weaponTier);
          harvest.spendWear(harvest.wearRecord(arrow.stack), 1);
        } else {
          hitCombatTarget(target, "arrow", now, arrowImpact, arrow.damage * bowTrajectory.damageMultiplier(path, t), arrow.wear.weaponTier);
          harvest.wearEquipment(arrow.wear, 1);
        }
      } else if (path.blocked) {
        arrowImpacts.push({ x: end.x, y: end.y, at: now });
        playOneShot(arrowImpact);
      }
      if (arrow.spear) {
        if (hitEnemy && wildlife.includes(target) && !target.hp) {
          attachWildlifeArrow(target, end, now, arrow.stack);
        } else if (hitEnemy && target === deer && deer.fall) {
          (deer.spearDrops ||= []).push({ x: end.x, y: end.groundY, drawY: end.y,
            angle: end.angle, spearStack: arrow.stack });
        } else thrownSpears.push({ stack: arrow.stack, map: world.map,
          x: end.x, y: end.groundY, drawY: end.y, angle: end.angle });
        save();
      }
    }
  }

  function collectDirhems(now) {
    if (!walking || world.map !== "rural") return;
    let amount = 0;
    const wallNow = Date.now();
    for (let i = dirhemDrops.length - 1; i >= 0; i--) {
      const drop = dirhemDrops[i];
      if (!loot.available(drop, wallNow)) continue;
      if (Math.hypot(drop.x - player.x, drop.y - player.y) > player.radius + 4) continue;
      amount += drop.amount;
      dirhemDrops.splice(i, 1);
    }
    if (!amount) return;
    state.dirhem += amount;
    playOneShot(dirhemPickup);
    dirhemLabel.textContent = state.dirhem + " dirhem";
    notice.textContent = "+" + amount + " dirhem";
    notice.hidden = false;
    noticeUntil = now + 1400;
    storePosition();
  }

  function refillEnemy(now, enemy, enemyHome, enemyStats) {
    if (world.map !== "rural" || enemy.hp || now < enemy.respawnAt) return;
    if (Math.hypot(player.x - enemyHome.x, player.y - enemyHome.y) < player.radius + enemy.radius) return;
    if (enemy.home) {
      if (Math.hypot(player.x - enemyHome.x, player.y - enemyHome.y) <= enemyStats.sight) return;
      enemy.hidden = enemy.ambush;
    }
    Object.assign(enemy, enemyHome, {
      shieldDurability: undefined, hp: enemyStats.hp, hitAt: -Infinity, alerted: false, returning: false, attackAt: 0, readyAt: 0
    });
  }

  function enemyCanSeePlayer(distance, enemy, enemyStats) {
    if (distance > enemyStats.sight * (mapTest?.environment.sight ?? 1)) return false;
    if (distance === 0) return true;
    const dx = (player.x - enemy.x) / distance;
    const dy = (player.y - enemy.y) / distance;
    if (city.landscape?.crosses(enemy,player)) return false;
    if (mapTest) {
      for (let i = 6; i < distance; i += 6) {
        if (window.KervanciTerrain.obstacleAt(mapTest.map, enemy.x + i * dx, enemy.y + i * dy, 3)) return false;
      }
    }
    return !resources().some(node => {
      if (!active(node)) return false;
      const along = clamp((node.x - enemy.x) * dx + (node.y - enemy.y) * dy, distance);
      return Math.hypot(node.x - enemy.x - along * dx, node.y - enemy.y - along * dy) < radius(node);
    });
  }

  function moveEnemy(target, dt, stopAt, enemy, enemyStats) {
    const dx = target.x - enemy.x;
    const dy = target.y - enemy.y;
    const distance = Math.hypot(dx, dy);
    const step = Math.min(enemyStats.speed * dt, distance - stopAt);
    if (step <= 0) return;
    const heading = Math.atan2(dy, dx);
    for (const turn of [0, .7, -.7, 1.3, -1.3]) {
      const x = enemy.x + Math.cos(heading + turn) * step;
      const y = enemy.y + Math.sin(heading + turn) * step;
      if ((mapTest && (x < enemy.radius || y < enemy.radius || x > city.width - enemy.radius ||
          y > city.height - enemy.radius || window.KervanciTerrain.obstacleAt(mapTest.map, x, y, enemy.radius))) ||
          resourceBlocks(x, y, enemy.radius) ||
          enemies.some(other => other !== enemy && enemyVisible(other) &&
            Math.hypot(x - other.x, y - other.y) < enemy.radius + other.radius) ||
          Math.hypot(x - player.x, y - player.y) < enemy.radius + player.radius - .001) continue;
      enemy.x = x;
      enemy.y = y;
      if (enemy.isBandit) {
        enemy.facing = banditFacing(heading + turn);
        enemy.walking = true;
        enemy.stride += step * Math.PI / 13;
      }
      break;
    }
  }

  function damagePlayer(now, amount, source) {
    const health = state.stats.health;
    const attackDamage = combat.attackDamage(amount, source.attacker.strength, source.attacker.maxDamageBonuses);
    const incoming = defense.damage(attackDamage, source.type);
    const damage = harvest.blockWithShield(incoming, source.attacker.weaponType ?? "sword");
    if (!damage) return;
    health.current = Math.max(0, window.KervanciIbadet.roundStat(health.current - damage));
    playerHitAt = now;
    playOneShot(source.attacker.isBandit ? banditHit : playerDamage);
    if (health.current === 0) {
      defense.clear();
      health.current = health.max;
      const name = source.attacker.species || (source.attacker.isBandit ? "Eşkıya" : "Kum yaratığı");
      if (herds) {
        herds.resetAggro();
        for (const b of enemies) Object.assign(b, { attackAt: 0, alerted: false, returning: true });
        if (desert) changeMap({ to: "d1", spawn: city.spawn, facing: 0,
          message: name + " seni devirdi. Taif’e döndün." });
        else changeMap({ to: "rural", spawn: mapTest.map.spawn, facing: 6,
          message: name + " seni devirdi. Bölge merkezine döndün." });
      } else changeMap({ to: "taif", spawn: maps.taif.spawn, facing: 6, message: name + " seni devirdi. Taif’e döndün." });
    } else {
      save();
    }
    window.dispatchEvent(new Event("kervanci-stat-change"));
  }

  function oneShotSound(name, volume) {
    const audio = new Audio("../../../assets/sounds/" + name + ".wav");
    audio.preload = "auto";
    audio.volume = volume;
    return audio;
  }

  function playOneShot(audio) {
    audio.currentTime = 0;
    audio.play().catch(() => {});
  }

  function updateEnemy(dt, now, enemy, enemyHome, enemyStats) {
    if (enemy.isBandit) enemy.walking = false;
    if (enemy.hidden && enemy.hp && !changing && !modalOpen() && !document.hidden) {
      const d = Math.hypot(player.x - enemy.x, player.y - enemy.y);
      if (d <= 115 && enemyCanSeePlayer(d, enemy, enemyStats)) {
        enemy.hidden = false;
        enemy.readyAt = now + 750;
        combatNotice(now, "Pusu! Eşkıya saldırıyor.");
      }
    }
    if (!enemyVisible(enemy) || changing) return;
    if (modalOpen() || document.hidden) {
      enemy.attackAt = 0;
      if (enemy.isBandit) enemy.contactAt = -Infinity;
      enemy.readyAt = now + enemyStats.windup;
      return;
    }

    const distance = Math.hypot(player.x - enemy.x, player.y - enemy.y);
    if (enemy.animation && (enemy.attackAt || now - enemy.contactAt < enemy.animation.tail)) {
      enemy.animation.advanceAttack(enemy, now, () => {
        playOneShot(banditWhoosh);
        const heading = Math.atan2(player.y - enemy.y, player.x - enemy.x);
        if (enemy.swingHit || distance > enemyStats.reach ||
            Math.cos(heading - enemy.attackAngle) < Math.SQRT1_2 ||
            !enemyCanSeePlayer(distance, enemy, enemyStats)) return;
        enemy.swingHit = true;
        damagePlayer(now, enemyStats.damage, { type: "enemy", attacker: enemy });
      });
      return;
    }
    if (enemy.alerted && Math.hypot(player.x - enemyHome.x, player.y - enemyHome.y) > enemyStats.leash) {
      enemy.alerted = false;
      enemy.returning = true;
      enemy.attackAt = 0;
    }
    if (enemy.returning) {
      if (Math.hypot(enemy.x - enemyHome.x, enemy.y - enemyHome.y) <= 1) {
        enemy.returning = false;
      } else {
        moveEnemy(enemyHome, dt, 0, enemy, enemyStats);
      }
      return;
    }
    if (!enemy.alerted) enemy.alerted = enemyCanSeePlayer(distance, enemy, enemyStats);
    if (!enemy.alerted) return;

    const heading = Math.atan2(player.y - enemy.y, player.x - enemy.x);
    if (enemy.attackAt) {
      if (now < enemy.attackAt) return;
      enemy.attackAt = 0;
      enemy.readyAt = now + enemyStats.recover;
      if (enemy.isBandit) {
        enemy.contactAt = now;
        playOneShot(banditWhoosh);
        const blade = banditBlade(enemy, 0);
        if (distance <= enemyStats.reach &&
            rayContact(blade, player.x, player.y, player.radius) <= blade.length &&
            enemyCanSeePlayer(distance, enemy, enemyStats)) damagePlayer(now, enemyStats.damage, { type: "enemy", attacker: enemy });
        return;
      }
      if (distance <= enemyStats.reach && Math.cos(heading - enemy.attackAngle) >= Math.SQRT1_2 &&
          enemyCanSeePlayer(distance, enemy, enemyStats)) damagePlayer(now, enemyStats.damage, { type: "enemy", attacker: enemy });
      return;
    }
    if (distance <= enemyStats.reach && now >= enemy.readyAt) {
      if (enemy.animation) {
        enemy.swingHit = false;
        enemy.nextContact = 0;
      }
      enemy.attackAt = now + enemyStats.windup;
      enemy.attackAngle = heading;
      if (enemy.isBandit) enemy.facing = banditFacing(heading);
      return;
    }
    if (!enemy.isBandit || now - enemy.contactAt >= banditSwingTail) {
      moveEnemy(player, dt, enemy.radius + player.radius, enemy, enemyStats);
    }
  }

  // Keep closest-point blade contact limited to a single target.
  function resourceInReach(angle, tool) {
    const dx = Math.cos(angle);
    const dy = Math.sin(angle);
    let target;
    let nearest = Infinity;
    for (const node of nearbyResources(city.nodeIndex)) {
      if (!active(node)) continue;
      const isPlant = kinds[node.kind].tool === "knife";
      if (isPlant !== (tool === "knife")) continue;
      const x = node.x - player.x;
      const y = node.y - player.y;
      const along = clamp(x * dx + y * dy, tool === "knife" ? meleeReach.knife : settings.reach);
      const distance = Math.hypot(x, y);
      if (x * dx + y * dy <= 0 || distance >= nearest ||
          Math.hypot(x - dx * along, y - dy * along) > harvest.resourceHitRadius(node)) continue;
      if (city.landscape?.crosses(player,node)) continue;
      nearest = distance;
      target = node;
    }
    return target;
  }

  function aimedResource() {
    if (!pointer) return undefined;
    return resourceInReach(Math.atan2(pointer.y + camera.y - player.y, pointer.x + camera.x - player.x));
  }

  function showRequiredPickaxe(node, now) {
    const required = harvest.requiredPickaxe(node.kind);
    notice.textContent = required ? "Gerekli kazma · " + harvest.items[required].name : "Bu maden toplanamaz.";
    notice.hidden = false;
    noticeUntil = now + 1600;
  }

  function startMining(now, tool) {
    if (!held || queuedKind !== tool || mining) return;
    const node = resourceInReach(swingAngle);
    if (!node || kinds[node.kind].tool !== "pickaxe" || node !== aimedResource()) return;
    const duration = harvest.effectiveMiningDuration(node.kind, tool);
    if (duration === null) {
      showRequiredPickaxe(node, now);
      return;
    }
    mining = { node, tool, duration, readyAt: now + duration };
  }

  function updateMining(now, tool, clip) {
    if (!mining) return;
    if (!held || !clip.mining || mining.tool !== tool || world.map !== "rural" || mining.node !== aimedResource()) {
      mining = null;
      return;
    }
    const duration = harvest.effectiveMiningDuration(mining.node.kind, tool);
    if (duration === null) { mining = null; return; }
    if (duration !== mining.duration) {
      const remaining = Math.max(0, mining.readyAt - now) / mining.duration;
      mining.duration = duration;
      mining.readyAt = now + remaining * duration;
    }
    if (now < mining.readyAt) return;
    collectResource(mining.node, now, tool);
    if (!active(mining.node)) { mining = null; return; }
    mining.readyAt = now + duration;
  }

  function showRequiredAxe(node, now) {
    const minimumTier = (harvest.treeTiers.get(node) ?? 2) - 1;
    const required = harvest.items["axe" + (minimumTier > 1 ? minimumTier : "")];
    notice.textContent = "Gerekli balta · " + required.name + " veya daha üstü";
    notice.hidden = false;
    noticeUntil = now + 1600;
  }

  function collectResource(target, now, tool, contactAt = Date.now()) {
    if (!target) return;
    if (target.kind === "wood" && harvest.items[tool]?.tool === "axe" && !harvest.treeCutProfile(target, tool)) {
      showRequiredAxe(target, now);
      return;
    }
    const carriers = mounts.list.filter(Boolean).map(mount => ({
      inventory: mount.inventory, capacityGrams: mountSpecies(mount).capacityGrams
    }));
    const result = harvest.collect(target, contactAt, tool, carriers, player);
    if (result === "full") {
      notice.textContent = "Taşıma kapasiten dolu";
      notice.hidden = false;
      noticeUntil = now + 1600;
    } else if (result) {
      hitTimes.set(target, now);
      if (target.kind === "wood") {
        const falling = target.tree.state === "FALLING";
        const tier = harvest.treeTiers.get(target);
        if (desert && target.tree.hits === 1) window.KervanciTreeFalls?.[tier]?.prepareRows();
        if (!(falling && window.KervanciTreeFalls?.[tier])) treeBurst(target, now, falling);
        playTreeHit(target, falling);
      } else if (kinds[target.kind].tool === "pickaxe") {
        miningRewards.push({ node: target, at: now, xp: harvest.miningXp[target.kind] });
        const found = harvest.tryNearbyFind(target, tool, carriers);
        if (found) nearbyFindRewards.push({ ...found, at: now, x: player.x, y: player.y });
      } else {
        const sound = resourceArt[target.kind].sound;
        if (sound) playOneShot(sound);
      }
    }
  }

  function splitArm(image, facing) {
    if (armLayers.has(facing)) return armLayers.get(facing);
    const { outline, shoulder } = rightArms[facing];
    const layer = () => {
      const surface = document.createElement("canvas");
      surface.width = image.naturalWidth;
      surface.height = image.naturalHeight;
      return surface;
    };
    const arm = layer();
    const body = layer();
    const armCtx = arm.getContext("2d");
    armCtx.beginPath();
    outline.forEach(([x, y], index) => index ? armCtx.lineTo(x, y) : armCtx.moveTo(x, y));
    armCtx.closePath();
    armCtx.clip();
    armCtx.drawImage(image, 0, 0);
    const bodyCtx = body.getContext("2d");
    bodyCtx.drawImage(image, 0, 0);
    // Keep the sleeve root underneath the rotating arm to cover the joint.
    bodyCtx.beginPath();
    bodyCtx.rect(0, shoulder[1] + 4, body.width, body.height);
    bodyCtx.clip();
    bodyCtx.globalCompositeOperation = "destination-out";
    bodyCtx.drawImage(arm, 0, 0);
    const layers = { arm, body };
    armLayers.set(facing, layers);
    return layers;
  }

  function chopArc(phase, { contactPhase, windup, followThrough }) {
    return phase < contactPhase
      ? Math.sin(Math.PI * phase / contactPhase) * windup
      : Math.sin(Math.PI * (phase - contactPhase) / (1 - contactPhase)) * followThrough;
  }

  function swordArc(phase, { releasePhase }) {
    const ease = t => t * t * (3 - 2 * t);
    if (phase < releasePhase) return -1.18 * ease(phase / releasePhase);
    if (phase < .64) return -1.18 + 2.42 * ease((phase - releasePhase) / (.64 - releasePhase));
    return 1.24 * (1 - ease((phase - .64) / .36));
  }

  function drawArmedPlayer(image, facing, flip, kind, phase) {
    if (kind === "bow" && phase !== null) {
      drawBowPlayer(image, facing, flip, phase);
      return;
    }
    if (kind === "spear" && phase !== null) {
      drawSpearPlayer(image, facing, flip, phase);
      return;
    }
    const tool = heldEquipment(kind);
    const clip = actionClips[kind];
    const { shoulder, grip, hidden } = rightArms[facing];
    const sign = flip ? -1 : 1;
    const scale = 48 / image.naturalHeight;
    const px = ([x, y]) => [(x - image.naturalWidth / 2) * scale * sign, (y - image.naturalHeight / 2) * scale];
    const [sx, sy] = px(shoulder);
    const [gx, gy] = px(grip);
    const restingAngle = facing * Math.PI / 4;
    const spin = special.active?.kind === "sword" ? special.active : null;
    const arc = spin ? Math.sin(spin.direction - restingAngle) : phase === null ? 0 : clip.arc(phase, clip);
    const armRotation = arc * heldItemPose.swingArmRotation;
    const bodyRotation = arc * heldItemPose.swingBodyRotation;
    const angle = spin?.direction ?? (phase === null ? restingAngle + heldItemPose.restAngleOffset : swingAngle + arc);
    const drawSprite = art => {
      ctx.save();
      ctx.scale(sign * scale, scale);
      ctx.drawImage(art, -image.naturalWidth / 2, -image.naturalHeight / 2);
      ctx.restore();
    };

    // At rest the character covers the item. In motion the visible arm overlays the body.
    if (phase === null) {
      drawHeldItem(tool, gx, gy, angle, facing);
      drawSprite(image);
      return;
    }

    const layers = hidden ? null : splitArm(image, facing);
    ctx.translate(0, 16);
    ctx.rotate(bodyRotation);
    ctx.translate(0, -16);
    ctx.save();
    ctx.translate(sx, sy);
    ctx.rotate(armRotation);
    ctx.translate(-sx, -sy);
    const itemAngle = angle - armRotation - bodyRotation;
    if (!spin && clip.trailEnd && phase > clip.releasePhase && phase < clip.trailEnd) {
      ctx.beginPath();
      ctx.arc(gx, gy, 39, itemAngle - .66, itemAngle);
      ctx.strokeStyle = "rgba(255, 245, 214, " + .65 * Math.sin(Math.PI * (phase - clip.releasePhase) / (clip.trailEnd - clip.releasePhase)) + ")";
      ctx.lineWidth = 2;
      ctx.lineCap = "round";
      ctx.stroke();
    }
    drawHeldItem(tool, gx, gy, itemAngle, facing);
    if (hidden) {
      // The west-facing right arm is occluded in the original sprite.
      const [sourceX, sourceY] = rightArms[0].shoulder;
      ctx.translate(sx, sy);
      ctx.scale(sign * scale, scale);
      ctx.drawImage(splitArm(image, 0).arm, -sourceX, -sourceY);
    }
    ctx.restore();
    drawSprite(layers?.body ?? image);
    if (layers) {
      ctx.translate(sx, sy);
      ctx.rotate(armRotation);
      ctx.translate(-sx, -sy);
      drawSprite(layers.arm);
    }
  }

  function spearPose(phase) {
    const { contactPhase, releasePhase: windupEnd } = actionClips.spear;
    const origin = handAnchor(swingFacing);
    const angle = aimFromOrigin(origin);
    let extension;
    if (phase < windupEnd) extension = -6 * Math.sin(phase / windupEnd * Math.PI / 2);
    else if (phase <= contactPhase) {
      const t = (phase - windupEnd) / (contactPhase - windupEnd);
      extension = -6 + 21 * t * t;
    } else {
      const t = (phase - contactPhase) / (1 - contactPhase);
      extension = 15 * (1 - t) ** 2;
    }
    return { x: origin.x + Math.cos(angle) * extension, y: origin.y + Math.sin(angle) * extension, angle };
  }

  function drawSpearPlayer(image, facing, flip, phase) {
    const { shoulder, hidden, spearBehindBody } = rightArms[facing];
    const scale = 48 / image.naturalHeight;
    const sign = flip ? -1 : 1;
    const [sx, sy] = [(shoulder[0] - image.naturalWidth / 2) * scale * sign, shoulder[1] * scale - 24];
    const { x, y, angle } = spearPose(phase);
    const layers = hidden ? null : splitArm(image, facing);
    const drawArm = () => {
      ctx.save();
      ctx.lineCap = "round";
      ctx.strokeStyle = "#765139";
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(x, y);
      ctx.stroke();
      drawHeldItem(equipment.spear, x, y, angle, facing);
      ctx.fillStyle = "#d4a172";
      ctx.beginPath();
      ctx.arc(x, y, 2.7, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    };
    if (spearBehindBody) drawArm();
    ctx.save();
    ctx.scale(sign * scale, scale);
    ctx.drawImage(layers?.body ?? image, -image.naturalWidth / 2, -image.naturalHeight / 2);
    ctx.restore();
    if (!spearBehindBody) drawArm();
  }

  function drawHeldItem(tool, x, y, angle, facing) {
    if (selectedCharacter === "mustafa" && tool === equipment.bow) {
      window.KervanciMustafaAnimation.drawBow(ctx, x, y, angle);
      return;
    }
    if (tool.draw) {
      tool.draw(x, y, angle);
      return;
    }
    const { image, grip, axis } = tool;
    const height = selectedCharacter === "mustafa" ? tool.mustafaHeight ?? tool.height : tool.height;
    if (!image.complete || !image.naturalWidth) return;
    const [gripX, gripY] = tool.normalized ? [grip[0] * image.naturalWidth, grip[1] * image.naturalHeight] : grip;
    const [dx, dy] = tool.normalized ? [axis[0] * image.naturalWidth, axis[1] * image.naturalHeight] : axis;
    const mirror = facing === 4 ? tool.mirrorWest ?? tool.mirror : tool.mirror;
    const scale = height / image.naturalHeight;
    const shaftAngle = Math.atan2(dy, mirror * dx);
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle - shaftAngle);
    ctx.scale(mirror * scale * (tool.widthScale ?? 1), scale);
    ctx.drawImage(image, -gripX, -gripY);
    ctx.restore();
  }

  function drawDrinkingPlayer(image, phase) {
    const { facing, liftEnd, sipEnd } = drinkClip;
    const scale = 48 / image.naturalHeight;
    const { shoulder } = rightArms[facing];
    const { x: hx, y: hy } = handAnchor(facing);
    const sx = (shoulder[0] - image.naturalWidth / 2) * scale;
    const sy = shoulder[1] * scale - 24;
    const lift = clamp(Math.min(phase / liftEnd, (1 - phase) / (1 - sipEnd)), 1);
    const eased = lift * lift * (3 - 2 * lift);
    const x = hx + (-1 - hx) * eased;
    const y = hy + (7 - hy) * eased;
    const body = splitArm(image, facing).body;
    ctx.drawImage(body, -image.naturalWidth * scale / 2, -24, image.naturalWidth * scale, 48);
    ctx.save();
    ctx.lineCap = "round";
    ctx.strokeStyle = "#765139";
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.lineTo(x, y);
    ctx.stroke();
    ctx.translate(x + 1.7, y - 1);
    ctx.rotate(-.48 * eased);
    ctx.fillStyle = "#705036";
    ctx.fillRect(-3, -5, 7, 7);
    ctx.fillStyle = "#c18d50";
    ctx.fillRect(-2, -4, 5, 5);
    ctx.fillStyle = phase < sipEnd ? "#75c8de" : "#61452e";
    ctx.fillRect(-2, -4, 5, 1.7);
    ctx.fillStyle = "#d4a172";
    ctx.beginPath();
    ctx.arc(-2.6, .7, 2.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function bowStringX(pull) {
    return 4 + pull * 12;
  }

  function drawBow(x, y, angle, pull = 0, nocked = false) {
    const stringX = -bowStringX(pull);
    const tipX = -4 - pull * 2;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(tipX, -13);
    ctx.lineTo(stringX, 0);
    ctx.lineTo(tipX, 13);
    ctx.strokeStyle = "#edddaf";
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(tipX, -13);
    ctx.quadraticCurveTo(5, -6, 0, 0);
    ctx.quadraticCurveTo(5, 6, tipX, 13);
    ctx.strokeStyle = "#52321e";
    ctx.lineWidth = 3.5;
    ctx.stroke();
    ctx.strokeStyle = "#bf8852";
    ctx.lineWidth = 1.5;
    ctx.stroke();
    if (nocked) drawArrow(arrowLength + stringX, 0, 0);
    ctx.restore();
  }

  function drawBowPlayer(image, facing, flip, phase) {
    const { releasePhase } = actionClips.bow;
    const nocked = phase < releasePhase;
    const progress = clamp(phase / releasePhase, 1);
    const pull = nocked ? progress * progress * (3 - 2 * progress) : 0;
    const rain = rainShot && !bowCharge;
    const lift = rain ? (nocked ? pull : clamp((1 - phase) / (1 - releasePhase), 1)) : 0;
    const { x, y, angle } = bowAim(lift, bowCharge?.pose);
    const dx = Math.cos(angle);
    const dy = Math.sin(angle);
    const scale = 48 / image.naturalHeight;
    const [gx, gy] = rightArms[facing].grip;
    const handX = (gx - image.naturalWidth / 2) * scale * (flip ? -1 : 1);
    const handY = (gy - image.naturalHeight / 2) * scale;

    ctx.save();
    ctx.scale(flip ? -1 : 1, 1);
    const width = image.naturalWidth * scale;
    ctx.drawImage(image, -width / 2, -24, width, 48);
    ctx.restore();

    // Draw the grip, string hand and bow in front of the character sprite.
    const stringX = x - dx * bowStringX(pull);
    const stringY = y - dy * bowStringX(pull);
    ctx.save();
    ctx.lineCap = "round";
    ctx.strokeStyle = "#634733";
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(handX, handY);
    ctx.lineTo(x, y);
    ctx.moveTo(handX - dy * 4, handY + dx * 4);
    ctx.lineTo(stringX, stringY);
    ctx.stroke();
    drawBow(x, y, angle, pull, nocked);
    if (rain && nocked) {
      ctx.save();
      ctx.translate(x + dx * (arrowLength - bowStringX(pull)), y + dy * (arrowLength - bowStringX(pull)));
      ctx.globalAlpha = pull;
      ctx.strokeStyle = "#ffedab";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(0, 0, 13 - 10 * pull, 0, Math.PI * 2);
      ctx.moveTo(-6, 0);
      ctx.lineTo(6, 0);
      ctx.moveTo(0, -6);
      ctx.lineTo(0, 6);
      ctx.stroke();
      ctx.restore();
    }
    ctx.fillStyle = "#d4a172";
    for (const [hx, hy] of [[x, y], [stringX, stringY]]) {
      ctx.beginPath();
      ctx.arc(hx, hy, 2.4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawFlyingArrow(arrow) {
    const { x, y, groundY, height, angle } = bowTrajectory.point(arrow.path, arrow.progress);
    if (arrow.spear) {
      drawThrownSpear(x, y, angle);
      return;
    }
    const shadowSpread = clamp(height / bowTrajectory.MAX_ARC, 1);
    ctx.save();
    ctx.translate(x, groundY);
    ctx.rotate(Math.atan2(arrow.path.dy, arrow.path.dx));
    ctx.fillStyle = "rgba(40, 26, 15," + (.3 - shadowSpread * .16) + ")";
    ctx.beginPath();
    ctx.ellipse(-arrowLength / 2, 0, arrowLength / 2 + 2, 2 + shadowSpread, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    drawArrow(x, y, angle);
  }

  function drawThrownSpear(x, y, angle) {
    const tool = selectedCharacter === "mustafa"
      ? { ...equipment.spear, mustafaHeight: equipment.spear.mustafaHeight * mustafaScale }
      : equipment.spear;
    drawHeldItem(tool, x, y, angle, (Math.round(angle / (Math.PI / 4)) + 8) % 8);
  }

  function drawArrowImpacts(now) {
    for (let i = arrowImpacts.length - 1; i >= 0; i--) {
      const { x, y, at } = arrowImpacts[i];
      const progress = (now - at) / 220;
      if (progress >= 1) {
        arrowImpacts.splice(i, 1);
        continue;
      }
      ctx.save();
      ctx.globalAlpha = (1 - progress) * .85;
      ctx.strokeStyle = "#ffcb88";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(x, y, 2 + progress * 9, 0, 2 * Math.PI);
      ctx.stroke();
      ctx.restore();
    }
  }

  function drawArrow(x, y, angle) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.strokeStyle = "#6e4727";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(-arrowLength, 0);
    ctx.lineTo(0, 0);
    ctx.stroke();
    ctx.fillStyle = "#e8d8b5";
    ctx.strokeStyle = "#9b8060";
    ctx.lineWidth = .7;
    ctx.beginPath();
    ctx.moveTo(-arrowLength + 1, 0);
    ctx.lineTo(-arrowLength - 1, -3);
    ctx.lineTo(-arrowLength + 5, -2);
    ctx.lineTo(-arrowLength + 8, 0);
    ctx.lineTo(-arrowLength + 5, 2);
    ctx.lineTo(-arrowLength - 1, 3);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#d9d6c9";
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(-5, -2.5);
    ctx.lineTo(-5, 2.5);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function drawResource(node, now, wallNow) {
    if (node.kind === "wood") return drawTree(node, now, wallNow);
    const def = kinds[node.kind];
    const art = resourceArt[node.kind];
    if (art.stump && node.hp === 0) {
      const image = art.stump;
      if (image.complete && image.naturalWidth) {
        const height = def.w * image.naturalHeight / image.naturalWidth;
        ctx.drawImage(image, node.x - def.w / 2, node.y + def.h / 2 - height, def.w, height);
      }
      return;
    }
    const age = now - (hitTimes.get(node) ?? -Infinity);
    const shake = age < settings.shakeMs ? Math.sin((settings.shakeMs - age) * .07) * 3.5 * (1 - age / settings.shakeMs) : 0;
    const x = node.x + shake;
    ctx.fillStyle = "#50362545";
    ctx.beginPath();
    ctx.ellipse(x, node.y + def.h * .34, def.w * .42, def.h * .11, 0, 0, Math.PI * 2);
    ctx.fill();
    const image = art.image;
    if (image.complete && image.naturalWidth) {
      ctx.save();
      if (def.tool === "pickaxe" && age < 120) ctx.filter = "brightness(" + (1 + .35 * (1 - age / 120)) + ")";
      ctx.drawImage(image, x - def.w / 2, node.y - def.h / 2, def.w, def.h);
      ctx.restore();
    }
    if (def.tool === "knife") {
      const name = "T" + def.tier + " " + def.name;
      const y = node.y - def.h / 2 - 10;
      ctx.save();
      ctx.font = "600 12px system-ui";
      ctx.textAlign = "center";
      ctx.lineWidth = 3;
      ctx.strokeStyle = "#302219";
      ctx.fillStyle = "#ffe0a0";
      ctx.strokeText(name, x, y);
      ctx.fillText(name, x, y);
      ctx.restore();
      return;
    }
    if (def.tool === "pickaxe") return;
    if (node.hp === null || node.hp >= def.max) return;
    drawHealthBar(x, node.y - def.h / 2 - 9, node.hp / def.max);
  }

  function drawMiningFeedback(now) {
    while (miningRewards.length && now - miningRewards[0].at >= 850) miningRewards.shift();
    while (nearbyFindRewards.length && now - nearbyFindRewards[0].at >= 2200) nearbyFindRewards.shift();
    if (!hasTrees()) return;
    ctx.save();
    const tool = selectedKind();
    const target = actionClips[tool]?.mining ? aimedResource() : null;
    const mustafaMining = selectedCharacter === "mustafa" && actionClips[tool]?.mining;
    if (mustafaMining && lastPickHit?.point) {
      window.KervanciMustafaAnimation.drawChips(ctx, lastPickHit.point, now - lastPickHit.at);
    }
    // Leave room for the raised pick and the downswing, including at the top map edge.
    const miningBarY = node => {
      const top = node.y - kinds[node.kind].h / 2 - 10;
      if (!mustafaMining || node !== target) return top;
      if (player.y - camera.y < 150) return Math.max(player.y + 50, node.y + kinds[node.kind].h / 2 + 32);
      return Math.min(top, player.y - 113);
    };
    ctx.font = "600 12px system-ui";
    ctx.textAlign = "center";
    ctx.lineWidth = 3;
    ctx.strokeStyle = "#302219";
    ctx.fillStyle = "#ffe0a0";
    const label = (text, x, y) => { ctx.strokeText(text, x, y); ctx.fillText(text, x, y); };
    for (const node of nearbyResources(mapTest?.index ?? city.nodeIndex)) {
      if (node.kind === "wood" && node.tree?.state === "STANDING" &&
          Math.hypot(node.x - player.x, node.y - player.y) <= 110) {
        const tier = harvest.treeTiers.get(node) ?? 1;
        const art = treeArtByTier.get(tier) ?? treeArt[0];
        const height = art.frames[0].image.naturalHeight * art.scale * (node.scale ?? 1);
        const center = node.y + 19 - height / 2;
        const name = harvest.items[harvest.treeWoodKinds[tier - 1]].name.replace(/ odunu$/, "");
        const profile = harvest.treeCutProfile(node, tool);
        const max = harvest.treeSettings.hits;
        ctx.fillStyle = "#ffe0a0";
        label(name, node.x, center - 12);
        label(node.hp + "/" + max + (profile ? " · " + (profile.duration * harvest.axeMultiplier(tool) / 1000).toLocaleString("tr-TR", { maximumFractionDigits: 1 }) + " sn" : ""),
          node.x, center + 2);
        drawHealthBar(node.x, center + 7, node.hp / max);
        ctx.fillStyle = "#ffe0a0";
        continue;
      }
      if (!active(node) || kinds[node.kind].tool !== "pickaxe") continue;
      if (Math.hypot(node.x - player.x, node.y - player.y) > 110) continue;
      if (node.x < camera.x - 100 || node.x > camera.x + camera.width + 100 ||
          node.y < camera.y - 50 || node.y > camera.y + camera.height + 50) continue;
      const level = harvest.miningKinds.indexOf(node.kind) + 1;
      const unlocked = harvest.canUsePickaxe(tool);
      const duration = unlocked ? harvest.effectiveMiningDuration(node.kind, tool) : null;
      const locked = harvest.items[tool]?.tool === "pickaxe" && duration === null;
      const timeLabel = duration === null ? "" : " " + (duration / 1000).toLocaleString("tr-TR", { maximumFractionDigits: 2 }) + " sn";
      ctx.fillStyle = locked ? "#ff7770" : "#ffe0a0";
      label(level + " " + harvest.items[node.kind].name + " " + node.hp + "/" +
        kinds[node.kind].max + " (" + harvest.miningXp[node.kind] + " XP)" + timeLabel, node.x, miningBarY(node) - 16);
    }
    ctx.fillStyle = "#ffe0a0";
    if (target && kinds[target.kind].tool === "pickaxe") {
      const top = miningBarY(target);
      if (mining?.node === target && mining.tool === tool) {
        const left = Math.max(0, mining.readyAt - now);
        ctx.fillStyle = "#302219";
        ctx.fillRect(target.x - 22, top, 44, 6);
        ctx.fillStyle = "#edbb69";
        ctx.fillRect(target.x - 21, top + 1, 42 * (1 - Math.min(1, left / mining.duration)), 4);
        label((Math.ceil(left / 100) / 10).toFixed(1) + "s", target.x, top - 4);
      } else if (!harvest.canUsePickaxe(tool)) {
        label("🔒 " + harvest.items[harvest.pickaxeRequirement(tool)].name + " 6/6 gerekli", target.x, top);
      } else if (harvest.miningDuration(target.kind, tool) === null) {
        const required = harvest.requiredPickaxe(target.kind);
        label(required ? "🔒 Gerekli kazma · " + harvest.items[required].name : "🔒 Toplanamaz", target.x, top);
      }
    }
    ctx.fillStyle = "#ffe0a0";
    for (const { node, at, xp } of miningRewards) {
      const progress = (now - at) / 850;
      ctx.globalAlpha = 1 - progress;
      ctx.fillStyle = "#ffe0a0";
      const rewardY = miningBarY(node) - 42 - 19 * progress;
      label("+1 " + harvest.items[node.kind].name, node.x, rewardY);
      ctx.fillStyle = "#a8ddff";
      label("+" + xp + " XP", node.x, rewardY - 16);
    }
    for (const { kind, xp, at, x, y } of nearbyFindRewards) {
      const progress = (now - at) / 2200;
      ctx.globalAlpha = Math.min(1, (1 - progress) * 4);
      ctx.fillStyle = "#ffda66";
      ctx.shadowColor = "#ffc34b";
      ctx.shadowBlur = 10;
      label("Kısmetinize 1 adet " + harvest.items[kind].name + " · " + xp + " XP", x, y - 78 - 24 * progress);
    }
    ctx.restore();
  }

  const WILDLIFE_HEALTH_RANGE = 300;
  function drawNearbyWildlifeHealth(animal, top, ratio) {
    if (Math.hypot(player.x - animal.x, player.y - animal.y) <= WILDLIFE_HEALTH_RANGE) {
      drawHealthBar(animal.x, top, ratio);
    }
  }

  function drawHealthBar(x, top, ratio, current, maximum) {
    ctx.fillStyle = "#302219";
    ctx.fillRect(x - 18, top, 36, 5);
    ctx.fillStyle = ratio > .6 ? "#7cbb53" : ratio > .3 ? "#efcb63" : "#d95a4e";
    ctx.fillRect(x - 17, top + 1, 34 * ratio, 3);
    if (maximum !== undefined) {
      ctx.save();
      ctx.font = "bold 11px system-ui";
      ctx.textAlign = "center";
      ctx.textBaseline = "bottom";
      ctx.lineWidth = 3;
      ctx.strokeStyle = "#302219";
      ctx.fillStyle = "#fff1c9";
      const label = Math.ceil(current) + "/" + maximum;
      ctx.strokeText(label, x, top - 2);
      ctx.fillText(label, x, top - 2);
      ctx.restore();
    }
  }

  function banditWidth(image) {
    return image.naturalHeight ? banditHeight * image.naturalWidth / image.naturalHeight : banditHeight * .4;
  }

  function banditArmPose(bandit, facing, side, rotation, bob) {
    const width = banditWidth(banditSprites[facing]);
    // The right arm is fully occluded in the west sprite.
    const [shoulderX, shoulderY, handX, handY] = banditArms[facing][side] ?? [.38,.40,.28,.64];
    const x = bandit.x + (shoulderX - .5) * width;
    const y = bandit.y + 5 + (shoulderY - 1) * banditHeight + bob;
    const dx = (handX - shoulderX) * width;
    const dy = (handY - shoulderY) * banditHeight;
    return {
      x, y, rotation,
      handX: x + dx * Math.cos(rotation) - dy * Math.sin(rotation),
      handY: y + dx * Math.sin(rotation) + dy * Math.cos(rotation)
    };
  }

  function banditBlade(bandit, arc, pose = banditArmPose(bandit, bandit.facing, 0, arc * .36, 0), heading = bandit.attackAngle) {
    const lift = banditHeight * .39 - 5;
    const x = pose.handX;
    const y = pose.handY + lift;
    const targetX = bandit.x + Math.cos(heading) * banditStats.reach;
    const targetY = bandit.y + Math.sin(heading) * banditStats.reach;
    const angle = Math.atan2(targetY - y, targetX - x) + arc;
    const dx = Math.cos(angle);
    const dy = Math.sin(angle);
    return {
      x, y, lift, dx, dy, angle, length: 35
    };
  }

  function drawBanditBlade(blade) {
    ctx.save();
    ctx.translate(blade.x, blade.y - blade.lift);
    ctx.rotate(blade.angle);
    ctx.fillStyle = "#453027";
    ctx.fillRect(-5, -1.5, 10, 3);
    ctx.fillStyle = "#bc964e";
    ctx.fillRect(4, -4, 2, 8);
    ctx.fillStyle = "#cbd4d6";
    ctx.strokeStyle = "#47474b";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(6, -2);
    ctx.lineTo(blade.length - 5, -2.5);
    ctx.lineTo(blade.length, 0);
    ctx.lineTo(blade.length - 6, 2);
    ctx.lineTo(6, 2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  function splitBanditArms(image, facing) {
    if (banditLayers.has(facing)) return banditLayers.get(facing);
    const width = image.naturalWidth;
    const height = image.naturalHeight;
    const makeLayer = () => {
      const layer = document.createElement("canvas");
      layer.width = width;
      layer.height = height;
      return layer;
    };
    const body = makeLayer();
    const bodyCtx = body.getContext("2d");
    bodyCtx.drawImage(image, 0, 0);
    bodyCtx.globalCompositeOperation = "destination-out";
    const arms = banditArms[facing].map(arm => {
      if (!arm) return null;
      const layer = makeLayer();
      const armCtx = layer.getContext("2d");
      armCtx.beginPath();
      for (const [x, y] of arm[4]) armCtx.lineTo(x * width, y * height);
      armCtx.closePath();
      armCtx.clip();
      armCtx.drawImage(image, 0, 0);
      bodyCtx.drawImage(layer, 0, 0);
      return layer;
    });
    const layers = { body, arms };
    banditLayers.set(facing, layers);
    return layers;
  }

  function drawTraveler(member) {
    ctx.save();
    ctx.globalAlpha = member.opacity;
    const index = banditFacing(member.heading);
    if (!member.leader) {
      drawCaravanMount({ ...member, mount: travelerCamel }, index, !travelerNearby() && !travelerDialog.open);
    } else {
      const image = banditSprites[index];
      if (image.complete && image.naturalWidth) {
        const width = banditWidth(image), height = banditHeight;
        const stride = Math.sin(member.stride);
        const left = member.x - width / 2, top = member.y + 5 - height;
        const bob = -Math.abs(stride) * 1.5;
        const split = Math.floor(image.naturalHeight * .76);
        const torso = height * split / image.naturalHeight;
        const half = Math.floor(image.naturalWidth / 2);
        ctx.beginPath();
        ctx.ellipse(member.x, member.y + 5, height * .24, height * .1, 0, 0, Math.PI * 2);
        ctx.fillStyle = "#37261955";
        ctx.fill();
        ctx.filter = "sepia(.35) hue-rotate(22deg) saturate(1.2)";
        ctx.drawImage(image, 0, split, half, image.naturalHeight - split,
          left + stride, top + torso + bob, width * half / image.naturalWidth, height - torso);
        ctx.drawImage(image, half, split, image.naturalWidth - half, image.naturalHeight - split,
          left + width * half / image.naturalWidth - stride, top + torso + bob,
          width * (image.naturalWidth - half) / image.naturalWidth, height - torso);
        ctx.drawImage(image, 0, 0, image.naturalWidth, split, left, top + bob, width, torso);
      }
    }
    ctx.restore();
    if (member.leader && travelerNearby() && !travelerDialog.open) {
      ctx.save();
      ctx.font = "600 13px system-ui";
      ctx.textAlign = "center";
      const label = "F · İletişime geç";
      const width = ctx.measureText(label).width + 20;
      ctx.fillStyle = "#2c201ae8";
      ctx.fillRect(member.x - width / 2, member.y - banditHeight - 27, width, 22);
      ctx.fillStyle = "#ffe3a9";
      ctx.fillText(label, member.x, member.y - banditHeight - 12);
      ctx.restore();
    }
  }

  function drawBandit(now, bandit) {
    const { x, y, facing } = bandit;
    const image = banditSprites[facing];
    if (bandit.attackAt > now) {
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.arc(x, y, banditStats.reach, bandit.attackAngle - Math.PI / 4, bandit.attackAngle + Math.PI / 4);
      ctx.closePath();
      ctx.fillStyle = "#b94a4544";
      ctx.fill();
      ctx.strokeStyle = "#b94a45";
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.ellipse(x, y + 5, banditHeight * .24, banditHeight * .1, 0, 0, Math.PI * 2);
    ctx.fillStyle = "#37261955";
    ctx.fill();
    if (image.complete && image.naturalWidth) {
      const height = banditHeight;
      const width = banditWidth(image);
      const stride = bandit.walking ? Math.sin(bandit.stride) : 0;
      const bob = bandit.walking ? -Math.abs(stride) * 1.5 : 0;
      const xLeft = x - width / 2;
      const yTop = y + 5 - height;
      const { body, arms } = splitBanditArms(image, facing);
      const swinging = bandit.attackAt > now || now - bandit.contactAt < banditSwingTail;
      let arc = 0;
      if (bandit.attackAt > now) {
        const progress = 1 - (bandit.attackAt - now) / banditStats.windup;
        arc = progress < .65 ? -1.25 * progress / .65 : -1.25 * (1 - progress) / .35;
      } else if (swinging) {
        const follow = clamp((now - bandit.contactAt - 32) / (banditSwingTail - 32), 1);
        arc = 1.35 * Math.sin(follow * Math.PI / 2);
      }
      const right = banditArmPose(bandit, facing, 0, swinging ? arc * .36 : stride * .24, bob);
      const drawArm = (index, pose) => {
        const arm = arms[index];
        if (!arm) return;
        ctx.save();
        ctx.translate(pose.x, pose.y);
        ctx.rotate(pose.rotation);
        ctx.drawImage(arm, xLeft - pose.x, yTop + bob - pose.y, width, height);
        ctx.restore();
      };
      const drawRight = () => {
        drawArm(0, right);
        if (swinging) drawBanditBlade(banditBlade(bandit, arc, right));
        if (!arms[0]) {
          ctx.beginPath();
          ctx.moveTo(right.x, right.y);
          ctx.lineTo(right.handX, right.handY);
          ctx.lineWidth = 4;
          ctx.strokeStyle = "#403932";
          ctx.stroke();
          ctx.beginPath();
          ctx.arc(right.handX, right.handY, 2, 0, Math.PI * 2);
          ctx.fillStyle = "#9b7055";
          ctx.fill();
        }
      };
      ctx.save();
      if (now - bandit.hitAt < 150) ctx.filter = "brightness(1.45)";
      const rightBehind = facing === 5 || facing === 6 || facing === 7;
      if (rightBehind) drawRight();
      if (bandit.walking) {
        const split = Math.round(image.naturalHeight * .76);
        const torso = height * split / image.naturalHeight;
        const feet = height - torso;
        const half = Math.floor(image.naturalWidth / 2);
        const leftWidth = width * half / image.naturalWidth;
        const sideStep = Math.sin(facing * Math.PI / 4) * stride * 2;
        ctx.drawImage(image, 0, split, half, image.naturalHeight - split,
          xLeft + sideStep, yTop + torso + bob, leftWidth, feet + stride * 2 - bob);
        ctx.drawImage(image, half, split, image.naturalWidth - half, image.naturalHeight - split,
          xLeft + leftWidth - sideStep, yTop + torso + bob, width - leftWidth, feet - stride * 2 - bob);
        ctx.drawImage(body, 0, 0, image.naturalWidth, split, xLeft, yTop + bob, width, torso);
      } else {
        ctx.drawImage(body, xLeft, yTop, width, height);
      }
      drawArm(1, banditArmPose(bandit, facing, 1, -stride * .24, bob));
      if (!rightBehind) drawRight();
      ctx.restore();
    }
    const maxHp = bandit.stats?.hp ?? banditStats.hp;
    if (bandit.hp > 0 && Math.hypot(x - player.x, y - player.y) <= WILDLIFE_HEALTH_RANGE) {
      drawHealthBar(x, y - banditHeight - 3, bandit.hp / maxHp, bandit.hp, maxHp);
    }
  }

  function drawEnemy(now) {
    const deathAge = !enemy.hp && enemyDeath ? now - enemyDeath.at : null;
    if (deathAge !== null && deathAge >= deathFx.collapse) {
      drawSandBurst(deathAge);
      return;
    }
    const age = Math.max(0, now - enemy.hitAt);
    const hit = Math.max(0, 1 - age / 150);
    const x = enemy.x + (hit ? Math.sin(age * .1) * hit * 3 : 0);
    const y = enemy.y - 8 + Math.sin(now * .004) * 1.4;
    ctx.save();
    if (deathAge !== null) {
      const collapse = clamp(deathAge / deathFx.collapse, 1);
      ctx.globalAlpha = 1 - collapse;
      ctx.translate(enemy.x, enemy.y + 5);
      ctx.scale(1 + collapse * .35, 1 - collapse * .85);
      ctx.translate(-enemy.x, -enemy.y - 5);
    }
    if (enemy.attackAt > now) {
      ctx.beginPath();
      ctx.moveTo(enemy.x, enemy.y);
      ctx.arc(enemy.x, enemy.y, enemyStats.reach, enemy.attackAngle - Math.PI / 4, enemy.attackAngle + Math.PI / 4);
      ctx.closePath();
      ctx.fillStyle = "#b33b3655";
      ctx.strokeStyle = "#b33b36";
      ctx.lineWidth = 1;
      ctx.fill();
      ctx.stroke();
    }
    ctx.fillStyle = "#50362560";
    ctx.beginPath();
    ctx.ellipse(enemy.x, enemy.y + 6, 16, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(x - 16, y + 3);
    ctx.quadraticCurveTo(x - 17, y - 7, x - 9, y - 10);
    ctx.quadraticCurveTo(x, y - 16, x + 9, y - 10);
    ctx.quadraticCurveTo(x + 17, y - 7, x + 16, y + 3);
    ctx.quadraticCurveTo(x + 15, y + 11, x, y + 10);
    ctx.quadraticCurveTo(x - 15, y + 11, x - 16, y + 3);
    ctx.fillStyle = hit ? "#ecc8a0" : "#a26046";
    ctx.strokeStyle = "#543121";
    ctx.lineWidth = 2;
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#452a21";
    ctx.fillRect(x - 7, y - 1, 4, 4);
    ctx.fillRect(x + 3, y - 1, 4, 4);
    if (enemy.hp > 0 && Math.hypot(enemy.x - player.x, enemy.y - player.y) <= WILDLIFE_HEALTH_RANGE)
      drawHealthBar(enemy.x, y - 21, enemy.hp / enemyStats.hp);
    ctx.restore();
    if (deathAge !== null) drawSandBurst(deathAge);
  }

  function drawSandBurst(age) {
    const { drop, grains } = enemyDeath;
    const t = clamp(age / deathFx.duration, 1);
    const spread = 1 - (1 - t) ** 2;
    ctx.save();
    ctx.globalAlpha = (1 - t) ** 1.3;
    for (const grain of grains) {
      const x = drop.x + grain.dx * spread;
      const y = drop.y + grain.dy * spread - grain.lift * 4 * t * (1 - t);
      ctx.fillStyle = grain.color;
      ctx.fillRect(x, y, grain.size, grain.size);
    }
    ctx.restore();
  }

  function drawDirhemDrop(drop, now) {
    const { x, y } = drop;
    const elapsed = drop === enemyDeath?.drop ? now - enemyDeath.at - deathFx.coinRelease : deathFx.coinFlight;
    if (elapsed < 0) return;
    const t = clamp(elapsed / deathFx.coinFlight, 1);
    const rise = 7 * (1 - t) + 12 * Math.sin(Math.PI * t);
    ctx.save();
    ctx.fillStyle = "#51382955";
    ctx.beginPath();
    ctx.ellipse(x, y + 4, 11, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    for (const [dx, dy] of [[-5, 1], [5, 2], [0, -4]]) {
      const coinX = x + dx * t;
      const coinY = y + dy * t - rise;
      ctx.beginPath();
      ctx.ellipse(coinX, coinY, 5, 3.5, -.18, 0, Math.PI * 2);
      ctx.fillStyle = "#ece9d8";
      ctx.strokeStyle = "#62564b";
      ctx.lineWidth = 1;
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#aca795";
      ctx.fillRect(coinX - 2, coinY, 4, 1);
    }
    ctx.restore();
  }

  const townSky = session?.expedition && window.KervanciEnvironment.townSky(
    window.KervanciHicaz.regions.get(window.KervanciHicaz.start).settings, state);
  const townSkies = new Map();
  function inView(x, y, margin) {
    return x >= camera.x - margin && y >= camera.y - margin &&
      x <= camera.x + camera.width + margin && y <= camera.y + camera.height + margin;
  }
  // Scale the static terrain once per resolution. Keep only one extra surface,
  // bounded even when the player has a very large map or a high-DPI screen.
  let backdrop;
  const treeCacheBudget = 5000000;
  function drawStandingTree(node, frame, art, root, flipped, scale, shake, alpha) {
    const { sx, sy, trees } = backdrop;
    const { image, rootX, rootY } = frame;
    const width = Math.ceil(image.naturalWidth * scale * sx);
    const height = Math.ceil(image.naturalHeight * scale * sy);
    const left = flipped ? image.naturalWidth - rootX : rootX;
    const x = Math.round((node.x + shake - camera.x - left * scale) * sx);
    const y = Math.round((root - camera.y - rootY * scale) * sy);
    if (x + width < 0 || y + height < 0 || x >= canvas.width || y >= canvas.height) return;
    // Bucket the cached raster size. Draw at the exact world size and root to
    // keep silhouettes aligned with falling frames, hitboxes and existing saves.
    const scaleStep = Math.round((node.scale ?? 1) * 32);
    const key = art.tier + ":" + scaleStep + ":" + Number(flipped) + ":" + (image.currentSrc || image.src);
    let tile = trees.get(key);
    if (!tile) {
      const rasterScale = scale * scaleStep / 32 / (node.scale ?? 1);
      const rasterWidth = Math.max(1, Math.ceil(image.naturalWidth * rasterScale * sx));
      const rasterHeight = Math.max(1, Math.ceil(image.naturalHeight * rasterScale * sy));
      const pixels = rasterWidth * rasterHeight;
      if (backdrop.treePixels + pixels > treeCacheBudget) {
        drawTreeFrame(frame, node.x + shake, root, flipped, alpha, scale);
        return;
      }
      tile = document.createElement("canvas");
      tile.width = rasterWidth;
      tile.height = rasterHeight;
      const painter = tile.getContext("2d");
      if (flipped) { painter.translate(rasterWidth, 0); painter.scale(-1, 1); }
      painter.drawImage(image, 0, 0, rasterWidth, rasterHeight);
      trees.set(key, tile);
      backdrop.treePixels += pixels;
    }
    // The actor pass is already transformed to world coordinates.
    // Only fading trees need to touch the context state.
    if (alpha !== 1) ctx.globalAlpha = alpha;
    ctx.drawImage(tile, camera.x + x / sx, camera.y + y / sy, width / sx, height / sy);
    if (alpha !== 1) ctx.globalAlpha = 1;
  }
  function drawFloor(source, sx, sy) {
    if (backdrop?.source !== source || backdrop.sx !== sx || backdrop.sy !== sy) {
      const width = Math.ceil(source.width * sx), height = Math.ceil(source.height * sy);
      let image = source;
      if ((sx !== 1 || sy !== 1) && width * height <= 8000000) {
        image = document.createElement("canvas");
        image.width = width;
        image.height = height;
        image.getContext("2d", { alpha: false }).drawImage(source, 0, 0, source.width * sx, source.height * sy);
      }
      backdrop = { source, image, sx, sy, trees: new Map(), treePixels: 0 };
    }
    if (backdrop.image === source) {
      ctx.drawImage(source, camera.x, camera.y, camera.width, camera.height, 0, 0, canvas.width, canvas.height);
    } else {
      ctx.drawImage(backdrop.image, Math.round(camera.x * sx), Math.round(camera.y * sy),
        canvas.width, canvas.height, 0, 0, canvas.width, canvas.height);
    }
  }
  function drawTargetRing(target, now, hovered, start, end) {
    const flying = wildlifeAirborne(target);
    const pulse = hovered ? (Math.sin(now / 145) + 1) * .5 : 0;
    ctx.save();
    if (hovered) {
      ctx.globalAlpha = .98;
      ctx.setLineDash([8, 5]);
      ctx.lineDashOffset = -now / 38;
    } else ctx.setLineDash([]);
    ctx.beginPath();
    ctx.ellipse(target.x, target.y - (flying ? target.bodyHeight : 0),
      target.radius + (hovered ? 12 + pulse * 4 : 12),
      flying ? (hovered ? 21 + pulse * 3 : 21) : (hovered ? 10 + pulse * 3 : 10),
      0, start, end);
    ctx.strokeStyle = hovered ? "#9d3f00" : "#25130e";
    ctx.lineWidth = hovered ? 7 : 1.75;
    ctx.stroke();
    ctx.strokeStyle = hovered ? "#ffe500" : "#ff3025";
    ctx.lineWidth = hovered ? 3.5 : .85;
    ctx.stroke();
    ctx.restore();
  }

  function draw(now) {
    const wallNow = Date.now();
    treeLandingEffects.prune(wallNow);
    const landscapeGround = city.landscape?.ground;
    const sx = canvas.width / camera.width, sy = canvas.height / camera.height;
    if (city.drawGround) {
      if (!floors.has("taif")) floors.set("taif", terrain(maps.taif));
      city.drawGround(ctx, camera, sx, sy, floors.get("taif"));
      // Streamed ground has no full-size floor, but uses the same tree raster cache.
      if (backdrop?.sx !== sx || backdrop.sy !== sy) {
        backdrop = { sx, sy, trees: new Map(), treePixels: 0 };
      }
    } else if (landscapeGround?.complete && landscapeGround.naturalWidth) {
      if (floors.get(world.map) !== landscapeGround) floors.set(world.map, landscapeGround);
    } else if (!floors.has(world.map)) {
      floors.set(world.map, terrain(city));
    }
    if (!city.drawGround) drawFloor(floors.get(world.map), sx, sy);
    ctx.save();
    ctx.scale(sx, sy);
    ctx.translate(-camera.x, -camera.y);
    mapTest?.weatherArt.ground(ctx, camera);
    const hoverTarget = pointer && targetAt({ x: pointer.x + camera.x, y: pointer.y + camera.y })?.enemy;
    if (hoverTarget && targetVisible(hoverTarget) && hoverTarget !== lock?.enemy)
      drawTargetRing(hoverTarget, now, true, Math.PI, Math.PI * 2);
    if (lock && targetVisible(lock.enemy)) drawTargetRing(lock.enemy, now, false, Math.PI, Math.PI * 2);
    mapTest?.drawCamps?.(ctx, camera);
    ctx.fillStyle = "#6c4732";
    ctx.font = "600 16px system-ui";
    ctx.textAlign = "center";
    const showTown = desert || (world.map === "taif" && floors.get("taif") === townFloor);
    if (showTown) {
      if (desert) desert.signs(ctx, camera, inView);
      else taifArt.wayfinding(ctx, city, session?.expedition, inView);
      if (nearby && !nearby.to) taifArt.threshold(ctx, nearby);
    } else {
      if (world.map === "taif" && !session?.expedition) {
        ctx.fillText("Taif Kapısı", gate.x, gate.y + 56);
        ctx.fillStyle = "#473123";
        ctx.fillText(city.eastExit.name, city.eastExit.x - 12, city.eastExit.y - 26);
      }
      ctx.fillStyle = "#473123";
      if (!session) ctx.fillText(city.exit.name, city.exit.x + 22, city.exit.y - 26);
      city.places.forEach(drawEntrance);
    }
    rain.drawGround();
    if (world.map === "rural") dirhemDrops.forEach(drop => drawDirhemDrop(drop, now));
    if (hasTrees()) drawWoodDrops(now);
    arrowDrops.entries.forEach(drop => {
      ctx.save();
      ctx.globalAlpha = Math.min(1, Math.max(0, (drop.expires - now) / 2500));
      drawArrow(drop.x, drop.drawY, drop.angle);
      ctx.restore();
    });
    for (const spear of thrownSpears) {
      if (spear.map === world.map) {
        drawThrownSpear(spear.x, spear.drawY, spear.angle);
      }
    }
    const visibleIndex = resourceIndex();
    const visibleNodes = visibleIndex ? visibleIndex.query(camera.x - 320, camera.y - 100,
      camera.x + camera.width + 320, camera.y + camera.height + 330) : resources();
    const nodes = visibleNodes.filter(node => {
      if (node.kind === "wood") return inView(node.x, node.y, 330);
      const def = kinds[node.kind];
      return inView(node.x, node.y, Math.max(def.w, def.h) / 2 + 18) &&
        (active(node) || def.stump || (def.tool === "pickaxe" && now - (hitTimes.get(node) ?? -Infinity) < 120));
    });
    const showEnemy = (enemyVisible() || (world.map === "rural" && enemyDeath)) &&
      (!city.landscape || inView(enemy.x, enemy.y, 150));
    const actors = nodes.map(node => ({ y: node.y, node }));
    desert?.drawTreeShadows(ctx, nodes);
    const fieldTent = currentFieldTent();
    if (fieldTent && inView(fieldTent.x + fieldTent.w / 2, fieldTent.y + fieldTent.h / 2, 200))
      actors.push({ y: fieldTent.y + fieldTent.h, draw: () => drawFieldTent(fieldTent) });
    city.landscape?.actors(actors, ctx, camera, player, now, drawTree, wallNow);
    for (const horse of debugMustangs.get(city) || []) {
      if (inView(horse.x,horse.y,115)) actors.push({y:horse.y,draw:()=>{
        lasso.drawCollar(ctx,horse,false);
        horse.draw(ctx);
        lasso.drawCollar(ctx,horse,true);
      }});
    }
    const mustang = city.landscape?.mustang;
    if (mustang && inView(mustang.x, mustang.y, 115)) {
      actors.push({ y: mustang.y, draw: () => {
        lasso.drawCollar(ctx,mustang,false);
        mustang.draw(ctx);
        lasso.drawCollar(ctx,mustang,true);
      } });
    }
    const followers = caravanFollowers();
    if (joiningMustang && !joiningMustang.onTrail) {
      const slot=followers.findIndex(f=>f.mount===joiningMustang.mount);
      if (slot>=0) followers.splice(slot,1);
      const animal=joiningMustang;
      animal.turn=mountTurnPose(animal.mount,animal.index,now);
      actors.push({y:animal.y,draw:()=>drawTurningMount(animal,
        index=>drawCaravanMount(animal,index,animal.moving))});
    }
    const leader = riding() && drinkStartedAt === null ? {
      x: player.x, y: player.y, mount: mounts.list[mounts.riding], stride: riddenStride(mounts.list[mounts.riding]), rider: true
    } : null;
    if (leader) leader.turn = mountTurnPose(leader.mount, (player.facing + 2) % 8, now);
    for (const follower of followers) follower.turn = mountTurnPose(follower.mount, follower.index, now);
    // Mount sprites cover the rope wherever their silhouettes overlap it.
    drawCaravanRopes(leader, followers);
    for (const follower of followers) {
      actors.push({ y: follower.y, draw: () => drawTurningMount(follower,
        index => drawCaravanMount(follower,index,walking || follower.mount===joiningMustang?.mount)) });
    }
    if (mounts.parked?.map === caravanMap()) {
      for (const animal of mounts.parked.animals) {
        if (inView(animal.x, animal.y, 150)) {
          actors.push({ y: animal.y, draw: () => drawCaravanMount(animal, animal.index, false) });
        }
      }
    }
    if (showEnemy) actors.push({ y: enemy.y, draw: drawEnemy });
    for (const b of enemies) {
      if (b.animation && world.map === "rural") {
        if (inView(b.x, b.y, 140)) actors.push({ y: b.y, draw: time => {
          b.animation.draw(ctx, b, time);
          if (b.hp && Math.hypot(b.x - player.x, b.y - player.y) <= WILDLIFE_HEALTH_RANGE)
            drawHealthBar(b.x, b.y - banditHeight - 3, b.hp / b.stats.hp, b.hp, b.stats.hp);
        } });
        continue;
      }
      if (b.isBandit && enemyVisible(b) && b.x >= camera.x - 80 && b.x <= camera.x + camera.width + 80 &&
          b.y >= camera.y - 20 && b.y <= camera.y + camera.height + 100) {
        actors.push({ y: b.y, draw: now => drawBandit(now, b) });
      }
    }
    if (herds || (localHerd && city.landscape)) {
      for (const a of (herds ?? localHerd).nearby) {
        if (a.hidden || !inView(a.x, a.y, desert ? Math.max(60, a.bodyHeight + 50) : 140)) continue;
        const draw = time => {
          const frame = a.draw(ctx, time);
          if (!frame) return;
          drawWildlifeArrows(a, frame);
          const near = Math.hypot(player.x - a.x, player.y - a.y) <= 150;
          if (a.hp) drawNearbyWildlifeHealth(a, frame.top + 4, a.hp / a.maxHp);
          if ((mapTest?.labels || near) && (a.hp || a.drops)) {
            const label = a.hp ? "T" + a.tier + " " + a.species +
              (mapTest?.labels ? " · " + window.KervanciHerds.labels[a.state] : "") :
              Object.keys(a.drops || {}).some(kind => harvest.items[kind]?.knifeLoot) ? "Bıçakla bağırsak topla" : "Av ganimeti";
            ctx.save();
            ctx.textAlign = "center";
            ctx.font = "600 11px system-ui";
            ctx.lineWidth = 3;
            ctx.strokeStyle = "#392617e0";
            ctx.fillStyle = a.hp && a.def.aggression ? "#ffbc98" : "#fff1c3";
            ctx.strokeText(label, a.x, frame.top - 3);
            ctx.fillText(label, a.x, frame.top - 3);
            ctx.restore();
          }
        };
        if (!a.hp && a.frame(now).grounded) draw(now);
        else actors.push({ y: a.y - playerFootOffset, draw });
      }
    }
    if (!herds && world.map === "rural") {
      if (inView(deer.x, deer.y, 140)) actors.push({ y: deer.y, draw: time => {
        drawDeer(time);
        if (!deer.fall) drawNearbyWildlifeHealth(deer, deer.y - 48, 1);
      } });
      // Grounded bodies and their arrows stay below the feet of passing actors.
      for (const animal of wildlife) {
        if (animal.def || !inView(animal.x, animal.y, 140)) continue;
        const draw = time => {
          const body = animal === fox ? fox.draw(ctx, foxSprites, .65, time) :
            animal === lion ? lion.draw(ctx, lionSprites, time) : pars.draw(ctx, parsSprites, time);
          drawWildlifeArrows(animal, body);
          if (body && animal.hp > 0) drawNearbyWildlifeHealth(animal, body.top + body.size * .12, animal.hp / animal.maxHp);
        };
        if (!animal.hp && animal.frame(now).grounded) draw(now);
        else actors.push({ y: animal.y - playerFootOffset, draw });
      }
      for (const member of traveler.members()) if (inView(member.x, member.y, 180))
        actors.push({ y: member.y, draw: () => drawTraveler(member) });
    }
    actors.sort((a, b) => a.y - b.y);
    const drawActor = actor => actor.node ? drawResource(actor.node, now, wallNow) : actor.draw(now);
    let actorIndex = 0;
    for (; actorIndex < actors.length && actors[actorIndex].y <= player.y; actorIndex++) drawActor(actors[actorIndex]);
    drawChiliAura(wallNow);
    drawExtraEffect("honey-48", now - honeyVisualAt, 3000, player.x, player.y - 5);
    drawPlayer(now, leader);
    for (; actorIndex < actors.length; actorIndex++) drawActor(actors[actorIndex]);
    if (hoverTarget && targetVisible(hoverTarget) && hoverTarget !== lock?.enemy)
      drawTargetRing(hoverTarget, now, true, 0, Math.PI);
    if (lock && targetVisible(lock.enemy)) drawTargetRing(lock.enemy, now, false, 0, Math.PI);
    drawSpearPickup(now);
    if (leader?.hand) lasso.draw(ctx, leader.hand, player, pointer && { x:pointer.x+camera.x, y:pointer.y+camera.y });
    for (const arrow of arrows) if (!(arrow.delay > 0)) drawFlyingArrow(arrow);
    const charge = pickCharge || spearCharge;
    if (charge) {
      const duration = pickCharge ? PICK_CHARGE_MS : spearCharge.duration;
      const progress = Math.min(1, Math.max(0, (now - charge.started) / duration));
      ctx.save();
      ctx.fillStyle = "#302219";
      ctx.fillRect(player.x - 19, player.y - 55, 38, 5);
      ctx.fillStyle = progress === 1 ? "#7cbb53" : "#efcb63";
      ctx.fillRect(player.x - 18, player.y - 54, 36 * progress, 3);
      ctx.restore();
    }
    drawArrowImpacts(now);
    if (bowCharge?.path) bowTrajectory.drawPreview(ctx, bowCharge.path);
    if (!rangeHud.hidden) {
      ctx.save();
      ctx.setLineDash([8, 6]);
      ctx.beginPath();
      ctx.arc(player.x, player.y, arrowRange, 0, Math.PI * 2);
      ctx.lineWidth = 3.5;
      ctx.strokeStyle = "#47281363";
      ctx.stroke();
      ctx.lineWidth = 2;
      ctx.strokeStyle = "#fff0ad";
      ctx.stroke();
      ctx.restore();
    }
    city.landscape?.air(ctx, camera, now, state.minute, nodes);
    drawMiningFeedback(now);
    healing.draw(ctx, player);
    defense.draw(ctx, player, Boolean(leader));
    rain.drawAir();
    if (mapTest) mapTest.weatherArt.air(ctx, camera, player);
    else if (townSky) {
      if (!townSkies.has(city)) {
        const lights = city.places.map(p => ({ x: p.x + p.w / 2, y: p.y + p.h }));
        if (city.gate) lights.push(city.gate);
        townSkies.set(city, window.KervanciEnvironmentArt.create(townSky, lights));
      }
      townSkies.get(city).air(ctx, camera, player);
    }
    if (showTown) {
      for (const place of city.places) {
        if (inView(place.x + place.w / 2, place.y, 130)) taifArt.label(ctx, place, player);
      }
    } else if (!mapTest && townSky) {
      // Keep shop and house names readable under the night and storm overlays.
      ctx.save();
      ctx.font = "600 16px system-ui";
      ctx.textAlign = "center";
      ctx.lineJoin = "round";
      ctx.lineWidth = 3;
      ctx.strokeStyle = "#362318df";
      ctx.fillStyle = "#ffefc6";
      for (const place of city.places) {
        const x = place.x + place.w / 2, y = place.y - 10;
        if (!inView(x, y, 120)) continue;
        const label = placeName(place);
        ctx.globalAlpha = Math.abs(x - player.x) < 80 && Math.abs(y - player.y + 40) < 57 ? .4 : 1;
        ctx.strokeText(label, x, y);
        ctx.fillText(label, x, y);
      }
      ctx.restore();
    }
    if (fieldTent && inView(fieldTent.x + fieldTent.w / 2, fieldTent.y, 200)) drawEntrance(fieldTent);
    session?.drawSigns?.(ctx, camera, player);
    ctx.restore();
  }

  function drawDeer(now) {
    const frame = deer.frame(now);
    const sprite = deerSprites[frame.running ? "run" : frame.pose];
    if (!sprite.complete || !sprite.naturalWidth) return;
    ctx.save();
    deerAnimation.drawShadow(ctx, deerSprites, frame, deer.x, deer.y, .65);
    deerAnimation.draw(ctx, deerSprites, frame, deer.x, deer.y, .65);
    for (const spear of deer.spearDrops || [])
      drawThrownSpear(spear.x, spear.drawY, spear.angle);
    if (deer.fall) drawDeerDust(deer.fall);
    ctx.restore();
  }

  function drawDeerDust(fall) {
    for (const [frame, offset, count] of deerAnimation.fallClips[fall.weapon].contacts) {
      const age = (fall.elapsed - frame / deerAnimation.fallFps) / .45;
      if (age < 0 || age >= 1) continue;
      ctx.globalAlpha = .26 * (1 - age) ** 2;
      for (let i = 0; i < count; i++) {
        const x = deer.x + offset * fall.dx + Math.sin(i * 45.1) * (3 + age * 21);
        const y = deer.y + offset * fall.dy * .5 - (2 + i % 6) * Math.sin(age * 2.55);
        ctx.fillStyle = sandColors[i % sandColors.length];
        ctx.beginPath();
        ctx.arc(x, y, 1 + age * 2 + i % 2, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  function toggleBag() {
    if (bag.open) return bag.close();
    if (playerBusy()) return;
    keys.clear();
    held = false;
    nextSwing = null;
    bag.showModal();
  }

  document.getElementById("open-bag").addEventListener("click", toggleBag);
  function aim(event) {
    lastAim = { clientX: event.clientX, clientY: event.clientY };
    pointer = screen.pointerPosition(camera, canvas.getBoundingClientRect(), lastAim);
  }
  canvas.addEventListener("pointermove", event => {
    aim(event);
    if (mining && mining.node !== aimedResource()) mining = null;
  });
  canvas.addEventListener("pointerleave", () => {
    if (bowCharge || spearCharge || pickCharge || lasso.phase === "aim") return;
    pointer = null;
    if (!actionClips[queuedKind]?.mining) return;
    held = false;
    mining = null;
    nextSwing = null;
    swingEffectPending = false;
  });
  canvas.addEventListener("pointerdown", event => {
    const kind = selectedKind();
    const clip = actionClips[kind];
    if (event.button !== 0 || playerBusy()) return;
    if (kind === "lasso") {
      if (lasso.phase || special.active) return;
      const horse = lassoHorse();
      if (!horse) return combatNotice(performance.now(), "Kement için ata bin");
      const block = binekler.tameBlock(mounts,true);
      if (block) return combatNotice(performance.now(),block);
      unlock();
      moveOrder = null;
      held = false;
      nextSwing = mining = null;
      aim(event);
      lasso.begin(event.pointerId,horse,harvest.equippedWeapon(),performance.now());
      canvas.setPointerCapture(event.pointerId);
      aimLasso();
      return;
    }
    unlock();
    moveOrder = null;
    const now = performance.now();
    aim(event);
    if (clip && !harvest.durability(harvest.equippedWeapon())) return showBrokenEquipment(now);
    const item = harvest.items[selectedItem()];
    if (clip && !harvest.weaponUsable(harvest.equippedWeapon())) {
      combatNotice(now, "Bu silah için T" + (item.weaponTier - 1) + " ustalığı 6/6 olmalı.");
      return;
    }
    if (!harvest.canUsePickaxe(kind)) {
      notice.textContent = "Bu kazma için " + harvest.items[harvest.pickaxeRequirement(kind)].name + " ustalığı 6/6 olmalı.";
      notice.hidden = false;
      noticeUntil = now + 1600;
      return;
    }
    const target = clip?.harvest && hasTrees() && aimedResource();
    if (clip?.mining && (!target || kinds[target.kind].tool !== "pickaxe")) {
      if (world.map !== "rural" || !canUseClip(clip) || pickCharge || swingEffectPending) return;
      held = false;
      nextSwing = mining = null;
      pickCharge = { pointerId: event.pointerId, started: now, kind };
      return;
    }
    if (clip?.mining && target && kinds[target.kind].tool === "pickaxe" &&
        harvest.miningDuration(target.kind, kind) === null) {
      showRequiredPickaxe(target, now);
      return;
    }
    if (!canUseClip(clip)) return;
    const clicked = ["sword", "knife", "bow", "spear"].includes(kind) && !rain.pending &&
      targetAt({ x: pointer.x + camera.x, y: pointer.y + camera.y })?.enemy;
    const clickedEnemy = clicked && (kind === "bow" || kind === "spear" || !wildlifeAirborne(clicked)) ? clicked : null;
    if (clickedEnemy && (kind === "sword" || kind === "knife")) return selectEnemy(clickedEnemy);
    const treeTarget = target?.kind === "wood" && clip.harvest && !clip.mining ? target : null;
    if (treeTarget && !harvest.treeCutProfile(treeTarget, kind)) {
      showRequiredAxe(treeTarget, now);
      return;
    }
    if (kind === "bow") {
      if (!harvest.count("arrow")) return showNoArrows(now);
      if (bowCharge || rain.pending || (!clickedEnemy && now < swungAt + swingCooldown(swingKind))) return;
      const arcHeight = bowTrajectory.DEFAULT_ARC;
      bowCharge = { enemy: clickedEnemy, started: now, item: selectedItem(), pointerId: event.pointerId, arcHeight, desiredHeight: arcHeight };
      bowPreview(bowCharge);
      return;
    }
    if (kind === "spear") {
      spearCharge = { enemy: clickedEnemy, item: selectedItem(), pointerId: event.pointerId, started: now,
        duration: harvest.combatTime("spear", SPEAR_CHARGE_MS) };
      return;
    }
    held = true;
    if (nextSwing !== null && queuedKind === kind) return;
    queuedKind = kind;
    const lastClip = actionClips[swingKind];
    const readyAt = swungAt + (lastClip?.harvest && !lastClip.mining
      ? (treeTarget ? 0 : harvest.axeInterval()) : swingCooldown(swingKind));
    const delay = treeTarget ? harvest.axeInterval(Date.now(), treeTarget, kind) - clip.duration * clip.contactPhase
      : clip.harvest && !clip.mining ? harvest.axeInterval() : clip.startDelay ?? 0;
    nextSwing = Math.max(now + delay, readyAt);
  });
  window.addEventListener("pointermove", event => {
    // Chorded mouse buttons can arrive as pointermove instead of pointerdown/up.
    if (lasso.pointerId === event.pointerId && (!(event.buttons & 1) || event.buttons & 2)) {
      if (event.buttons & 2) suppressAimMenu = true;
      lasso.cancel();
    }
    if ((bowCharge?.pointerId === event.pointerId || spearCharge?.pointerId === event.pointerId) &&
        event.target !== canvas) aim(event);
  });
  window.addEventListener("wheel", event => {
    if (!bowCharge || selectedKind() !== "bow" || playerBusy()) return;
    event.preventDefault();
    const { MIN_ARC, MAX_ARC, ARC_STEP } = bowTrajectory;
    bowCharge.desiredHeight = Math.max(MIN_ARC, Math.min(MAX_ARC,
      bowCharge.desiredHeight - Math.sign(event.deltaY) * ARC_STEP));
  }, { passive: false, capture: true });
  let suppressAimMenu = false;
  window.addEventListener("pointerdown", event => {
    if (event.button === 2 && (lasso.locked || lasso.phase === "bound")) {
      if (lasso.phase !== "flight") lasso.cancel();
      suppressAimMenu = true;
      event.preventDefault();
      return;
    }
    if (event.button === 2) unlock();
    if (event.button === 2 && (bowCharge || spearCharge || pickCharge)) {
      pickCharge = bowCharge = spearCharge = null;
      suppressAimMenu = true;
      event.preventDefault();
    } else {
      suppressAimMenu = false;
    }
  }, true);
  window.addEventListener("contextmenu", event => {
    if (lasso.locked || lasso.phase === "bound") {
      if (lasso.phase !== "flight") lasso.cancel();
      suppressAimMenu = false;
      event.preventDefault();
      return;
    }
    if (suppressAimMenu || bowCharge) {
      bowCharge = null;
      suppressAimMenu = false;
      event.preventDefault();
      return;
    }
    if (event.target !== canvas) return;
    event.preventDefault();
    if (playerBusy() || special.active || document.hidden) return;
    const point = screen.pointerPosition(camera, canvas.getBoundingClientRect(), event);
    const terrain = window.KervanciTerrain;
    const destination = { x: point.x + camera.x, y: point.y + camera.y };
    const pool = mapTest && selectedCharacter === "mustafa" &&
      terrain.obstacleAt(mapTest.map, destination.x, destination.y);
    const now = performance.now();
    moveOrder = null;
    if (pool?.type !== "water") {
      const path = sittingAnimation.routeToPoint(player, destination, blocked);
      if (!path) return combatNotice(now, "Buraya giden açık bir yol bulunamadı.");
      if (path.length) {
        sittingAt = standingAt = null;
        moveOrder = { path };
      }
      return;
    }
    const path = sittingAnimation.routeToShore(player, pool, blocked, terrain.intersects);
    if (!path) return combatNotice(now, "Bu kıyıya yürünebilir bir yol bulunamadı.");
    keys.clear();
    if (path.length) sittingAt = standingAt = null;
    moveOrder = { path, target: pool };
    if (path.length) combatNotice(now, "Su kıyısına gidiyorsun.");
    else drinkAtShore(now);
  });
  window.addEventListener("pointerup", event => {
    if (event.button !== 0) return;
    if (lasso.pointerId === event.pointerId) {
      if (!validLasso() || document.elementFromPoint(event.clientX,event.clientY) !== canvas) return lasso.cancel();
      aim(event);
      lasso.release(event.pointerId,player,aimLasso(),performance.now());
      return;
    }
    if (pickCharge?.pointerId === event.pointerId) {
      const { started, kind } = pickCharge;
      pickCharge = null;
      const now = performance.now();
      if (selectedItem() !== kind || !canUseClip(actionClips[kind]) || document.hidden) return;
      if (now - started < PICK_CHARGE_MS) return combatNotice(now, "Kazma için 5 sn basılı tut.");
      aim(event);
      beginSwing(now, kind, actionClips[kind], { x: pointer.x + camera.x, y: pointer.y + camera.y });
      pickStrike = true;
      return;
    }
    if (spearCharge?.pointerId === event.pointerId) {
      const charge = spearCharge;
      spearCharge = null;
      if (selectedItem() !== charge.item || !canUseClip(actionClips.spear) || document.hidden) return;
      aim(event);
      const now = performance.now();
      const target = { x: pointer.x + camera.x, y: pointer.y + camera.y };
      if (charge.enemy && now - charge.started < charge.duration) return selectEnemy(charge.enemy);
      if (now - charge.started < charge.duration) {
        beginSwing(now, "spear", actionClips.spear, target);
        return;
      }
      const nodes = resources().filter(active).map(node => ({
        x: node.x, y: node.y, radius: radius(node), height: node.height
      }));
      const solids = solidBoxes();
      const direction = Math.atan2(target.y - player.y, target.x - player.x);
      const facing = (Math.round(direction / (Math.PI / 4)) + 8) % 8;
      const path = bowTrajectory.create(spearReleasePoint(facing), spearAimPoint(target), 0, 0, 355, city,
        point => nodes.some(node => bowTrajectory.hitsObstacle(point, node)) ||
          city.landscape?.blocksShot(point) ||
          solids.some(box => bowTrajectory.hitsObstacle(point, box)));
      const stack = harvest.takeEquippedWeapon();
      if (!stack) return;
      arrows.push({ path, progress: 0, spear: true, stack, damage: harvest.items[stack.kind].damage,
        delay: SPEAR_RELEASE_DELAY });
      beginSwing(now, "spear", actionClips.spear, target);
      spearThrowPose = { started: now, facing: swingFacing };
      swingEffectPending = false;
      meleeHitPending = false;
      playOneShot(spearThrust);
      save();
      harvest.render();
      return;
    }
    if (bowCharge?.pointerId === event.pointerId) {
      const charge = bowCharge;
      bowCharge = null;
      if (selectedItem() !== charge.item || !canUseClip(actionClips.bow) || document.hidden) return;
      if (charge.enemy && performance.now() - charge.started < 250) return selectEnemy(charge.enemy);
      if (performance.now() < swungAt + swingCooldown(swingKind)) return;
      if (event.clientX !== charge.cursor.clientX || event.clientY !== charge.cursor.clientY) {
        aim(event);
        bowPreview(charge);
      }
      const now = performance.now();
      beginSwing(now, "bow", actionClips.bow, charge.pose.target);
      swingEffectPending = false;
      looseArrow(now, charge.path);
      return;
    }
    held = false;
    mining = null;
    if (actionClips[queuedKind]?.mining) {
      nextSwing = null;
      swingEffectPending = false;
    }
  });
  canvas.addEventListener("lostpointercapture", event => {
    if (lasso.pointerId === event.pointerId) lasso.cancel();
  });
  window.addEventListener("pointercancel", event => {
    if (lasso.pointerId === event.pointerId) lasso.cancel();
    pickCharge = spearCharge = null;
    bowCharge = null;
    held = false;
    mining = null;
    nextSwing = null;
    if (actionClips[queuedKind]?.mining) swingEffectPending = false;
  });

  const skillsUi = window.KervanciSkills.mount({
    dialog: skillsDialog, harvest, state, swordCooldown: actionClips.sword.cooldown, spearChargeMs: SPEAR_CHARGE_MS
  });
  const skillsButton = document.getElementById("open-skills");
  const skillReadyNotice = document.getElementById("skill-ready-notice");
  let skillNoticeTimer;
  let pendingSkillNotice;
  let displayedSkillNotice;
  function showSkillReady({ tool, level }) {
    displayedSkillNotice = { tool, level };
    skillReadyNotice.textContent = "Ustalık eşiğine ulaştın! · " + (harvest.combatSkill(tool.split(":")[0])?.name ?? harvest.items[tool].name) + " " + level + "/6";
    skillReadyNotice.hidden = false;
    skillsButton.classList.add("is-skill-ready");
    skillsButton.setAttribute("aria-label", "Yetenek ağacı · Yeni seviye için XP hazır");
    clearTimeout(skillNoticeTimer);
    skillNoticeTimer = setTimeout(() => { skillReadyNotice.hidden = true; }, 4500);
  }
  window.addEventListener("kervanci-skill-ready", event => {
    if (skillsDialog.open) pendingSkillNotice = event.detail;
    else showSkillReady(event.detail);
  });
  skillsDialog.addEventListener("close", () => {
    if (pendingSkillNotice) {
      if (skillNoticeStillReady(pendingSkillNotice)) showSkillReady(pendingSkillNotice);
      pendingSkillNotice = null;
    }
  });

  function skillNoticeStillReady({ tool, level }) {
    const [family, tierText] = tool.split(":");
    const tier = Number(tierText || 1);
    if (harvest.combatSkill(family)) {
      return harvest.combatLevel(family, tier) < level && harvest.combatXp(family, tier) >= harvest.combatGoal(level, tier);
    }
    const skill = harvest.toolSkills.find(entry => entry.id === tool);
    return !!skill && harvest.skillLevel(tool) < level && harvest.miningProgress.xp[tool] >= harvest.skillXpTarget(skill, level);
  }

  function clearSkillReady() {
    displayedSkillNotice = null;
    skillsButton.classList.remove("is-skill-ready");
    skillsButton.removeAttribute("aria-label");
    skillReadyNotice.hidden = true;
    clearTimeout(skillNoticeTimer);
  }

  function renderSkills() { skillsUi.render(); }

  skillsButton.addEventListener("click", () => {
    if (playerBusy()) return;
    clearSkillReady();
    keys.clear();
    held = false;
    mining = null;
    nextSwing = null;
    renderSkills();
    skillsDialog.showModal();
  });

  const commandInput = document.getElementById("command-input");
  const commandResult = document.getElementById("command-result");
  const pickaxeCommands = new Map(harvest.miningSkills.map(({ id }) =>
    ["/yt_seviye_kazma_" + harvest.items[id].tier, id]));
  const equipmentCommands = new Map([
    ["/balta", "axe"], ["/kazma", "pickaxe"],
    ["/bicak", "knife"], ["/bıçak", "knife"],
    ["/mizrak", "spear"], ["/mızrak", "spear"],
    ["/kilic", "sword"], ["/kılıc", "sword"], ["/kılıç", "sword"],
    ["/yay", "bow"]
  ]);
  const mapCommands = new Map([
    ["/hurma_bahceleri", "hurma"], ["/sidr_vadisi", "sidr"],
    ["/bakir_tepeleri", "bakir"], ["/sarp_gecit", "sarp"],
    ["/taif_cevresi", "taif-cevresi"], ["/akasya_ovasi", "akasya"],
    ["/kuru_dere", "dere"], ["/kara_harre", "harre"],
    ["/ceylan_vadisi", "vadi"], ["/kervan_vahasi", "vaha"],
    ["/kizil_kumlar", "kum"], ["/issiz_col", "col"],
    ["/taif", "taif"], ["/taif_sehri", "taif"]
  ]);
  function formatMapCommands(includeAlias) {
    if (desert) return ["/d1debug  —  Altı bölgeyi ve sınırlarını göster/gizle.",
      "/d1exit  —  Testi bitir ve asıl kayda dön."];
    if (shared) return ["/taif  —  Taif Şehri", "/kirsal2  —  Taif Kırsalı", "/kirsal3  —  Taif Çayırları",
      "/d1  —  Taif–Mekke çöl testi · geçici oturum"];
    const ruralCodes = Object.entries(window.KervanciKirsal.routes).map(([key, route]) =>
      "/" + key + "  —  " + route.name + " · ayrı deneme kaydı");
    if (terrainPlan) return [...ruralCodes, "/taif  —  Taif Çarşısı", "/geri  —  Asıl kayda dön"];
    return ruralCodes.concat([...mapCommands]
      .filter(([code]) => includeAlias || code !== "/taif_sehri")
      .map(([code, id]) => {
        const name = id === "taif" ? "Taif Şehri · Sefer" :
          window.KervanciHicaz.regions.get(id)?.settings.name || id;
        return code + "  —  " + name;
      }));
  }
  const xpNumber = new Intl.NumberFormat("tr-TR");
  const signedXpNumber = new Intl.NumberFormat("tr-TR", { signDisplay: "exceptZero" });

  document.getElementById("command-form").addEventListener("submit", event => {
    event.preventDefault();
    const [rawCommand, amount, ...extra] = commandInput.value.trim().split(/\s+/);
    const command = rawCommand.toLocaleLowerCase("tr-TR").normalize("NFC");
    const routeKey = command.replace(/^\//, "").replace("ı", "i");
    const ruralCommand = Object.hasOwn(window.KervanciKirsal.routes, routeKey);
    if (desert && (ruralCommand || mapCommands.has(command) || command === "/geri")) {
      commandResult.textContent = "Önce /d1exit ile asıl kayda dön.";
      return;
    }
    if (["/d1", "/d1exit", "/d1debug"].includes(command)) {
      if (amount) {
        commandResult.textContent = "Harita komutuna ek değer yazma.";
        return;
      }
      if (!shared || (!desert && command !== "/d1")) {
        commandResult.textContent = "Taif dünyasında /d1 ile çöl testini başlat.";
        return;
      }
      if (command === "/d1debug") {
        desert.toggleDebug();
        commandDialog.close();
        return;
      }
      const url = new URL(location.href);
      if (command === "/d1exit") url.searchParams.delete("d1");
      else {
        if (!desert) {
          storePosition();
          if (shared.error) {
            commandResult.textContent = shared.error;
            return;
          }
        }
        url.searchParams.set("d1", "1");
      }
      location.replace(url.href);
      return;
    }
    if (shared && (ruralCommand || ["/taif", "/taif_sehri", "/geri"].includes(command))) {
      if (amount) {
        commandResult.textContent = "Harita komutuna ek değer yazma.";
        return;
      }
      commandDialog.close();
      changeMap(ruralCommand ? shared.regions[routeKey].gate :
        { to: "taif", spawn: maps.taif.spawn, facing: 2 });
      return;
    }
    const back = terrainPlan && command === "/geri";
    const town = terrainPlan && ["/taif", "/taif_sehri"].includes(command);
    if (ruralCommand || back || town) {
      if (amount) {
        commandResult.textContent = "Harita komutuna ek değer yazma.";
        return;
      }
      storePosition();
      if (town || (ruralCommand && window.KervanciKirsal.id === routeKey)) {
        commandDialog.close();
        changeMap(town ? maps.rural.exit : maps.taif.eastExit);
      } else {
        try {
          if (back) window.KervanciKirsal.leave();
          else window.KervanciKirsal.open(state, routeKey);
        } catch {
          commandResult.textContent = "Deneme kaydı açılamadı. Tarayıcının depolama alanını kontrol et.";
        }
      }
      return;
    }
    if (command === "/help") {
      if (amount || extra.length) {
        commandResult.textContent = "/help komutuna ek değer yazma.";
        return;
      }
      const tools = [...pickaxeCommands].map(([code, id]) =>
        code + " <XP>  —  " + harvest.items[id].name + " ustalık XP’sini değiştir.");
      commandResult.textContent = [
        "Komutlar",
        "/help  —  Bu komut listesini göster.",
        "/kement  —  At üstünde sol tuşla boyna nişan alıp bırak. İdeal mesafede takip et. Sağ tıkla vazgeç.",
        "/kementtest  —  Boyun, halka merkezi ve sağ el işaretlerini aç/kapat.",
        "/harita  —  Harita ışınlanma kodlarını göster.",
        "/sa <miktar>  —  Sağlık değerini ve kapasitesini değiştir.",
        "/en <miktar>  —  Enerji değerini ve kapasitesini değiştir.",
        "/ac <miktar>  —  Açlık değerini ve kapasitesini değiştir.",
        "/su <miktar>  —  Susuzluk değerini ve kapasitesini değiştir.",
        "/gu <miktar>  —  Güç değerini ve kapasitesini değiştir.",
        ...formatMapCommands(true),
        "/dirhem <miktar>  —  Dirhem ekle.",
        "/ok <miktar>  —  Ok ekle.",
        "/mızrak <miktar> veya /mizrak <miktar>  —  Mızrak ekle.",
        "/balta <1–8>[+]  —  Belirtilen tier baltayı ver.",
        "/kazma <1–8>[+]  —  Belirtilen tier kazmayı ver.",
        "/bicak <1–8>[+]  —  Belirtilen tier bıçağı ver.",
        "/mizrak <1–8>[+]  —  Belirtilen tier mızrağı ver.",
        "/kilic <1–8>[+]  —  Belirtilen tier kılıcı ver.",
        "/yay <1–8>[+]  —  Belirtilen tier yayı ver.",
        "+ kullanılırsa yetenek XP’si tamamlanır, önceki tier kilitleri dirhem harcamadan açılır.",
        ...tools
      ].join("\n");
      return;
    }
    const statCommands = new Map([
      ["/sa", "health"], ["/en", "energy"], ["/ac", "hunger"],
      ["/su", "thirst"], ["/gu", "strength"]
    ]);
    const statKey = statCommands.get(command);
    if (statKey) {
      if (!/^[+-]?\d+$/.test(amount || "") || extra.length) {
        commandResult.textContent = "Pozitif veya negatif tam sayı gir. Örnek /sa +5 ya da /sa -5";
        return;
      }
      const change = Number(amount);
      if (!Number.isSafeInteger(change)) {
        commandResult.textContent = "Değişim miktarı çok büyük.";
        return;
      }
      const stat = state.stats[statKey];
      const limit = window.KervanciIbadet.statLimit(state, statKey);
      const maximum = Math.min(limit, Math.max(0, stat.max + change));
      const current = Math.max(0, Math.min(maximum, stat.current + change));
      const capacityChange = maximum - stat.max;
      const currentChange = current - stat.current;
      stat.max = maximum;
      stat.current = current;
      save();
      window.dispatchEvent(new CustomEvent("kervanci-stat-change", { detail: statKey }));
      commandResult.textContent = window.KervanciIbadet.attributes[statKey][0] + " " +
        (currentChange >= 0 ? "+" : "") + currentChange + " · kapasite " +
        (capacityChange >= 0 ? "+" : "") + capacityChange + " · " + current + "/" + maximum;
      return;
    }
    const equipmentFamily = equipmentCommands.get(command);
    const legacySpearQuantity = equipmentFamily === "spear" && /^\d+$/.test(amount || "") && Number(amount) > 8;
    if (equipmentFamily && !legacySpearQuantity) {
      const match = /^([1-8])(\+?)$/.exec(amount || "");
      if (!match || extra.length) {
        commandResult.textContent = "Tier için 1 ile 8 arasında sayı yaz. XP şartı ve kilitler için sonuna + ekle. Örnek /bicak 8+";
        return;
      }
      const tier = Number(match[1]);
      const suffixedTier = tier === 1 ? "" : String(tier);
      const kind = equipmentFamily === "axe" || equipmentFamily === "pickaxe"
        ? equipmentFamily + suffixedTier
        : equipmentFamily === "bow" && tier === 1 ? "bow" : equipmentFamily + tier;
      if (!kind || !harvest.items[kind]) {
        commandResult.textContent = "Bu tier için ekipman tanımı bulunamadı.";
        return;
      }
      const added = harvest.addItem(kind, 1);
      if (!added) {
        commandResult.textContent = "Envanterinde yer veya taşıma kapasitesi yok. Ekipman eklenmedi.";
        return;
      }
      const prepared = match[2] ? harvest.prepareEquipmentForUse(kind) : null;
      const locked = !harvest.weaponUsable({ kind });
      commandResult.textContent = harvest.items[kind].name + " verildi." +
        (prepared ? " XP şartı tamamlandı, önceki tier kilitleri açıldı. Kullanıma hazır." :
          locked ? " Kullanım kilidini açmak için " + command + " " + tier + "+ yaz." : "");
      return;
    }
    if (command === "/harita") {
      if (amount || extra.length) {
        commandResult.textContent = "/harita komutuna ek değer yazma.";
        return;
      }
      const destinations = formatMapCommands(false);
      commandResult.textContent = "Harita ışınlanma komutları\n" + destinations.join("\n");
      return;
    }
    const destination = mapCommands.get(command);
    if (destination) {
      if (amount || extra.length) {
        commandResult.textContent = "Harita ışınlanma komutuna ek değer yazma.";
        return;
      }
      if (!session?.journey) {
        commandResult.textContent = "Işınlanma komutları yalnızca Dünya veya Sefer haritasında kullanılabilir.";
        return;
      }
      if (destination === "taif") {
        if (!session.expedition) {
          commandResult.textContent = "Taif Şehri komutu Sefer oturumunda kullanılabilir.";
          return;
        }
        commandDialog.close();
        changeMap({ to: "taif", spawn: maps.taif.spawn, facing: 2,
          message: "Komutla Taif Şehri’ne ışınlandın." });
        return;
      }
      const region = window.KervanciHicaz.regions.get(destination)?.settings;
      if (!region) {
        commandResult.textContent = "Harita konumu bulunamadı.";
        return;
      }
      const started = performance.now();
      const map = window.KervanciRegionGenerator.generate(region, session.catalog);
      const elapsed = performance.now() - started;
      commandDialog.close();
      changeMap({ to: "rural", map, elapsed, spawn: map.spawn, facing: 2,
        message: "Komutla " + region.name + " konumuna ışınlandın." });
      return;
    }
    if (command === "/dirhem") {
      const quantity = Number(amount);
      if (!/^\d+$/.test(amount) || !Number.isSafeInteger(quantity) || quantity < 1 || extra.length) {
        commandResult.textContent = "Pozitif bir tam sayı gir. Örnek /dirhem 5000";
        return;
      }
      const balance = state.dirhem + quantity;
      if (!Number.isSafeInteger(balance)) {
        commandResult.textContent = "Toplam dirhem miktarı çok büyük.";
        return;
      }
      state.dirhem = balance;
      save();
      dirhemLabel.textContent = balance + " dirhem";
      commandResult.textContent = xpNumber.format(quantity) + " dirhem eklendi. Yeni bakiye " +
        xpNumber.format(balance) + " dirhem.";
      commandInput.select();
      return;
    }
    if (command === "/kementtest") {
      commandResult.textContent = lasso.toggleDebug() ?
        "Kement testi açık. Yeşil boyun, sarı halka merkezi, mavi sağ el." : "Kement testi kapalı.";
      commandInput.select();
      return;
    }
    if (command === "/mustang") {
      const count=Number(amount);
      if (!/^\d+$/.test(amount || "") || extra.length || count<1 || count>20) {
        commandResult.textContent="Kullanım /mustang 3 (1–20)";
        return;
      }
      const list=debugMustangs.get(city) || [];
      if (list.length+count>20) {
        commandResult.textContent="Bu haritada en fazla 20 komut Mustang’i bulunabilir.";
        return;
      }
      debugMustangs.set(city,list);
      let added=0;
      for (let i=0;i<160 && added<count;i++) {
        const angle=i*2.39996, distance=100+18*Math.sqrt(i);
        const x=player.x+Math.cos(angle)*distance, y=player.y+Math.sin(angle)*distance;
        if (blocked(x,y) || resourceBlocks(x,y,42) || list.some(h=>Math.hypot(h.x-x,h.y-y)<90)) continue;
        const map={width:city.width,height:city.height,landscape:{config:{entry:{x,y}}}};
        const horse=window.KervanciMeadow.wildMustang(map,resourceBlocks,Math.random,dashHazard);
        horse.x=x; horse.y=y;
        list.push(horse);
        added++;
      }
      commandResult.textContent=added+" vahşi Mustang oluşturuldu.";
      return;
    }
    if (command === "/kement") {
      if (amount) {
        commandResult.textContent = "Kullanım /kement";
        return;
      }
      if (!harvest.count("lasso") && !harvest.storeItem("lasso",1)) {
        commandResult.textContent = "Kement için envanterde yer aç.";
        return;
      }
      harvest.select([...world.quick,...world.bag].findIndex(slot => slot?.kind === "lasso"));
      commandResult.textContent = "Kement sağ elinde. At üstünde sol tuşla boyna nişan alıp bırak. İdeal mesafede takip et. Sağ tıkla vazgeç.";
      commandInput.select();
      return;
    }
    if (command === "/ok" || command === "/mızrak" || command === "/mizrak") {
      const item = command === "/ok" ? "arrow" : "spear";
      const label = command === "/ok" ? "ok" : "mızrak";
      const quantity = Number(amount);
      if (!/^\d+$/.test(amount) || !Number.isSafeInteger(quantity) || quantity < 1 || extra.length) {
        commandResult.textContent = "Pozitif bir tam sayı gir. Örnek " + command + " 50";
        return;
      }
      const added = harvest.addItem(item, quantity);
      commandResult.textContent = xpNumber.format(added) + " " + label + " eklendi" +
        (added < quantity ? " · Envanter kapasitesi dolu." : ".");
      commandInput.focus();
      commandInput.select();
      return;
    }
    const tool = pickaxeCommands.get(command);
    if (!tool) {
      commandResult.textContent = "Kazma komutunu 1 ile 8 arasında bir kademe numarasıyla gir.";
      return;
    }
    if (!/^[+-]?\d+$/.test(amount) || extra.length) {
      commandResult.textContent = "Komuttan sonra tek bir tam sayı gir. Örnek: " + command + " 50";
      return;
    }
    const result = harvest.changeMiningXp(tool, Number(amount));
    if (!result) {
      commandResult.textContent = "XP miktarı veya toplam XP çok büyük.";
      return;
    }
    if (result.change) {
      save();
      if (displayedSkillNotice?.tool === tool && !skillNoticeStillReady(displayedSkillNotice)) clearSkillReady();
      if (skillsDialog.open) renderSkills();
    }
    commandResult.textContent = harvest.items[tool].name + " · " + signedXpNumber.format(result.change) +
      " XP · Toplam " + xpNumber.format(result.total) + " XP";
    commandInput.focus();
    commandInput.select();
  });

  function handleCommandShortcut(event) {
    const developerShortcut = event.ctrlKey && event.shiftKey && !event.altKey && !event.metaKey && event.code === "KeyK";
    if (session?.expedition && !developerShortcut) return false;
    if (!event.ctrlKey || event.altKey || event.metaKey ||
        (!developerShortcut && !["Backquote", "IntlBackslash"].includes(event.code) && event.key?.toLowerCase() !== "é")) return false;
    event.preventDefault();
    if (!event.repeat) {
      if (commandDialog.open) commandDialog.close();
      else {
        keys.clear();
        held = false;
        mining = null;
        nextSwing = null;
        commandDialog.showModal();
        commandInput.focus();
      }
    }
    return true;
  }

  if (session?.expedition || shared) {
    document.body.classList.add("expedition");
    document.title = shared ? "Kervancı · Hicaz Bölgesi" : "Kervancı · Taif’ten Hicaz’a";
    if (desert) {
      document.title = "Kervancı · Taif–Mekke çöl testi";
      combatNotice(performance.now(), "Mekke →   ·   F Deve   ·   /d1debug   ·   /d1exit");
    }
  }
  document.getElementById("open-command").addEventListener("click", () => {
    if (playerBusy()) return;
    keys.clear();
    held = false;
    mining = null;
    nextSwing = null;
    commandDialog.showModal();
    commandInput.focus();
  });

  const recipeTabs = recipesDialog.querySelectorAll("[data-recipe-family]");
  document.getElementById("open-improvements").addEventListener("click", () => {
    if (playerBusy()) return;
    keys.clear();
    held = false;
    mining = null;
    nextSwing = null;
    const ap = state.resolvePoints || { balance: 0, streak: 0 };
    document.getElementById("resolve-balance").textContent = "Azim Puanı · " + ap.balance + " AP";
    document.getElementById("resolve-streak").textContent = "Ardışık vakit · " + ap.streak + " · Sonraki AP için " + (5 - ap.streak % 5) + " vakit";
    improvementsDialog.showModal();
  });
  function renderRecipeGuide(family) {
    for (const tab of recipeTabs) {
      tab.setAttribute("aria-pressed", String(tab.dataset.recipeFamily === family));
    }
    const grid = document.getElementById("recipe-grid");
    grid.replaceChildren();
    for (const [kind, recipe] of Object.entries(harvest.toolRecipes)) {
      const item = harvest.items[kind];
      if (item.tool !== family) continue;
      const card = document.createElement("article");
      card.className = "recipe-card";
      const image = document.createElement("img");
      image.src = assetRoot + item.icon;
      image.alt = "";
      const title = document.createElement("h3");
      title.textContent = item.name;
      const materials = document.createElement("ul");
      for (const [input, amount] of Object.entries(recipe.needs)) {
        const material = document.createElement("li");
        material.textContent = amount + " × " + harvest.items[input].name;
        materials.append(material);
      }
      const fee = document.createElement("strong");
      fee.className = "recipe-fee";
      fee.textContent = recipe.price.toLocaleString("tr-TR") + " dirhem";
      const track = document.createElement("button");
      track.type = "button";
      track.className = "recipe-track-guide";
      track.textContent = recipeTracker.isTracked(kind) ? "Eksikleri Göster" : "Takip Et";
      track.addEventListener("click", () => recipeTracker.track(kind));
      card.append(image, title, materials, fee, track);
      const location = document.createElement("p");
      location.className = "recipe-location";
      const head = Object.keys(recipe.needs).find(id => harvest.toolRecipes[id]?.family === family);
      const headShop = harvest.toolRecipes[head]?.shop === "jeweler" ? "Kuyumcuda" : "Demircide";
      location.textContent = recipe.shop === "fieldworkshop"
        ? "T2 · Taif Kırsalı veya Taif Çayırları’ndaki T1 Üretim Çadırı."
        : family === "bow"
        ? "Kol çiftini Marangozda, kabza ve kirişi Okçuda yaptır. Üç parçayı Okçuda birleştir."
        : (recipe.shop === "miner" ? "Madenci" : "Marangoz") +
        " · Baş " + headShop + ", sap Marangozda üretilir.";
      card.insertBefore(location, materials);
      const parent = harvest.pickaxeRequirement(kind);
      if (parent) {
        const requirement = document.createElement("p");
        requirement.className = "recipe-location";
        requirement.textContent = harvest.items[parent].name + " ustalığı 6/6 (" + harvest.skillLevel(parent) + "/6)";
        card.insertBefore(requirement, fee);
      }
      grid.append(card);
    }
    for (const [kind, materials] of Object.entries(harvest.toolOrders)) {
      if (harvest.toolRecipes[kind] || !harvest.items[kind] ||
          !kind.startsWith(family) || !Object.values(materials).some(Boolean)) continue;
      const card = document.createElement("article");
      card.className = "recipe-card";
      const title = document.createElement("h3");
      title.textContent = harvest.items[kind].name + " · Eski sipariş";
      const refund = document.createElement("button");
      refund.type = "button";
      refund.className = "recipe-track-guide";
      refund.textContent = "Malzemeyi geri al";
      refund.addEventListener("click", () => {
        const result = harvest.refundTool(kind);
        if (result === "ok") renderRecipeGuide(family);
        else if (result === "partial") refund.textContent = "Kalan malzemeyi geri al";
        else refund.textContent = "Çantada yer açıp tekrar dene";
      });
      card.append(title, refund);
      grid.append(card);
    }
  }

  for (const tab of recipeTabs) {
    tab.addEventListener("click", () => renderRecipeGuide(tab.dataset.recipeFamily));
  }
  document.getElementById("open-recipes").addEventListener("click", () => {
    if (playerBusy()) return;
    keys.clear();
    held = false;
    mining = null;
    nextSwing = null;
    renderRecipeGuide("pickaxe");
    recipesDialog.showModal();
    recipeTracker.moveTo(recipesDialog);
  });
  recipesDialog.addEventListener("close", () => {
    if (!dialog.open) recipeTracker.moveTo(null);
  });

  function craftingCargo() {
    const inventories = mounts.list.filter(Boolean).map(mount => mount.inventory);
    return [...new Set(inventories)].filter(inventory => inventory !== world.quick && inventory !== world.bag);
  }

  const recipeTracker = window.KervanciRecipeTracker.mount({
    harvest, state, save, getCargo: craftingCargo,
    onGoToRecipe(recipe) {
      if (nearby?.id !== recipe.shop) return false;
      if (modalOpen() && !dialog.open && !recipesDialog.open) return false;
      if (recipesDialog.open) recipesDialog.close();
      openWorkshop(nearby, recipe.id);
      return true;
    }
  });
  window.addEventListener("kervanci-recipe-tracking", () => {
    if (recipesDialog.open) {
      const family = [...recipeTabs].find(tab => tab.getAttribute("aria-pressed") === "true")?.dataset.recipeFamily || "pickaxe";
      renderRecipeGuide(family);
    }
  });

  const workshopUi = window.KervanciWorkshop.mount({
    panel: workshopPanel, harvest, state, getCargo: craftingCargo, tracker: recipeTracker,
    onChange(result, shop) {
      dirhemLabel.textContent = state.dirhem + " dirhem";
      if (result === "ok" || result === "partial") {
        if (shop === "carpenter" && result === "ok") playOneShot(woodCraft);
        renderMount();
      }
    }
  });
  window.addEventListener("kervanci-inventory", () => {
    dirhemLabel.textContent = state.dirhem + " dirhem";
    if (lasso.phase) validLasso();
    renderCaravanLoad();
    if (dialog.open && !workshopPanel.hidden) workshopUi.render();
  });

  function openWorkshop(place, kind) {
    document.getElementById("place-name").textContent = place.name;
    document.getElementById("place-description").textContent = place.description;
    waterskinMarket.hidden = true;
    homeActions.hidden = true;
    workshopPanel.hidden = false;
    workshopUi.open(place.id);
    if (!dialog.open) dialog.showModal();
    recipeTracker.moveTo(dialog);
    if (kind) workshopUi.focus(kind);
  }
  dialog.addEventListener("close", () => {
    if (!recipesDialog.open) recipeTracker.moveTo(null);
  });

  travelWithCaravan();
  bagDialog.addEventListener("close", () => {
    mountPanel.hidden = true;
    bagDialog.classList.remove("with-mount");
    mountPicker.querySelector('[aria-pressed="true"]')?.setAttribute("aria-pressed", "false");
    mountDrag = null;
    bagDrag = null;
    resetCargoFeedback();
  });
  renderMount();
  homeRent.addEventListener("click", () => nearby && rentHome(nearby));
  homeRentDays.addEventListener("change", () => nearby && renderHome(nearby));

  const characterOptions = characterSelect.querySelectorAll("[data-character]");
  const portrait = document.getElementById("portrait");
  function renderCharacterSelection() {
    for (const option of characterOptions) {
      const selected = option.dataset.character === selectedCharacter;
      option.setAttribute("aria-pressed", String(selected));
      if (selected) portrait.querySelector("img").src = option.querySelector("img").src;
    }
  }
  renderCharacterSelection();
  function selectCharacter() {
    if (playerBusy()) return;
    keys.clear();
    renderCharacterSelection();
    characterSelect.showModal();
  }
  document.getElementById("open-character-select").addEventListener("click", selectCharacter);
  portrait.addEventListener("click", selectCharacter);
  for (const option of characterOptions) {
    option.addEventListener("click", () => {
      selectedCharacter = option.dataset.character;
      sittingAt = standingAt = null;
      moveOrder = null;
      mustafaWalkDistance = 0;
      try { if (shared) save(); else if (!session) localStorage.setItem("kervanci-character", selectedCharacter); } catch {}
      renderCharacterSelection();
    });
  }
  document.getElementById("open-character-editor").addEventListener("click", () => {
    characterSelect.close();
    if (playerBusy()) return;
    keys.clear();
    characterEditor.showModal();
    if (!characterEditorFrame.hasAttribute("src")) {
      characterEditorFrame.src = characterEditorFrame.dataset.src;
    }
  });

  characterEditorFrame.addEventListener("load", () => {
    characterEditorFrame.contentDocument?.addEventListener("keydown", event => {
      if (characterEditor.open && handleCommandShortcut(event)) return;
      if (event.key === "Escape" && characterEditor.open && !event.defaultPrevented) {
        event.preventDefault();
        characterEditor.close();
      }
    });
  });

  window.addEventListener("keydown", event => {
    if (event.key === "Escape" && lasso.phase === "aim") {
      lasso.cancel();
      event.preventDefault();
      event.stopPropagation();
      return;
    }
    if (event.key === "Escape" && (spearCharge || pickCharge)) {
      pickCharge = spearCharge = null;
      event.preventDefault();
      event.stopPropagation();
      return;
    }
    if (event.key === "Escape" && bowCharge) {
      bowCharge = null;
      event.preventDefault();
      event.stopPropagation();
      return;
    }
  }, true);
  window.addEventListener("keydown", event => {
    if (animalMarket.open || handleCommandShortcut(event) || commandDialog.open || characterEditor.open) return;
    if (event.code === "Escape" || movementKeys.includes(event.code)) unlock();
    if (event.code === "Escape" && moveOrder) moveOrder = null;
    if (event.code === "KeyB" && !event.repeat && !event.ctrlKey && !event.altKey && !event.metaKey &&
        !event.target.closest?.("input, textarea, select, [contenteditable]") &&
        selectedCharacter === "mustafa" && !playerBusy() && !special.active) {
      event.preventDefault();
      moveOrder = null;
      const now = performance.now();
      if (riding()) toggleRide(mounts.riding);
      if (sittingAt !== null) {
        standingAt = now - Math.max(0, sittingAnimation.sitDuration - (now - sittingAt));
        sittingAt = null;
      } else {
        startSitting(now);
      }
      return;
    }
    if (event.shiftKey && !event.ctrlKey && !event.altKey && !event.metaKey &&
        /^Digit[0-9]$/.test(event.code) &&
        !event.target.closest?.("input, textarea, select, [contenteditable]") && !playerBusy()) {
      event.preventDefault();
      if (event.repeat) return;
      const digit = Number(event.code.at(-1));
      if (digit === 0 || digit === 9) toggleCaravanSeparation(digit === 9);
      else if (mounts.list[digit - 1]) toggleRide(digit - 1);
      return;
    }
    if (!session?.expedition && ["KeyO", "KeyP"].includes(event.code) && !event.shiftKey && !event.ctrlKey &&
        !event.altKey && !event.metaKey && !event.target.closest?.("input, textarea, select, [contenteditable]") &&
        !playerBusy() && selectedKind() === "bow") {
      event.preventDefault();
      if (!event.repeat) {
        keys.add(event.code);
        changeBowCooldown(event.code === "KeyP" ? BOW_COOLDOWN_STEP : -BOW_COOLDOWN_STEP);
        cooldownRepeatAt = performance.now() + 220;
      }
      return;
    }
    if (!session?.expedition && ["KeyY", "KeyU"].includes(event.code) && !event.ctrlKey && !event.altKey && !event.metaKey &&
        !event.target.closest?.("input, textarea, select, [contenteditable]") && !playerBusy() &&
        selectedKind() === "bow") {
      event.preventDefault();
      if (!event.repeat) {
        keys.add(event.code);
        changeArrowSpeed(event.code === "KeyU" ? ARROW_SPEED_STEP : -ARROW_SPEED_STEP);
        speedRepeatAt = performance.now() + 220;
      }
      return;
    }
    if (!session?.expedition && (["KeyK", "KeyL"].includes(event.code) || event.code === "KeyP" && event.shiftKey) &&
        !event.ctrlKey && !event.altKey && !event.metaKey &&
        !event.target.closest?.("input, textarea, select, [contenteditable]") && !playerBusy() &&
        selectedKind() === "bow") {
      event.preventDefault();
      if (!event.repeat) {
        arrowRange = event.code === "KeyP" ? 355 :
          Math.max(50, Math.min(1000, arrowRange + (event.code === "KeyL" ? 25 : -25)));
        showBowRange = true;
        rangeValue.textContent = arrowRange;
        combatNotice(performance.now(), "Test menzili · " + arrowRange + " birim");
      }
      return;
    }
    if (!session?.expedition && event.code === "KeyM" && !event.repeat && !event.ctrlKey && !event.altKey && !event.metaKey &&
        !event.target.closest?.("input, textarea, select, [contenteditable]") && !playerBusy()) {
      if (selectedKind() === "bow") {
        event.preventDefault();
        showBowRange = !showBowRange;
      }
      return;
    }
    if (event.code === "KeyZ" && !event.repeat && !event.ctrlKey && !event.altKey && !event.metaKey &&
        !event.target.closest?.("input, textarea, select, [contenteditable]")) {
      if (playerBusy() || document.hidden) return;
      event.preventDefault();
      const isChili = world.zSlotKind === "chili";
      const result = harvest.useZItem();
      if (result === "ok") {
        if (!isChili) honeyVisualAt = performance.now();
        window.KervanciSpecialAudio.play("bite");
      }
      combatNotice(performance.now(), isChili ? {
        ok: "Acı biber yedin · 20 saniye boyunca hareket hızı %25 artar.",
        active: "Acı biberin etkisi devam ediyor.", empty: "Z yuvasında acı biber yok."
      }[result] : {
        ok: "Bal yedin · 10 dakika boyunca toplama süresi %20 kısa.",
        active: "Balın etkisi devam ediyor.",
        empty: "Z yuvasında bal yok.",
        thirst: "Bal yemek için su barın en az %30 olmalı."
      }[result]);
      return;
    }
    if (event.code === "KeyV" && !event.repeat && !event.ctrlKey && !event.altKey && !event.metaKey &&
        !event.target.closest?.("input, textarea, select, [contenteditable]")) {
      if (playerBusy() || document.hidden) return;
      event.preventDefault();
      const now = performance.now();
      if (!defense.cast(now)) combatNotice(now, "Savunma Kalkanı için " + Math.ceil(defense.remaining / 1000) + " sn kaldı.");
      else {
        window.KervanciSpecialAudio.shield();
        if (notice.textContent.startsWith("Savunma Kalkanı için ")) notice.hidden = true;
      }
      updateDefenseHud();
      return;
    }
    if (event.code === "KeyC" && !event.repeat && !event.ctrlKey && !event.altKey && !event.metaKey &&
        !event.target.closest?.("input, textarea, select, [contenteditable]")) {
      if (playerBusy() || document.hidden) return;
      event.preventDefault();
      const now = performance.now();
      const result = healing.cast(now);
      if (result === "ok" && (notice.textContent === "Canın zaten dolu." || notice.textContent.startsWith("Şifa Dalgası için "))) notice.hidden = true;
      if (result === "cooldown") combatNotice(now, "Şifa Dalgası için " + Math.ceil(healing.remaining / 1000) + " sn kaldı.");
      if (result === "full") combatNotice(now, "Canın zaten dolu.");
      updateHealingHud();
      return;
    }
    if (event.code === "KeyX" && !event.repeat && !event.ctrlKey && !event.altKey && !event.metaKey &&
        !event.target.closest?.("input, textarea, select, [contenteditable]")) {
      event.preventDefault();
      startSpecial(performance.now());
      return;
    }
    if ((event.code === "KeyF" || event.key?.toLowerCase() === "f") && !event.repeat && !playerBusy() &&
        !event.ctrlKey && !event.altKey && !event.metaKey &&
        !event.target.closest?.("input, textarea, select, [contenteditable]")) {
      if (travelerNearby()) {
        event.preventDefault();
        openTravelerMarket();
        return;
      }
      const lastMount = mounts.lastRidden ?? mounts.riding;
      if (riding() || Number.isInteger(lastMount) && mounts.list[lastMount]) {
        event.preventDefault();
        toggleRide(lastMount);
      }
    }
    if (event.code === "KeyI" && !event.repeat) toggleBag();
    if (/^Digit[1-8]$/.test(event.code) && !playerBusy()) {
      const slot = Number(event.code.at(-1)) - 1;
      if (slot !== world.selected) bowCharge = null;
      harvest.select(slot);
    }
    if ((movementKeys.includes(event.code) || sprintKeys.includes(event.code)) && !playerBusy()) {
      event.preventDefault();
      keys.add(event.code);
    }
    if (event.code === "KeyE" && nearby && !playerBusy() && !special.active && !event.repeat) {
      event.preventDefault();
      keys.clear();
      if (nearby.to) {
        if (session?.journey && window.KervanciHicaz.regions.has(nearby.to)) crossRegion(nearby);
        else changeMap(nearby);
        return;
      }
      if (nearby.id === "mosque") {
        mosque.open();
        return;
      }
      if (nearby.id === "animals") {
        market.open();
        return;
      }
      if (nearby.id === "inn") {
        inn.open();
        return;
      }
      if (nearby.id === "dry") return;
      if (nearby.id === "well") {
        startDrinking(performance.now());
        return;
      }
      if (["blacksmith", "jeweler", "carpenter", "miner", "shieldmaster", "swordmaster", "spearmaster", "knifemaster", "fletcher", "fieldworkshop", "hunter"].includes(nearby.id)) {
        openWorkshop(nearby);
        return;
      }
      document.getElementById("place-name").textContent = nearby.name;
      waterskinMarket.hidden = nearby.id !== "market";
      if (!waterskinMarket.hidden) {
        waterskinFeedback.textContent = "";
        for (const { feedback } of equipmentMarket.values()) feedback.hidden = true;
        updateWaterskinBalance();
      }
      document.getElementById("place-description").textContent = nearby.description;
      workshopPanel.hidden = !["blacksmith", "jeweler", "carpenter"].includes(nearby.id);
      if (!workshopPanel.hidden) workshopUi.open(nearby.id);
      homeActions.hidden = !nearby.id.startsWith("TE-");
      if (!homeActions.hidden) renderHome(nearby);
      dialog.showModal();
    }
  });
  function changeArrowSpeed(step) {
    arrowSpeed = Math.max(MIN_ARROW_SPEED, Math.min(MAX_ARROW_SPEED, arrowSpeed + step));
    speedValue.textContent = arrowSpeed;
  }
  function changeBowCooldown(step) {
    const clip = actionClips.bow;
    clip.cooldown = Math.max(MIN_BOW_COOLDOWN, Math.min(MAX_BOW_COOLDOWN, clip.cooldown + step));
    cooldownValue.textContent = clip.cooldown;
  }
  window.addEventListener("keydown", event => {
    if (!["KeyE", "KeyY"].includes(event.code) || event.ctrlKey || event.altKey || event.metaKey ||
        event.target.closest?.("input, textarea, select, [contenteditable]") || playerBusy() || special.active) return;
    const found = nearbyEmbeddedSpear(performance.now());
    const expected = nearby?.to ? "KeyY" : "KeyE";
    if (!found || event.code !== expected) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    if (!event.repeat) spearPickup = { item: found.item, key: event.code, started: performance.now() };
  }, true);
  window.addEventListener("keyup", event => {
    keys.delete(event.code);
    if (spearPickup?.key === event.code) spearPickup = null;
  });
  window.addEventListener("blur", () => { unlock(); spearPickup = null; });
  window.addEventListener("blur", () => {
    lasso.cancel();
    pickCharge = spearCharge = null;
    bowCharge = null;
    keys.clear();
    held = false;
    mining = null;
    nextSwing = null;
    stopFootsteps();
  });
  window.addEventListener("pagehide", () => {
    lasso.cancel();
    stopFootsteps();
    storePosition();
  });
  if (session?.journey) {
    session.store = storePosition;
    document.addEventListener("visibilitychange", () => { if (document.hidden) storePosition(); });
  }
  document.addEventListener("visibilitychange", () => {
    special.update(performance.now(), true);
    healing.update(performance.now(), true);
    defense.update(performance.now(), true);
    rain.update(performance.now(), true);
    if (document.hidden) {
      lasso.cancel();
      bowCharge = null;
      if (rain.pending) rain.clear();
      if (swingKind === "bow") swingEffectPending = false;
      if (queuedKind === "bow") nextSwing = null;
      held = false;
      mining = null;
      if (actionClips[queuedKind]?.mining) nextSwing = null;
      stopFootsteps();
    }
  });

  function stopFootsteps() {
    if (!footstepsActive) return;
    footstepsActive = false;
    footsteps.pause();
    footsteps.currentTime = 0;
  }

  function updateFootsteps() {
    if (!walking || document.hidden || riding()) {
      stopFootsteps();
      return;
    }
    const rate = running ? runFps / walkFps : 1;
    if (footsteps.playbackRate !== rate) footsteps.playbackRate = rate;
    if (!footstepsActive) {
      footstepsActive = true;
      footsteps.play().catch(() => {});
    }
  }

  const updateHudVisibility = screen.mount(resizeView, message => combatNotice(performance.now(), message));
  window.addEventListener("kervanci-resolution", () => resizeView(true));
  resizeView();
  updateRegion();
  const updateJourney = desert?.mountMap(player, camera);
  harvest.refill(Date.now(), canRefill);
  const supplyHuds = [
    { id: "honey", name: "bal", duration: harvest.honeyDurationMs, end: () => harvest.miningProgress.honeyUntil ?? 0 },
    { id: "chili", name: "biber", duration: harvest.chiliDurationMs, end: () => world.chiliUntil ?? 0 }
  ].map(entry => ({ ...entry, hud: document.getElementById(entry.id + "-hud"),
    count: document.getElementById(entry.id + "-hud-count"), time: document.getElementById(entry.id + "-hud-time"), key: "" }));
  function updateHoneyHud() {
    const now = Date.now();
    for (const entry of supplyHuds) {
      const seconds = Math.max(0, Math.ceil((entry.end() - now) / 1000));
      const selected = world.zSlotKind === entry.id;
      const count = selected ? world.honeySlot : 0;
      const key = [seconds, selected, count].join(":");
      if (key === entry.key) continue;
      entry.key = key;
      entry.hud.hidden = !selected && !seconds;
      entry.count.textContent = count + " " + entry.name;
      entry.hud.classList.toggle("is-active", seconds > 0);
      const remaining = Math.min(1, seconds * 1000 / entry.duration);
      entry.hud.style.setProperty("--supply-remaining", String(remaining));
      entry.hud.style.setProperty("--supply-hue", String(Math.round(remaining * 82)));
      entry.time.hidden = seconds === 0;
      entry.time.textContent = Math.floor(seconds / 60) + ":" + String(seconds % 60).padStart(2, "0");
    }
  }
  let previous = performance.now();
  function frame(now) {
    graphics.sample(now, !document.hidden && !changing && !modalOpen());
    if (pickCharge && (selectedItem() !== pickCharge.kind || !canUseClip(actionClips[pickCharge.kind]) ||
        world.map !== "rural" || document.hidden)) pickCharge = null;
    if (spearCharge && (selectedItem() !== spearCharge.item || modalOpen() || changing || document.hidden)) spearCharge = null;
    const hideBowTests = session?.expedition || selectedKind() !== "bow";
    if (speedHud.hidden !== hideBowTests) speedHud.hidden = hideBowTests;
    if (cooldownHud.hidden !== hideBowTests) cooldownHud.hidden = hideBowTests;
    if (selectedKind() === "bow" && !playerBusy() && now >= cooldownRepeatAt) {
      const direction = Number(keys.has("KeyP")) - Number(keys.has("KeyO"));
      if (direction) {
        changeBowCooldown(direction * BOW_COOLDOWN_STEP);
        cooldownRepeatAt = now + 35;
      }
    }
    if (selectedKind() === "bow" && !playerBusy() && now >= speedRepeatAt) {
      const direction = Number(keys.has("KeyU")) - Number(keys.has("KeyY"));
      if (direction) {
        changeArrowSpeed(direction * ARROW_SPEED_STEP);
        speedRepeatAt = now + 35;
      }
    }
    updateHoneyHud();
    const dt = Math.min(0.05, (now - previous) / 1000);
    if (!desert && !session && !modalOpen() && !changing && !document.hidden && !travelerNearby()) {
      traveler.update(dt);
    }
    if (enemyDeath && now - enemyDeath.at >= deathFx.duration) enemyDeath = null;
    finishDrinking(now);
    healing.update(now, modalOpen() || changing || document.hidden);
    updateHealingHud();
    defense.update(now, modalOpen() || changing || document.hidden);
    updateDefenseHud();
    special.update(now, modalOpen() || changing || document.hidden);
    if (mapTest && !modalOpen() && !changing && !document.hidden) {
      mapTest.environment.advance(dt, player, world.nodes, message => combatNotice(now, message));
    }
    pursue(now);
    if (!modalOpen() && !changing && !document.hidden) approachCaravan(dt);
    update(dt, now);
    if (!walking || running || !mustafaWalks[player.facing]) mustafaWalkDistance = 0;
    const casting = lasso.phase && validLasso();
    let horse, afterContact = 0;
    const chasePaused = lasso.chase && (gameMenu.open || modalOpen());
    binekler.refreshMustang(mounts,gameTime());
    if (!chasePaused && !modalOpen() && !changing && !document.hidden)
      for (const extra of debugMustangs.get(city) || []) extra.update(dt,player);
    if (city.landscape?.config?.wildMustang && !mounts.meadowTamed && !chasePaused && !modalOpen() && !changing && !document.hidden) {
      horse = city.landscape.mustang ??= city.landscape.config.wildMustang(city,resourceBlocks,Math.random,dashHazard,mounts.mustangGeneration || 0);
      // A fleeing Mustang can cross the whole neck radius during one frame.
      // Split that frame at impact so the hit test sees the same pose at 30 and 60 FPS.
      afterContact = Math.min(dt,Math.max(0,(now-lasso.arrival)/1000));
      horse.update(dt-afterContact, player);
    }
    if (casting) {
      if (chasePaused) lasso.pause(now);
      else lasso.update(now,dt);
    }
    if (afterContact > 0) horse.update(afterContact, player);
    if (herds) {
      if (!modalOpen() && !changing && !document.hidden) herds.update(dt, now, player, state.minute);
    } else if (!desert) {
      const deerCanWalk = world.map === "rural" && !modalOpen() && !changing && !document.hidden;
      if (deerCanWalk && localHerd) localHerd.update(dt, now, player, state.minute);
      const awake = a => !habitat || (city.landscape && (a.fall || inView(a.x, a.y, 280)));
      if (awake(deer)) deer.update(deerCanWalk ? dt : 0, now, player);
      if (awake(fox)) fox.update(deerCanWalk ? dt : 0, world.map === "rural" ? player : null);
      if (world.map === "rural" && !modalOpen() && !changing) {
        for (const animal of wildlife) {
          if (animal.def) continue;
          if (!animal.hp && now - animal.deadAt > 30000 &&
              Math.hypot(player.x - animal.x, player.y - animal.y) > 250) {
            if (habitat) {
              const home = animal === fox ? habitat.fox : animal === lion ? habitat.lion : habitat.pars;
              if (!deer.fall && Math.hypot(home.x-deer.x, home.y-deer.y) < animal.radius+deerRadius) continue;
              if (wildlife.some(a => a.hp && Math.hypot(a.x-home.x, a.y-home.y) < animal.radius + a.radius) ||
                  Math.hypot(player.x-home.x, player.y-home.y) < 180) continue;
            }
            animal.attachedArrows = [];
            animal.drops = null;
            animal.revive();
          }
        }
      }
      if (awake(pars)) pars.update(deerCanWalk ? dt : 0, now, world.map === "rural" ? player : null,
        () => !city.landscape?.crosses(pars, player) && damagePlayer(now, 8, { type: "enemy", attacker: pars }));
      if (awake(lion)) lion.update(deerCanWalk ? dt : 0, now, world.map === "rural" ? player : null,
        () => !city.landscape?.crosses(lion, player) && damagePlayer(now, 12, { type: "enemy", attacker: lion }));
    }
    collectDirhems(now);
    updateFootsteps();
    updateHooves();
    previous = now;
    attack(now);
    if (!session) {
      refillEnemy(now, enemy, enemyHome, enemyStats);
      refillEnemy(now, bandit, banditHome, banditStats);
      updateEnemy(dt, now, enemy, enemyHome, enemyStats);
      updateEnemy(dt, now, bandit, banditHome, banditStats);
      if (secondBandit) {
        const b = secondBandit.actor;
        refillEnemy(now, b, b.home, b.stats);
        if (!b.walking) b.walkStart = now;
        updateEnemy(dt, now, b, b.home, b.stats);
      }
    } else if (!changing && !modalOpen() && !document.hidden) {
      for (const b of enemies) {
        refillEnemy(now, b, b.home, b.stats);
        updateEnemy(dt, now, b, b.home, b.stats);
      }
    }
    updateArrows(dt, now);
    updateSpearPickup(now);
    if (!modalOpen() && !changing && !document.hidden) {
      for (let i = thrownSpears.length - 1; i >= 0; i--) {
        const spear = thrownSpears[i];
        if (spear.map === world.map && Math.hypot(player.x - spear.x, player.y - spear.y) <= player.radius + 5 &&
            harvest.recoverEquipment(spear.stack ?? { kind: spear.kind ?? "spear" })) {
          thrownSpears.splice(i, 1);
          save();
          harvest.render();
        }
      }
    }
    arrowDrops.update(now, !playerBusy() && !document.hidden ? player : null, kind => {
      const added = harvest.addItem(kind);
      if (added) combatNotice(now, "+1 ok");
      return added;
    });
    rain.update(now, modalOpen() || changing || document.hidden);
    harvest.updateTrees(Date.now(), canRefill, validWoodDrop,
      hasTrees() && !playerBusy() && !document.hidden ? player : null, (count, drop) => {
        woodPulls.push({ x: drop.x, y: drop.y, at: now, kind: drop.kind });
        notice.textContent = "+" + count + " odun";
        notice.hidden = false;
        noticeUntil = now + 1500;
      });
    const kind = selectedKind();
    if (bowCharge) {
      if (selectedItem() !== bowCharge.item || !canUseClip(actionClips.bow) || document.hidden || !hasArrows) {
        bowCharge = null;
      } else {
        bowCharge.arcHeight += (bowCharge.desiredHeight - bowCharge.arcHeight) * (1 - Math.exp(-16 * dt));
        bowPreview(bowCharge);
      }
    }
    updateArcHud();
    const rangeVisible = showBowRange && kind === "bow";
    if (rangeHud.hidden === rangeVisible) rangeHud.hidden = !rangeVisible;
    special.updateHud(kind, !riding() && (kind !== "bow" || hasArrows), rain.pending && kind === "bow");
    if (!notice.hidden && now >= noticeUntil) notice.hidden = true;
    lassoPanel(lasso.chase);
    updateHudVisibility(camera, player);
    if (!changing && now - previousMapSave >= 1000) {
      previousMapSave = now;
      if (loot.prune(dirhemDrops, Date.now())) save();
      harvest.refill(Date.now(), canRefill);
      storePosition();
    }
    draw(now);
    updateJourney?.(now);
    const swinging = isSwinging(selectedKind(), now);
    gaitFrame = walking && !swinging
      ? (gaitFrame + dt * (running ? runFps : walkFps)) % walkFrames
      : 0;
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
})();
