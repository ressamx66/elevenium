"use strict";

(() => {
  const maps = window.KervanciMaps;
  const harvest = window.KervanciKaynak;
  const { world, settings, kinds, assetRoot, bag } = harvest;
  const { state, save } = window.KervanciSave;
  const { secondsPerHour } = window.KervanciIbadet.settings;
  let city = maps[world.map];
  const canvas = document.querySelector("canvas");
  const ctx = canvas.getContext("2d");
  const dialog = document.getElementById("place-dialog");
  const workshopPanel = document.getElementById("workshop-panel");
  const skillsDialog = document.createElement("dialog");
  const commandDialog = document.getElementById("command-dialog");
  const recipesDialog = document.getElementById("recipes-dialog");
  const improvementsDialog = document.getElementById("improvements-dialog");
  skillsDialog.id = "skills-dialog";
  skillsDialog.setAttribute("aria-label", "Yetenek ağacı");
  document.body.append(skillsDialog);
  const animalMarket = document.getElementById("animal-market");
  const buyHorseButton = document.getElementById("buy-horse");
  const buyCamelButton = document.getElementById("buy-camel");
  const buyDonkeyButton = document.getElementById("buy-donkey");
  const animalMarketFeedback = document.getElementById("animal-market-feedback");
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
  const characterEditorFrame = document.getElementById("character-editor-frame");
  const modalOpen = () => commandDialog.open || travelerDialog.open || skillsDialog.open || recipesDialog.open || improvementsDialog.open || characterEditor.open || dialog.open || mosque.isOpen() || bag.open || inn.isOpen();
  const playerBusy = () => modalOpen() || changing || drinkStartedAt !== null;
  const prompt = document.getElementById("prompt");
  const keys = new Set();
  const movementKeys = ["KeyW", "KeyA", "KeyS", "KeyD", "ArrowUp", "ArrowLeft", "ArrowDown", "ArrowRight"];
  const sprintKeys = ["ShiftLeft", "ShiftRight"];
  const sprintMultiplier = 1.6;
  const player = { ...maps.taif.spawn, facing: 6, ...world.position, radius: 14, speed: 130 };
  const homeRecords = state.homes ||= {};
  const mounts = state.mounts ||= { donkey: false };
  mounts.inventory ||= Array(8).fill(null);
  mounts.list ||= Array.from({ length: 8 }, (_, index) => index === 0 && mounts.donkey ? { type: "donkey" } : null);
  if (mounts.donkey && !mounts.list.some(Boolean)) mounts.list[0] = { type: "donkey" };
  let selectedMount = 0;
  mounts.list.forEach((mount, index) => {
    if (mount) mount.inventory ||= index === 0 ? mounts.inventory : Array(8).fill(null);
  });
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
  const donkey = { name: "Eşek", price: 150, capacityGrams: 120000, speed: 1, water: "Düşük", endurance: "Orta", waterLiters: 10, waterUnits: 10, waterHours: 6, icon: assetRoot + "hayvan/esek_3.png" };
  const camel = { name: "Deve", price: 750, capacityGrams: 300000, speed: 1.2, water: "Orta", endurance: "Çok yüksek", waterLiters: 20, waterUnits: 20, waterHours: 12, icon: assetRoot + "hayvan/deve_2.png" };
  const horse = { name: "At", price: 450, capacityGrams: 180000, speed: 2, water: "Yüksek", endurance: "Düşük", waterLiters: 30, waterUnits: 30, waterHours: 4, icon: "horse/at_2.png" };
  const speciesByType = { donkey, camel, horse };
  const resalePrice = species => Math.floor(species.price * .75);
  const mountSpecies = mount => speciesByType[mount?.type] ?? donkey;
  harvest.setMountCapacityResolver(inventory => {
    const mount = mounts.list.find(entry => entry?.inventory === inventory);
    return mount ? mountSpecies(mount).capacityGrams : 0;
  });
  const caravanSpeedMultiplier = () => {
    const activeMounts = mounts.list.filter(Boolean);
    if (!activeMounts.length) return 1;
    return activeMounts.reduce((total, mount) => total + mountSpecies(mount).speed, 0) / activeMounts.length;
  };
  const riding = () => Number.isInteger(mounts.riding) && Boolean(mounts.list[mounts.riding]);
  const donkeyViews = [
    { width: 18.2, height: 58, seat: [.50,.34], front: true },
    { width: 36.8, height: 57, seat: [.44,.34], front: true },
    { width: 62.8, height: 58, seat: [.43,.24] },
    { width: 48.6, height: 54, seat: [.46,.24] },
    { width: 24.9, height: 57, seat: [.50,.24] },
    { width: 48.6, height: 54, seat: [.54,.24] },
    { width: 62.8, height: 58, seat: [.57,.24] },
    { width: 36.8, height: 57, seat: [.56,.34], front: true }
  ];
  // Visible legs in back, diagonal, profile, diagonal-front and front views.
  // Each entry is a joint, stride offset and outline in normalized image coordinates.
  const donkeyLegs = [
    [
      [[.25,.66], 0, [[.10,.65],[.43,.65],[.46,.78],[.38,1],[.13,1],[.16,.82]]],
      [[.73,.66], 2, [[.57,.65],[.89,.65],[.84,.82],[.94,1],[.65,1],[.56,.79]]]
    ], [
      [[.18,.71], 2, [[.11,.68],[.25,.68],[.23,.82],[.18,.97],[.04,.96],[.07,.81]]],
      [[.52,.64], 3, [[.47,.64],[.56,.63],[.58,.80],[.54,.83],[.45,.80]]],
      [[.24,.68], 0, [[.20,.66],[.36,.66],[.32,.77],[.26,.86],[.35,1],[.19,1],[.17,.86]]],
      [[.64,.59], 1, [[.59,.58],[.72,.57],[.68,.73],[.76,.85],[.62,.87],[.59,.76]]]
    ], [
      [[.19,.62], 2, [[.16,.61],[.27,.61],[.24,.74],[.32,.89],[.24,.90],[.18,.81],[.15,.73]]],
      [[.62,.64], 3, [[.59,.63],[.68,.62],[.66,.79],[.70,.93],[.62,.94],[.59,.80]]],
      [[.12,.62], 0, [[.07,.60],[.17,.61],[.20,.66],[.16,.78],[.23,1],[.14,1],[.09,.86]]],
      [[.56,.61], 1, [[.51,.62],[.62,.59],[.61,.73],[.59,.87],[.64,1],[.55,1],[.53,.87]]]
    ], [
      [[.27,.54], 2, [[.22,.54],[.31,.54],[.32,.63],[.39,.74],[.30,.75],[.26,.65]]],
      [[.64,.60], 3, [[.60,.60],[.71,.59],[.70,.77],[.75,.93],[.63,.94],[.61,.78]]],
      [[.15,.46], 0, [[.12,.45],[.22,.46],[.19,.66],[.21,.80],[.12,.82],[.10,.70]]],
      [[.53,.60], 1, [[.47,.60],[.59,.59],[.59,.77],[.57,.89],[.61,1],[.50,1],[.47,.83]]]
    ], [
      [[.19,.66], 0, [[.11,.66],[.43,.66],[.39,.80],[.42,1],[.14,1],[.14,.80]]],
      [[.79,.66], 2, [[.57,.66],[.89,.66],[.87,.81],[.93,1],[.64,1],[.65,.82]]]
    ]
  ];
  const donkeyLayers = new Map();
  let donkeyStride = 0;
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
    const phase = Math.floor(donkeyStride / (Math.PI / 2)) % 4;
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
    if (animalCount > 6) return caravanBaseSpacing * .5;
    if (animalCount > 3) return caravanBaseSpacing * .75;
    return caravanBaseSpacing;
  }
  const caravanTrail = [];
  const donkeySprites = donkeyViews.map((view, index) => {
    const image = new Image();
    image.src = assetRoot + "hayvan/esek_" + index + ".png";
    return image;
  });
  const camelSprites = Array.from({ length: 8 }, (_, index) => {
    const image = new Image();
    image.src = assetRoot + "hayvan/deve_" + index + ".png";
    return image;
  });
  const camelViews = [
    [72, .50, .28], [70, .44, .30], [68, .43, .22], [66, .45, .22], [70, .50, .25]
  ];
  // Joint and hoof coordinates in the five base views. Left-facing
  // sprites have their own artwork and use reflected coordinates.
  const camelLegs = [
    [
      [[.30,.68],0,[[.18,.68],[.43,.68],[.35,1],[.09,1]]],
      [[.68,.68],2,[[.55,.68],[.82,.68],[.91,1],[.61,1]]]
    ],
    [
      [[.12,.69],0,[[.06,.69],[.18,.69],[.17,.96],[.02,.96]]],
      [[.24,.66],2,[[.18,.66],[.33,.66],[.37,1],[.17,1]]],
      [[.47,.58],1,[[.40,.58],[.52,.58],[.54,.81],[.42,.81]]],
      [[.61,.56],3,[[.54,.56],[.69,.56],[.69,.85],[.55,.85]]]
    ],
    [
      [[.14,.57],0,[[.085,.57],[.17,.57],[.17,.76],[.18,1],[.07,1],[.05,.78]]],
      [[.22,.57],2,[[.17,.57],[.29,.57],[.30,.89],[.19,.89]]],
      [[.55,.57],1,[[.49,.57],[.58,.57],[.60,.99],[.49,.99]]],
      [[.62,.57],3,[[.58,.57],[.68,.57],[.68,.94],[.58,.94]]]
    ],
    [
      [[.13,.59],0,[[.07,.59],[.19,.59],[.19,.81],[.05,.81]]],
      [[.25,.59],2,[[.19,.59],[.34,.59],[.38,.84],[.20,.84]]],
      [[.48,.62],1,[[.41,.62],[.55,.62],[.56,1],[.42,1]]],
      [[.63,.62],3,[[.56,.62],[.71,.62],[.72,.95],[.57,.95]]]
    ],
    [
      [[.34,.68],0,[[.22,.68],[.47,.68],[.44,1],[.18,1]]],
      [[.66,.68],2,[[.53,.68],[.78,.68],[.82,1],[.56,1]]]
    ]
  ];
  const horseSprites = Array.from({ length: 8 }, (_, index) => {
    const image = new Image();
    image.src = "horse/at_" + index + ".png";
    return image;
  });
  const horseViews = [
    [68, .50, .40], [67, .47, .39], [66, .47, .25], [65, .47, .25], [68, .50, .23]
  ];
  const horseLegs = [
    [[.27,.66,.24,.99,.13],[.66,.66,.71,.99,.13]],
    [[.18,.65,.12,.94,.08],[.30,.66,.30,.99,.08],[.52,.56,.54,.78,.07],[.65,.53,.67,.82,.07]],
    [[.13,.56,.14,.96,.06],[.21,.57,.25,.89,.07],[.58,.53,.57,.99,.065],[.63,.54,.64,.92,.06]],
    [[.16,.45,.15,.78,.065],[.27,.45,.33,.70,.06],[.52,.52,.52,.99,.07],[.66,.53,.68,.93,.07]],
    [[.31,.65,.30,.99,.12],[.69,.65,.70,.99,.12]]
  ].map(legs => legs.map(([x,y,hoofX,hoofY,radius], phase) => [
    [x,y], [0,2,1,3][phase],
    [[x-radius,y],[x+radius,y],[hoofX+radius,hoofY+.025],[hoofX-radius,hoofY+.025]]
  ]));
  function mountView(mount, index) {
    if (mountSpecies(mount) === donkey) return { image: donkeySprites[index], view: donkeyViews[index] };
    const isHorse = mountSpecies(mount) === horse;
    const image = (isHorse ? horseSprites : camelSprites)[index];
    const [height, seatX, seatY] = (isHorse ? horseViews : camelViews)[Math.min(index, 8-index)];
    return { image, view: {
      width: height * image.naturalWidth / (image.naturalHeight || 1), height,
      seat: [index > 4 ? 1-seatX : seatX, seatY], front: index < 2 || index === 7
    }};
  }
  const mountRideButton = document.getElementById("mount-ride");
  function updateRideButton() {
    mountRideButton.textContent = riding() ? "Binekten in" : "Bu bineğe bin";
  }
  function toggleRide(index) {
    if (special.active) return;
    if ((!riding() && !mounts.list[index]) || changing || drinkStartedAt !== null) return;
    if (riding()) {
      mounts.lastRidden = mounts.riding;
      mounts.riding = null;
    } else {
      mounts.riding = index;
      mounts.lastRidden = index;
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
    const remainingRealMinutes = remainingHours * secondsPerHour / 60;
    const waterState = travelledHours >= species.waterHours ? "Kritik · Su gerekli" : travelledHours >= species.waterHours * caravanWaterWarning ? "Azalan" : "Yeterli";
    const percentage = Math.max(0, Math.min(100, remainingHours / species.waterHours * 100));
    const heading = document.createElement("div");
    heading.className = "mount-water-heading";
    const waterLabel = document.createElement("span");
    waterLabel.textContent = "Su durumu · " + waterState + " · %" + Math.round(percentage);
    const speedLabel = document.createElement("strong");
    const format = value => value.toLocaleString("tr-TR", { maximumFractionDigits: 2 });
    const slowdown = Math.round((1 - mountWaterSpeedFactor(travelledHours, species)) * 100);
    speedLabel.textContent = "Binek hızı " + format(species.speed * caravanSpeedFactor) + "×";
    const water = caravanWaterTotals();
    mountCaravanSpeed.textContent = "Kervan suyu " + format(water.current) + " / " + format(water.capacity) +
      " L · Ortalama hız " + format(caravanSpeedMultiplier()) + "×";
    heading.append(waterLabel, speedLabel);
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
    mountWaterStatus.replaceChildren(heading, bar, details, waterActions);
    mountSlots.replaceChildren();
    mounts.inventory.forEach((stack, index) => {
      const slot = document.createElement("button");
      slot.type = "button";
      slot.className = "mount-item-slot";
      slot.draggable = Boolean(stack);
      if (stack) {
        const item = harvest.items[stack.kind];
        slot.dataset.toolIcon = item.tool || "";
        slot.dataset.weaponIcon = ["sword", "bow", "spear"].includes(stack.kind) ? stack.kind : "";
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
  const mountSaleList = document.getElementById("mount-sale-list");
  animalMarket.querySelectorAll("[data-mount-specs]").forEach(card => {
    const species = speciesByType[card.dataset.mountSpecs];
    card.querySelector("[data-price]").textContent = species.price + " dirhem";
    card.querySelector("[data-capacity]").textContent = species.capacityGrams / 1000 + " kg";
    card.querySelector("[data-speed]").textContent = species.speed.toLocaleString("tr-TR") + "×";
    card.querySelector("[data-water]").textContent = species.water + " · tüketim " + species.waterLiters + " litre";
    card.querySelector("[data-endurance]").textContent = species.endurance + " · " + species.waterHours + " oyun saati";
    card.querySelector("[data-resale]").textContent = resalePrice(species) + " dirhem";
  });

  function mountSaleBlock(mount, index) {
    if (mounts.riding === index) return "Satmak için önce binekten in.";
    if (mount.inventory?.some(Boolean)) return "Satmak için önce yükü boşalt.";
    return "";
  }

  function sellMount(index) {
    const mount = mounts.list[index];
    if (!mount || mountSaleBlock(mount, index)) return;
    const species = mountSpecies(mount);
    mounts.list[index] = null;
    travelWithCaravan();
    mounts.donkey = mounts.list.some(animal => animal?.type === "donkey");
    if (mounts.lastRidden === index) mounts.lastRidden = null;
    if (selectedMount === index) {
      mounts.inventory = Array(8).fill(null);
      mountPanel.hidden = true;
      bagDialog.classList.remove("with-mount");
    }
    state.dirhem += resalePrice(species);
    save();
    renderMount();
    renderAnimalMarket();
    document.getElementById("dirhem").textContent = state.dirhem + " dirhem";
    animalMarketFeedback.textContent = species.name + " satıldı. +" + resalePrice(species) + " dirhem.";
  }

  function renderAnimalMarket() {
    mountSaleList.replaceChildren();
    mounts.list.forEach((mount, index) => {
      if (!mount) return;
      const species = mountSpecies(mount);
      const row = document.createElement("li");
      const button = document.createElement("button");
      button.type = "button";
      button.textContent = "Binek " + (index + 1) + " · " + species.name + " · " + resalePrice(species) + " dirheme sat";
      const blocked = mountSaleBlock(mount, index);
      button.disabled = Boolean(blocked);
      button.addEventListener("click", () => sellMount(index));
      row.append(button);
      if (blocked) row.append(document.createTextNode(" " + blocked));
      mountSaleList.append(row);
    });
    const mountCount = mounts.list.filter(Boolean).length;
    const full = mountCount >= mounts.list.length;
    buyDonkeyButton.disabled = full || state.dirhem < donkey.price;
    buyDonkeyButton.textContent = full ? "Binek yuvaları dolu" : donkey.price + " dirhem ile eşek satın al";
    buyHorseButton.disabled = full || state.dirhem < horse.price;
    buyHorseButton.textContent = full ? "Binek yuvaları dolu" : horse.price + " dirhem ile at satın al";
    buyCamelButton.disabled = full || state.dirhem < camel.price;
    buyCamelButton.textContent = full ? "Binek yuvaları dolu" : camel.price + " dirhem ile deve satın al";
    animalMarketFeedback.textContent = mountCount
      ? mountCount + "/" + mounts.list.length + " binek kayıtlı."
      : "Henüz binek satın almadın.";
  }
  function buyMount(type) {
    const species = mountSpecies({ type });
    const slot = mounts.list.findIndex(mount => !mount);
    if (slot < 0) return;
    if (state.dirhem < species.price) {
      animalMarketFeedback.textContent = "Yeterli dirhemin yok.";
      return;
    }
    state.dirhem -= species.price;
    mounts.list[slot] = { type, inventory: Array(8).fill(null) };
    save();
    renderMount();
    renderAnimalMarket();
    document.getElementById("dirhem").textContent = state.dirhem + " dirhem";
  }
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
  // Same 45-degree sectors and horizontal mirroring as Elewar.
  const poses = [["c", false], ["b", false], ["a", false], ["b", true],
    ["c", true], ["d", true], ["e", false], ["d", false]];
  const sprites = Object.fromEntries(["a", "b", "c", "d", "e"].map(letter => {
    const image = new Image();
    image.src = "../../../assets/image/kahraman/kah01" + letter + ".png";
    return [letter, image];
  }));
  const walkFrames = 8;
  const walkFps = 12;
  const runFps = 18;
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
  // The side views use different hands from the same rig when mirrored.
  const eastWalkGrips = [[-4.1, 15.6], [-3.6, 15.2], [-2.7, 14.6], [-1.8, 14.8],
    [-1.4, 15.1], [-1.9, 14.8], [-2.7, 14.6], [-3.6, 15.2]];
  const westWalkGrips = [[-8.3, 14.9], [-7.9, 14.7], [-7.1, 14.6], [-6.2, 15.3],
    [-5.8, 15.8], [-6.2, 15.3], [-7.1, 14.6], [-7.9, 14.7]];
  // Pixel offsets used by animation-test/generate_directional_walk.py.
  const walkArmSteps = [1, 2, 1, 0, -1, -2, -1, 0];
  const walkBodyBob = [0, -1, -2, -1, 0, -1, -2, -1];
  const runArmSteps = [2, 3, 2, 0, -2, -3, -2, 0];
  const runBodyBob = [0, -1, -2, -3, 0, -1, -2, -3];
  let gaitFrame = 0;
  let walking = false;
  let running = false;
  // Right shoulder, grip and arm outline in the unmirrored sprite's pixels.
  const sideArm = [[21, 70], [33, 70], [39, 78], [37, 93], [25, 96], [20, 86]];
  const rightArms = [
    { shoulder: [29, 73], grip: [30, 85], outline: sideArm },
    { shoulder: [22, 67], grip: [21, 80], outline: [[12, 65], [26, 66], [32, 75], [29, 90], [15, 94], [10, 81]] },
    { shoulder: [21, 62], grip: [13, 73], outline: [[13, 61], [26, 63], [24, 75], [17, 86], [7, 83], [5, 71]] },
    { shoulder: [62, 58], grip: [65, 68], outline: [[59, 58], [70, 58], [73, 73], [64, 77], [59, 69]] },
    { shoulder: [55, 68], grip: [62, 72], hidden: true },
    { shoulder: [26, 67], grip: [21, 74], outline: [[15, 65], [28, 65], [29, 76], [24, 83], [14, 81]] },
    { shoulder: [55, 65], grip: [60, 75], outline: [[50, 62], [63, 62], [68, 74], [64, 84], [53, 82]] },
    { shoulder: [47, 71], grip: [47, 82], outline: [[40, 69], [53, 69], [58, 83], [53, 95], [41, 94], [36, 83]] }
  ];
  const armLayers = new Map();
  // Action timings are independent of item artwork and its grip coordinates.
  const actionClips = {
    axe: {
      duration: settings.swingMs, cooldown: settings.interval, startDelay: settings.interval,
      map: "rural", repeat: true, contactPhase: .52, windup: -.94, followThrough: .48,
      harvest: true, arc: chopArc
    },
    sword: {
      duration: 340, cooldown: 340, releasePhase: .23, contactPhase: .43, trailEnd: .72,
      arc: swordArc, release: () => playOneShot(swordWhoosh), attack: strikeEnemy
    },
    bow: { duration: 520, cooldown: 600, releasePhase: .72, release: looseArrow },
    spear: {
      duration: 390, cooldown: 500, releasePhase: .24, contactPhase: .52,
      release: () => playOneShot(spearThrust), attack: thrustEnemy
    },
    pickaxe: {
      duration: 320, cooldown: settings.interval, contactPhase: .58, windup: -1.22, followThrough: .32,
      repeat: true, harvest: true, mining: true, arc: chopArc
    }
  };
  const drinkClip = { duration: 1250, liftEnd: .36, sipEnd: .71, facing: 2 };
  let drinkSipPlayed = false;
  const swordReach = 46;
  const swordHalfArc = Math.PI / 4;
  const arrows = [];
  const arrowDrops = window.KervanciArrowDrops.create();
  const arrowSpeed = 420;
  const arrowRange = 355;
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
  const equipment = {
    axe: { height: 38, grip: [.17, .76], axis: [.38, -.67], normalized: true, mirror: -1 },
    sword: { height: 49, grip: [36, 43], axis: [48, 237], mirror: 1, mirrorWest: -1, damage: 1, specialMultiplier: 2 },
    spear: { height: 64, grip: [14, 148], axis: [0, -100], tip: [14, 2], mirror: 1, damage: 1, specialMultiplier: 2.5 },
    pickaxe: { height: 37, grip: [.20, .76], axis: [.38, -.67], normalized: true, mirror: 1 },
    bow: { draw: drawBow, damage: 1 }
  };
  for (const [kind, item] of Object.entries(harvest.items)) {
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
    const sound = def.sound ? new Audio("../../../assets/sounds/kaynak/" + def.sound) : null;
    return [kind, { image, sound }];
  }));
  const gate = maps.taif.gate;
  const gateTowers = [-gate.width / 2 - 30, gate.width / 2].map(offset => ({
    x: gate.x + offset, y: gate.y - 10, w: 30, h: 54
  }));
  const westTowers = [-89, 65].map(offset => ({ x: 164, y: maps.taif.exit.y + offset, w: 47, h: 24 }));
  const citySolids = [...maps.taif.walls, ...gateTowers, ...westTowers, ...maps.taif.places];
  const clamp = (value, max) => Math.max(0, Math.min(max, value));
  const camera = {
    x: clamp(player.x - canvas.width / 2, city.width - canvas.width),
    y: clamp(player.y - canvas.height / 2, city.height - canvas.height)
  };
  let nearby = null;
  let changing = false;
  let held = false;
  let mining = null;
  const miningRewards = [];
  const nearbyFindRewards = [];
  let nextSwing = null;
  let drinkStartedAt = null;
  let queuedKind = null;
  let swungAt = -Infinity;
  let swingKind = null;
  let swingAngle = null;
  let aimTarget = null;
  let swingFacing = 0;
  let swingEffectPending = false;
  let meleeHitPending = false;
  let pointer = null;
  let previousMapSave = 0;
  let noticeUntil = 0;
  const hitTimes = new WeakMap();
  const floors = new Map();
  const fade = document.getElementById("map-fade");
  const notice = document.getElementById("harvest-notice");
  const dirhemLabel = document.getElementById("dirhem");
  const dirhemDrops = world.dirhemDrops ||= [];
  const loot = window.KervanciLoot;
  if (loot.prune(dirhemDrops, Date.now())) save();
  const resources = () => world.map === "rural" ? world.nodes : [];
  const enemyHome = maps.rural.enemySpawn;
  const enemyStats = { hp: 3, speed: 94, sight: 156, leash: 260, reach: 37, windup: 420, recover: 1100, damage: 5, reward: 3 };
  const deathFx = { duration: 560, collapse: 240, coinRelease: 165, coinFlight: 240 };
  const sandColors = ["#885739", "#b67b51", "#d9ac72", "#e8c590"];
  const enemy = {
    ...enemyHome, hp: enemyStats.hp, radius: 15, hitAt: -Infinity, respawnAt: 0,
    alerted: false, returning: false, attackAt: 0, attackAngle: 0, readyAt: 0
  };
  let playerHitAt = -Infinity;
  const banditHome = { x: 1050, y: 783 };
  const banditStats = { ...enemyStats, hp: 4, speed: 108, sight: 190, damage: 7, windup: 520 };
  const bandit = { ...enemy, ...banditHome, hp: banditStats.hp, facing: 4, stride: 0, walking: false, contactAt: -Infinity };
  const banditSwingTail = 230;
  const banditHeight = 72;
  const travelerRoad = [...maps.rural.paths[0].points].reverse();
  travelerRoad.unshift([-250, travelerRoad[0][1]]);
  travelerRoad.splice(-1, 1, [maps.rural.exit.x, maps.rural.exit.y]);
  const traveler = window.KervanciTraveler.create(travelerRoad);
  const travelerCamel = { type: "camel" };
  const travelerMarket = window.KervanciTrade.mount({
    dialog: travelerDialog, harvest, state, save, getCargo: craftingCargo,
    onTrade() {
      dirhemLabel.textContent = state.dirhem + " dirhem";
      renderMount();
    }
  });
  const travelerNearby = () => {
    if (world.map !== "rural") return false;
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
  const enemies = [enemy, bandit];
  const enemyVisible = (target = enemy) => world.map === "rural" && target.hp > 0;
  let enemyDeath = null;
  const selectedKind = () => world.quick[world.selected]?.kind;
  const rain = window.KervanciArrowRain.create({
    world, ctx, drawArrow, arrowLength, onWave: hitRainArea,
    onFall: () => playOneShot(rainFallSound),
    onImpact: () => playOneShot(rainImpactSound)
  });
  const special = window.KervanciSpecial.create({
    world, player, enemies, visible: enemyVisible, blocked,
    hud: document.getElementById("special-action"),
    sound: kind => window.KervanciSpecialAudio.play(kind),
    hit: (kind, target, damage, now) => {
      window.KervanciSpecialAudio.play("impact");
      damageEnemy(now, null, target, damage);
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
  const active = node => node.hp !== 0;
  const radius = node => Math.min(kinds[node.kind].w, kinds[node.kind].h) * .32;
  for (const offset of [0, -45, 45, -90, 90, -135, 135]) {
    const x = 1050 + offset;
    if (world.nodes.some(node => Math.hypot(x - node.x, banditHome.y - node.y) < bandit.radius + radius(node))) continue;
    bandit.x = banditHome.x = x;
    break;
  }
  const canRefill = node => world.map !== "rural" ||
    Math.hypot(player.x - node.x, player.y - node.y) >= player.radius + radius(node);

  function storePosition() {
    const pose = special.active?.kind === "spear" && blocked(player.x, player.y) ? special.active : player;
    world.position = { x: pose.x, y: pose.y, facing: player.facing };
    save();
  }

  function updateRegion() {
    document.getElementById("region").textContent = city.name + " · Hicaz · MS 7. yüzyıl";
  }

  function changeMap(exit) {
    changing = true;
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
    arrowDrops.clear();
    rain.clear();
    special.clear();
    healing.clear();
    swungAt = -Infinity;
    enemy.attackAt = 0;
    enemy.alerted = false;
    enemy.returning = true;
    bandit.attackAt = 0;
    bandit.contactAt = -Infinity;
    bandit.walking = false;
    bandit.alerted = false;
    bandit.returning = true;
    notice.hidden = true;
    fade.classList.add("dark");
    setTimeout(() => {
      world.map = exit.to;
      city = maps[world.map];
      Object.assign(player, exit.spawn, { facing: exit.facing });
      caravanTrail.length = 0;
      pointer = null;
      camera.x = clamp(player.x - canvas.width / 2, city.width - canvas.width);
      camera.y = clamp(player.y - canvas.height / 2, city.height - canvas.height);
      storePosition();
      updateRegion();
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
    if (resourceBlocks(x, y, r)) return true;
    if (!piercing && enemies.some(target => enemyVisible(target) &&
        Math.hypot(x - target.x, y - target.y) < r + target.radius)) return true;
    const solids = world.map === "taif" ? citySolids : city.places;
    return solids.some(box => {
      const dx = x - box.x - clamp(x - box.x, box.w);
      const dy = y - box.y - clamp(y - box.y, box.h);
      return dx * dx + dy * dy < r * r;
    });
  }

  function resourceBlocks(x, y, r) {
    return resources().some(node => active(node) && Math.hypot(x - node.x, y - node.y) < r + radius(node));
  }

  const caravanWaterStatus = document.getElementById("caravan-water-status");
  const caravanWaterWarning = .8;
  const caravanMaximumSlowdown = .3;
  const caravanSlowdownHours = 2;
  let caravanSpeedFactor = 1;
  function mountWaterSpeedFactor(hours, species) {
    const overdue = Math.min(caravanSlowdownHours, Math.max(0, hours - species.waterHours));
    return 1 - caravanMaximumSlowdown * overdue / caravanSlowdownHours;
  }

  function travelWithCaravan(seconds = 0) {
    let speedFactor = 1;
    const needsWater = [];
    const thirsty = [];
    mounts.list.forEach((mount, index) => {
      if (!mount) return;
      const species = mountSpecies(mount);
      const maximumHours = species.waterHours + caravanSlowdownHours;
      let hours = Math.min(maximumHours, (mount.travelSinceWater || 0) + seconds / secondsPerHour);
      if (seconds) {
        mount.travelSinceWater = hours;
        if (hours >= species.waterHours && caravanWaterLiters() >= species.waterLiters) {
          let needed = species.waterLiters;
          for (const stack of allCaravanWaterskins()) {
            const drawn = Math.min(needed, stack.waterLiters || 0);
            stack.waterLiters -= drawn;
            needed -= drawn;
            if (needed <= 0) break;
          }
          mount.travelSinceWater = 0;
          hours = 0;
        }
      }
      const label = species.name + " " + (index + 1);
      if (hours >= species.waterHours) {
        thirsty.push(label);
        speedFactor = Math.min(speedFactor, mountWaterSpeedFactor(hours, species));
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

  function update(dt) {
    if (riding() && !caravanTrail.length) seedCaravanTrail();
    walking = false;
    running = false;
    if (playerBusy()) return;
    const axis = (a, b) => Number(keys.has(a) || keys.has(b));
    const x = axis("KeyD", "ArrowRight") - axis("KeyA", "ArrowLeft");
    const y = axis("KeyS", "ArrowDown") - axis("KeyW", "ArrowUp");
    if (!special.active && (x || y)) {
      const beforeX = player.x;
      const beforeY = player.y;
      player.facing = (Math.round(Math.atan2(y, x) / (Math.PI / 4)) + 8) % 8;
      const sprinting = sprintKeys.some(key => keys.has(key));
      const speed = player.speed * (riding() ? 1.25 * mountSpecies(mounts.list[mounts.riding]).speed * caravanSpeedFactor : 1) * (sprinting ? sprintMultiplier : 1) * harvest.movementSupplyMultiplier();
      const step = speed * dt / Math.hypot(x, y);
      if (x && !blocked(player.x + x * step, player.y)) {
        player.x += x * step;
      }
      if (!blocked(player.x, player.y + y * step)) player.y += y * step;
      walking = player.x !== beforeX || player.y !== beforeY;
      if (walking && riding()) {
        const distance = Math.hypot(player.x - beforeX, player.y - beforeY);
        donkeyStride = (donkeyStride + distance / 7) % (Math.PI * 2);
        recordCaravanStep(distance);
        if (!document.hidden) travelWithCaravan(dt);
      }
      running = walking && sprinting;
    }
    const ease = 1 - Math.exp(-8 * dt);
    camera.x += (clamp(player.x - canvas.width / 2, city.width - canvas.width) - camera.x) * ease;
    camera.y += (clamp(player.y - canvas.height / 2, city.height - canvas.height) - camera.y) * ease;
    const exit = [city.exit, city.eastExit].find(entry =>
      entry && Math.hypot(player.x - entry.x, player.y - entry.y) <= 66);
    const place = exit || city.places.find(placeIsNear);
    if (place !== nearby) {
      nearby = place;
      prompt.hidden = !place;
      prompt.textContent = place ? place.name + (place.to ? " · E - Geçiş" :
        place.id === "well" ? " · E - Su iç ve binekleri sula" : " · E - Etkileşim") : "";
    }
  }

  function placeIsNear(place) {
    if (place.id === "well") {
      const x = player.x - clamp(player.x - place.x, place.w) - place.x;
      const y = player.y - clamp(player.y - place.y, place.h) - place.y;
      return Math.hypot(x, y) <= 42;
    }
    return Math.abs(player.x - (place.x + place.w / 2)) <= 46 &&
      player.y >= place.y + place.h && player.y <= place.y + place.h + 72;
  }

  function terrain() {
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
    return layer;
  }

  function drawWall({ x, y, w, h }) {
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

  function drawPlace(place) {
    const { x, y, w, h, tint, name, id } = place;
    const label = id.startsWith("TE-") ? place.id + " · " + (homeRecord(place).owner ? "Dolu" : "Boş") : name;
    const center = x + w / 2;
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
    ctx.fillStyle = "#382719";
    ctx.font = "600 16px system-ui";
    ctx.textAlign = "center";
    ctx.fillText(label, center, y - 10);
    ctx.strokeStyle = nearby === place ? "#fff2a9" : "#7d563bb0";
    ctx.lineWidth = 2;
    ctx.strokeRect(center - 46, y + h + 4, 92, 68);
  }

  function splitDonkeyLegs(image, index) {
    if (donkeyLayers.has(image)) return donkeyLayers.get(image);
    const width = image.naturalWidth;
    const height = image.naturalHeight;
    const makeLayer = () => {
      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      return canvas;
    };
    const body = makeLayer();
    const bodyContext = body.getContext("2d");
    bodyContext.drawImage(image, 0, 0);
    bodyContext.globalCompositeOperation = "destination-out";
    const mirrored = index > 4;
    const orient = x => mirrored ? 1 - x : x;
    let legDefinitions = donkeyLegs;
    if (image === camelSprites[index]) legDefinitions = camelLegs;
    if (image === horseSprites[index]) legDefinitions = horseLegs;
    const legs = legDefinitions[mirrored ? 8 - index : index].map(([[x, y], phase, outline]) => {
      const leg = makeLayer();
      const legContext = leg.getContext("2d");
      legContext.beginPath();
      outline.forEach(([px, py], i) => {
        if (i === 0) legContext.moveTo(orient(px) * width, py * height);
        else legContext.lineTo(orient(px) * width, py * height);
      });
      legContext.closePath();
      legContext.clip();
      legContext.drawImage(image, 0, 0);
      bodyContext.drawImage(leg, 0, 0);
      return { layer: leg, x: orient(x), y, phase };
    });
    const layers = { body, legs };
    donkeyLayers.set(image, layers);
    return layers;
  }

  function seedCaravanTrail() {
    const heading = player.facing * Math.PI / 4;
    const spacing = caravanSpacing();
    for (let distance = 6; distance <= spacing * (mounts.list.length - 1); distance += 6) {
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
    for (let rank = 1; rank <= animals.length; rank++) {
      const distance = head.distance - rank * caravanSpacing();
      if (distance < caravanTrail[0].distance) break;
      while (segment > 1 && caravanTrail[segment - 1].distance > distance) segment--;
      const from = caravanTrail[segment - 1];
      const to = caravanTrail[segment];
      const fraction = (distance - from.distance) / (to.distance - from.distance);
      const heading = Math.atan2(to.y - from.y, to.x - from.x);
      followers.push({
        x: from.x + (to.x - from.x) * fraction,
        y: from.y + (to.y - from.y) * fraction,
        index: banditFacing(heading),
        mount: animals[rank - 1],
        stride: distance / 7 + rank
      });
    }
    return followers;
  }

  const mountTurnDuration = 120;
  const mountTurns = new WeakMap();

  function mountTurnPose(mount, index, now) {
    let turn = mountTurns.get(mount);
    if (!turn || now - turn.seen > mountTurnDuration) {
      turn = { from: index, to: index, started: now, seen: now };
      mountTurns.set(mount, turn);
    }
    const progress = Math.min(1, (now - turn.started) / mountTurnDuration);
    if (turn.to !== index) {
      if (turn.from === index && progress < 1) {
        turn.from = turn.to;
        turn.started = now - (1 - progress) * mountTurnDuration;
      } else {
        if (progress >= .5) turn.from = turn.to;
        turn.started = now;
      }
      turn.to = index;
    }
    turn.seen = now;
    const t = Math.min(1, (now - turn.started) / mountTurnDuration);
    const visibleIndex = t < .5 ? turn.from : turn.to;
    const direction = (turn.to - turn.from + 12) % 8 - 4;
    const tilt = t < 1 ? Math.sign(direction) * Math.sin(Math.PI * t) * .075 : 0;
    return { index: visibleIndex, tilt };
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

  function drawCaravanDonkey({ x, y, stride, mount }, index, moving = walking) {
    const { view, image } = mountView(mount, index);
    if (!image.complete || !image.naturalWidth) return;
    ctx.save();
    ctx.translate(x, y);
    ctx.beginPath();
    ctx.ellipse(0, 14, view.width * .38, 9, 0, 0, Math.PI * 2);
    ctx.fillStyle = "#37261755";
    ctx.fill();
    const left = -view.width / 2;
    const top = 14 - view.height;
    if (moving) drawWalkingDonkey(image, index, view, left, top, -.7 + Math.cos(stride * 2) * .7, stride);
    else ctx.drawImage(image, left, top, view.width, view.height);
    ctx.restore();
  }

  // Normalized rear harness and halter points, in sprite order from back to front.
  const caravanHitchPoints = {
    donkey: [
      [.50,.48,.50,.25], [.23,.49,.89,.34], [.17,.36,.90,.48],
      [.18,.23,.87,.50], [.50,.25,.50,.55]
    ],
    camel: [
      [.50,.46,.50,.10], [.24,.48,.91,.10], [.17,.31,.92,.18],
      [.19,.27,.90,.36], [.50,.27,.50,.46]
    ],
    horse: [
      [.50,.48,.50,.25], [.22,.46,.90,.31], [.17,.33,.91,.43],
      [.18,.20,.89,.50], [.50,.24,.50,.58]
    ]
  };

  function caravanHitches({ x, y, mount, stride }, index) {
    const { view, image } = mountView(mount, index);
    if (!image.complete || !image.naturalWidth) return null;
    const points = caravanHitchPoints[mount.type] ?? caravanHitchPoints.donkey;
    const [rearX, rearY, halterX, halterY] = points[Math.min(index, 8 - index)];
    const bob = walking ? -.7 + Math.cos(stride * 2) * .7 : 0;
    const anchor = (u, v) => ({
      x: x + ((index > 4 ? 1 - u : u) - .5) * view.width,
      y: y + 14 - (1 - v) * view.height + bob
    });
    return { rear: anchor(rearX, rearY), halter: anchor(halterX, halterY) };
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

  function drawWalkingDonkey(image, index, view, left, top, bob, stride) {
    const { body, legs } = splitDonkeyLegs(image, index);
    const heading = index * Math.PI / 4;
    const camel = image === camelSprites[index];
    for (const leg of legs) {
      const cycle = stride + leg.phase * Math.PI / 2;
      const swing = Math.cos(cycle);
      const lift = Math.max(0, Math.sin(cycle));
      const jointX = leg.x * view.width;
      const jointY = leg.y * view.height;
      ctx.save();
      ctx.translate(left + jointX, top + jointY + bob);
      ctx.rotate(Math.sin(heading) * swing * (camel ? .12 : .24));
      // Shorten the projected leg during its airborne phase.
      ctx.scale(1, 1 + Math.cos(heading) * swing * (camel ? .06 : .11) - lift * (camel ? .10 : .20) -
        bob / Math.max(12, view.height - jointY));
      ctx.drawImage(leg.layer, -jointX, -jointY, view.width, view.height);
      ctx.restore();
    }
    ctx.drawImage(body, left, top + bob, view.width, view.height);
  }

  function drawMountedPlayer(now, mount, index) {
    const { view, image: animal } = mountView(mount, index);
    const [letter, flip] = poses[(index + 6) % 8];
    const rider = sprites[letter];
    if (!animal.complete || !animal.naturalWidth || !rider.complete || !rider.naturalWidth) return;
    const left = -view.width / 2;
    const top = 14 - view.height;
    const bob = walking ? -.7 + Math.cos(donkeyStride * 2) * .7 : 0;
    const riderSway = walking ? Math.sin(donkeyStride) * 1.1 : 0;
    const seatX = left + view.seat[0] * view.width + riderSway;
    const seatY = top + view.seat[1] * view.height + bob;
    const width = 42 * rider.naturalWidth / rider.naturalHeight;
    ctx.save();
    ctx.translate(player.x, player.y);
    ctx.beginPath();
    ctx.ellipse(0, 14, view.width * .38, 9, 0, 0, Math.PI * 2);
    ctx.fillStyle = "#37261755";
    ctx.fill();
    if (now - playerHitAt < 210) ctx.filter = "brightness(1.4)";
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
    if (walking) drawWalkingDonkey(animal, index, view, left, top, bob, donkeyStride);
    else ctx.drawImage(animal, left, top, view.width, view.height);
    if (!view.front) drawLegs(index !== 4);
    ctx.save();
    ctx.translate(seatX, seatY);
    ctx.rotate(riderSway * .025);
    ctx.scale(flip ? -1 : 1, 1);
    const torsoHeight = Math.floor(rider.naturalHeight * .72);
    ctx.drawImage(rider, 0, 0, rider.naturalWidth, torsoHeight,
      -width / 2, -30, width, 30);
    ctx.restore();
    ctx.restore();
  }

  function drawPlayer(now, leader) {
    if (leader) {
      drawTurningMount(leader, index => drawMountedPlayer(now, leader.mount, index));
      return;
    }
    const action = special.active;
    const kind = action?.kind ?? selectedKind();
    const tool = equipment[kind];
    const clip = actionClips[kind];
    const swinging = action || isSwinging(kind, now);
    const facing = action?.facing ?? (swinging ? swingFacing : player.facing);
    const [letter, flip] = poses[facing];
    const image = sprites[letter];
    const runSheet = running ? runSheets[letter] : null;
    const sheet = runSheet?.complete && runSheet.naturalWidth ? runSheet : walkSheets[letter];
    ctx.save();
    ctx.translate(player.x, player.y);
    ctx.fillStyle = "#37261755";
    ctx.beginPath();
    ctx.ellipse(1, 15, 16, 7, 0, 0, Math.PI * 2);
    ctx.fill();
    if (now - playerHitAt < 210) {
      ctx.strokeStyle = "#c84135";
      ctx.lineWidth = 2;
      ctx.stroke();
    }
    const height = 48;
    if (action) {
      window.KervanciSpecial.drawTrail(ctx, action);
      const lean = action.kind === "spear" ? 4 * Math.sin(Math.PI * action.phase) : 0;
      ctx.translate(lean * action.dx, lean * action.dy - 2 * Math.sin(Math.PI * action.progress));
    }
    if (drinkStartedAt !== null && image.complete && image.naturalWidth) {
      drawDrinkingPlayer(image, (now - drinkStartedAt) / drinkClip.duration);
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
        drawHeldItem(tool, ...grip, facing * Math.PI / 4 + .18, facing);
      }
      ctx.scale(flip ? -1 : 1, 1);
      ctx.drawImage(sheet, index * frameWidth, 0, frameWidth, frameHeight,
        -width / 2, -height / 2, width, height);
    } else if (image.complete && image.naturalWidth) {
      if (tool) {
        drawArmedPlayer(image, facing, flip, kind, action?.phase ?? (swinging ? (now - swungAt) / clip.duration : null));
      } else {
        const width = height * image.naturalWidth / image.naturalHeight;
        ctx.scale(flip ? -1 : 1, 1);
        ctx.drawImage(image, -width / 2, -height / 2, width, height);
      }
    }
    ctx.restore();
  }

  function startDrinking(now) {
    drinkStartedAt = now;
    drinkSipPlayed = false;
    player.facing = drinkClip.facing;
    held = false;
    walking = false;
    nextSwing = null;
    swingKind = null;
    swingEffectPending = false;
    meleeHitPending = false;
    stopFootsteps();
    notice.textContent = "Su içiyorsun…";
    notice.hidden = false;
    noticeUntil = now + drinkClip.duration;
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
    state.stats.thirst.current = state.stats.thirst.max;
    const waterDrawn = waterCaravanAtWell();
    storePosition();
    window.dispatchEvent(new CustomEvent("kervanci-stat-change", { detail: "thirst" }));
    harvest.render();
    notice.textContent = waterDrawn > 0
      ? "Susuzluk göstergen doldu. Binekler kuyudan " +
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
    return kind === swingKind && now - swungAt < (actionClips[kind]?.duration ?? 0);
  }

  function canUseClip(clip) {
    if (riding() || special.active) return false;
    return clip && (!clip.map || world.map === clip.map) && !playerBusy();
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
    if (kind !== swingKind) {
      swingEffectPending = false;
      meleeHitPending = false;
    }
    const swingAge = now - swungAt;
    const effectAt = clip.duration * (clip.releasePhase ?? clip.contactPhase);
    updateMining(now, kind, clip);
    if (swingEffectPending && swingAge >= effectAt) {
      swingEffectPending = false;
      if (clip.harvest) {
        if (world.map === "rural") {
          if (clip.mining) {
            const rock = aimedResource();
            if (rock && kinds[rock.kind].tool === "pickaxe") {
              const sound = resourceArt[rock.kind].sound;
              if (sound) playOneShot(sound);
              hitTimes.set(rock, now);
            }
            startMining(now, kind);
          }
          else collectResource(resourceInReach(swingAngle), now, kind);
        }
      } else if (swingAge < clip.duration || rain.pending) {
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
    if (clip.harvest && !clip.mining && world.map === "rural") {
      const waitForContact = (world.lastHit || 0) + harvest.axeInterval() - Date.now() - Math.ceil(effectAt);
      if (waitForContact > 0) {
        nextSwing = now + waitForContact;
        return;
      }
    }
    nextSwing = clip.repeat && held && world.map === "rural" ?
      now + (clip.harvest && !clip.mining ? harvest.axeInterval() : clip.cooldown) : null;
    beginSwing(now, kind, clip, pointer && { x: pointer.x + camera.x, y: pointer.y + camera.y });
  }

  function beginSwing(now, kind, clip, point) {
    swungAt = now;
    swingKind = kind;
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

  function strikeEnemy(now) {
    for (const target of enemies) {
      if (enemyVisible(target)) strikeTarget(target, now);
    }
  }

  function strikeTarget(enemy, now) {
    const dx = enemy.x - player.x;
    const dy = enemy.y - player.y;
    const distance = Math.hypot(dx, dy);
    if (distance > swordReach + enemy.radius) return;
    const angle = Math.atan2(dy, dx) - swingAngle;
    const offset = Math.abs(Math.atan2(Math.sin(angle), Math.cos(angle)));
    const targetSpread = Math.asin(Math.min(enemy.radius / Math.max(distance, 1), 1));
    if (offset > swordHalfArc + targetSpread) return;
    damageEnemy(now, swordImpact, enemy, equipment.sword.damage);
  }

  function thrustEnemy(now) {
    const { x, y, angle } = spearPose(actionClips.spear.contactPhase);
    const ray = { x: player.x + x, y: player.y + y, dx: Math.cos(angle), dy: Math.sin(angle) };
    const spear = equipment.spear;
    const reach = Math.hypot(spear.tip[0] - spear.grip[0], spear.tip[1] - spear.grip[1]) *
      spear.height / (spear.image.naturalHeight || 160);
    const { target, distance } = firstEnemyContact(ray);
    if (target && distance <= reach && distance < firstResourceContact(ray)) damageEnemy(now, spearImpact, target, spear.damage);
  }

  function damageEnemy(now, impactSound, target, damage = 1) {
    target.hp = Math.max(0, target.hp - damage);
    target.hitAt = now;
    if (impactSound) playOneShot(impactSound);
    if (target === bandit) {
      if (!bandit.hp) {
        bandit.attackAt = 0;
        bandit.respawnAt = now + 20000;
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

  function bowAim(lift = 0) {
    const { x, y } = handAnchor(swingFacing);
    const origin = { x: x + Math.cos(swingAngle) * 16, y: y + Math.sin(swingAngle) * 16 };
    const angle = aimFromOrigin(origin);
    return { x: origin.x, y: origin.y - lift * 9, angle: angle - Math.cos(angle) * lift * .55 };
  }

  function aimFromOrigin(origin) {
    let angle = swingAngle;
    if (aimTarget) {
      const x = aimTarget.x - player.x - origin.x;
      const y = aimTarget.y - player.y - origin.y;
      if (x * Math.cos(swingAngle) + y * Math.sin(swingAngle) > 1) angle = Math.atan2(y, x);
    }
    return angle;
  }

  function specialDamage(kind) {
    const weapon = equipment[kind];
    const power = Math.max(.5, Math.min(2, state.stats.strength.current / 50));
    return weapon.damage * (weapon.specialMultiplier ?? 1) * power;
  }

  function startSpecial(now) {
    if (modalOpen() || changing || document.hidden) return;
    const kind = selectedKind();
    const ability = window.KervanciSpecial.abilities[kind];
    if (!ability) return combatNotice(now, "Kılıç, mızrak veya yay kuşan.");
    if (riding()) return combatNotice(now, "Özel saldırı için binekten in.");
    const wait = special.remaining(kind);
    if (wait) return combatNotice(now, ability.name + " için " + Math.ceil(wait / 1000) + " sn kaldı.");
    if (kind === "bow" && !harvest.count("arrow")) return showNoArrows(now);
    if (!canUseClip(actionClips[kind]) || nextSwing !== null ||
        now < swungAt + (actionClips[swingKind]?.cooldown ?? 0)) {
      return combatNotice(now, "Önce mevcut eylemi bitir.");
    }
    notice.hidden = true;
    if (kind !== "bow") {
      if (!special.start(kind, now, specialDamage(kind))) return;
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

  function hitRainArea(center, radius, damage, now) {
    for (const target of enemies) {
      if (!enemyVisible(target)) continue;
      const dx = target.x - center.x, dy = target.y - center.y;
      if (dx * dx + dy * dy <= radius * radius) damageEnemy(now, null, target, damage);
    }
  }

  function looseArrow(now) {
    if (!harvest.consume({ arrow: 1 })) {
      if (rain.pending) rain.clear();
      showNoArrows(now);
      return;
    }
    const origin = bowAim(rainShot ? 1 : 0);
    const dx = Math.cos(origin.angle);
    const dy = Math.sin(origin.angle);
    const tip = arrowLength - bowStringX(1);
    const shot = {
      x: player.x + origin.x + dx * tip, y: player.y + origin.y + dy * tip,
      angle: origin.angle
    };
    if (rain.pending) {
      special.start("bow", now);
      rain.release(now, shot, specialDamage("bow"));
    } else {
      arrows.push({ ...shot, dx, dy, remaining: arrowRange });
    }
    save();
    harvest.render();
    playOneShot(bowRelease);
  }

  function showNoArrows(now) {
    combatNotice(now, "Ok kalmadı");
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
    let contact = Infinity;
    for (const node of resources()) {
      if (active(node)) contact = Math.min(contact, rayContact(ray, node.x, node.y, radius(node)));
    }
    return contact;
  }

  function firstEnemyContact(ray) {
    let target = null;
    let distance = Infinity;
    for (const candidate of enemies) {
      if (!enemyVisible(candidate)) continue;
      const hit = rayContact(ray, candidate.x, candidate.y, candidate.radius);
      if (hit < distance) {
        target = candidate;
        distance = hit;
      }
    }
    return { target, distance };
  }

  function firstArrowEnemyContact(ray) {
    let target = null, distance = Infinity;
    for (const candidate of enemies) {
      if (!enemyVisible(candidate)) continue;
      // Sprite bodies extend above the ground anchor used for movement collisions.
      const hit = candidate === bandit
        ? window.KervanciArrowDrops.contact(ray, candidate.x, candidate.y - 30, 13, 33)
        : window.KervanciArrowDrops.contact(ray, candidate.x, candidate.y - 8, 17, 15);
      if (hit < distance) { target = candidate; distance = hit; }
    }
    return { target, distance };
  }

  function updateArrows(dt, now) {
    if (modalOpen() || changing || document.hidden) return;
    for (let i = arrows.length - 1; i >= 0; i--) {
      const arrow = arrows[i];
      const step = Math.min(arrow.remaining, arrowSpeed * dt);
      const obstacle = firstResourceContact(arrow);
      const { target, distance } = firstArrowEnemyContact(arrow);
      if (distance <= step && distance < obstacle) {
        arrowDrops.drop(arrow.x + arrow.dx * distance, arrow.y + arrow.dy * distance, arrow.angle, now);
        arrows.splice(i, 1);
        damageEnemy(now, arrowImpact, target, equipment.bow.damage);
        continue;
      }
      const travel = Math.min(step, obstacle);
      arrow.x += arrow.dx * travel;
      arrow.y += arrow.dy * travel;
      arrow.remaining -= travel;
      const outside = arrow.x < 0 || arrow.y < 0 || arrow.x > city.width || arrow.y > city.height;
      if (obstacle <= step || arrow.remaining <= 0 || outside) {
        if (!outside) arrowDrops.drop(arrow.x, arrow.y, arrow.angle, now);
        arrows.splice(i, 1);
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
    Object.assign(enemy, enemyHome, {
      hp: enemyStats.hp, hitAt: -Infinity, alerted: false, returning: false, attackAt: 0, readyAt: 0
    });
  }

  function enemyCanSeePlayer(distance, enemy, enemyStats) {
    if (distance > enemyStats.sight) return false;
    if (distance === 0) return true;
    const dx = (player.x - enemy.x) / distance;
    const dy = (player.y - enemy.y) / distance;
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
      if (resourceBlocks(x, y, enemy.radius) ||
          enemies.some(other => other !== enemy && enemyVisible(other) &&
            Math.hypot(x - other.x, y - other.y) < enemy.radius + other.radius) ||
          Math.hypot(x - player.x, y - player.y) < enemy.radius + player.radius - .001) continue;
      enemy.x = x;
      enemy.y = y;
      if (enemy === bandit) {
        bandit.facing = banditFacing(heading + turn);
        bandit.walking = true;
        bandit.stride += step * Math.PI / 13;
      }
      break;
    }
  }

  function damagePlayer(now, amount, source) {
    const health = state.stats.health;
    const damage = defense.damage(amount, source.type);
    if (!damage) return;
    health.current = Math.max(0, window.KervanciIbadet.roundStat(health.current - damage));
    playerHitAt = now;
    playOneShot(source.attacker === bandit ? banditHit : playerDamage);
    if (health.current === 0) {
      defense.clear();
      health.current = health.max;
      const name = source.attacker === bandit ? "Eşkıya" : "Kum yaratığı";
      changeMap({ to: "taif", spawn: maps.taif.spawn, facing: 6, message: name + " seni devirdi. Taif’e döndün." });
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
    if (enemy === bandit) bandit.walking = false;
    if (!enemyVisible(enemy) || changing) return;
    if (modalOpen() || document.hidden) {
      enemy.attackAt = 0;
      if (enemy === bandit) bandit.contactAt = -Infinity;
      enemy.readyAt = now + enemyStats.windup;
      return;
    }

    const distance = Math.hypot(player.x - enemy.x, player.y - enemy.y);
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
      if (enemy === bandit) {
        bandit.contactAt = now;
        playOneShot(banditWhoosh);
        const blade = banditBlade(0);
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
      enemy.attackAt = now + enemyStats.windup;
      enemy.attackAngle = heading;
      if (enemy === bandit) bandit.facing = banditFacing(heading);
      return;
    }
    if (enemy !== bandit || now - bandit.contactAt >= banditSwingTail) {
      moveEnemy(player, dt, enemy.radius + player.radius, enemy, enemyStats);
    }
  }

  // Keep closest-point blade contact limited to a single target.
  function resourceInReach(angle) {
    const dx = Math.cos(angle);
    const dy = Math.sin(angle);
    let target;
    let nearest = Infinity;
    for (const node of resources()) {
      if (!active(node)) continue;
      const x = node.x - player.x;
      const y = node.y - player.y;
      const along = clamp(x * dx + y * dy, settings.reach);
      const distance = Math.hypot(x, y);
      if (x * dx + y * dy <= 0 || distance >= nearest ||
          Math.hypot(x - dx * along, y - dy * along) > radius(node) + 5) continue;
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

  function collectResource(target, now, tool) {
    if (!target) return;
    const carriers = mounts.list.filter(Boolean).map(mount => ({
      inventory: mount.inventory, capacityGrams: mountSpecies(mount).capacityGrams
    }));
    const result = harvest.collect(target, Date.now(), tool, carriers);
    if (result === "full") {
      notice.textContent = "Taşıma kapasiten dolu";
      notice.hidden = false;
      noticeUntil = now + 1600;
    } else if (result) {
      hitTimes.set(target, now);
      if (kinds[target.kind].tool === "pickaxe") {
        miningRewards.push({ node: target, at: now, xp: harvest.miningXp[target.kind] });
        const found = harvest.tryNearbyFind(target, tool, carriers);
        if (found) nearbyFindRewards.push({ ...found, at: now, x: player.x, y: player.y });
      }
      if (kinds[target.kind].tool !== "pickaxe") {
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
    const tool = equipment[kind];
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
    const armRotation = arc * .72;
    const angle = spin?.direction ?? (phase === null ? restingAngle + .18 : swingAngle + arc);
    const drawSprite = art => {
      ctx.save();
      ctx.scale(sign * scale, scale);
      ctx.drawImage(art, -image.naturalWidth / 2, -image.naturalHeight / 2);
      ctx.restore();
    };

    if (phase === null) {
      drawHeldItem(tool, gx, gy, angle, facing);
      drawSprite(image);
      return;
    }

    const layers = hidden ? null : splitArm(image, facing);
    ctx.translate(0, 16);
    ctx.rotate(arc * .14);
    ctx.translate(0, -16);
    ctx.save();
    ctx.translate(sx, sy);
    ctx.rotate(armRotation);
    ctx.translate(-sx, -sy);
    const itemAngle = angle - armRotation - arc * .14;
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
    const { shoulder, hidden } = rightArms[facing];
    const scale = 48 / image.naturalHeight;
    const sign = flip ? -1 : 1;
    const [sx, sy] = [(shoulder[0] - image.naturalWidth / 2) * scale * sign, shoulder[1] * scale - 24];
    const { x, y, angle } = spearPose(phase);
    const layers = hidden ? null : splitArm(image, facing);
    const armBehind = facing >= 5 || hidden;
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
    if (armBehind) drawArm();
    ctx.save();
    ctx.scale(sign * scale, scale);
    ctx.drawImage(layers?.body ?? image, -image.naturalWidth / 2, -image.naturalHeight / 2);
    ctx.restore();
    if (!armBehind) drawArm();
  }

  function drawHeldItem(tool, x, y, angle, facing) {
    if (tool.draw) {
      tool.draw(x, y, angle);
      return;
    }
    const { image, grip, axis, height } = tool;
    if (!image.complete || !image.naturalWidth) return;
    const [gripX, gripY] = tool.normalized ? [grip[0] * image.naturalWidth, grip[1] * image.naturalHeight] : grip;
    const [dx, dy] = tool.normalized ? [axis[0] * image.naturalWidth, axis[1] * image.naturalHeight] : axis;
    const mirror = facing === 4 ? tool.mirrorWest ?? tool.mirror : tool.mirror;
    const scale = height / image.naturalHeight;
    const shaftAngle = Math.atan2(dy, mirror * dx);
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle - shaftAngle);
    ctx.scale(mirror * scale, scale);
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
    const lift = rainShot ? (nocked ? pull : clamp((1 - phase) / (1 - releasePhase), 1)) : 0;
    const { x, y, angle } = bowAim(lift);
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

    // The bow hand holds steady while the string hand pulls toward the body.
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
    if (rainShot && nocked) {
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
    ctx.fillStyle = "#d9d6c9";
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(-5, -2.5);
    ctx.lineTo(-5, 2.5);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function drawResource(node, now) {
    const def = kinds[node.kind];
    const age = now - (hitTimes.get(node) ?? -Infinity);
    const shake = age < settings.shakeMs ? Math.sin((settings.shakeMs - age) * .07) * 3.5 * (1 - age / settings.shakeMs) : 0;
    const x = node.x + shake;
    ctx.fillStyle = "#50362545";
    ctx.beginPath();
    ctx.ellipse(x, node.y + def.h * .34, def.w * .42, def.h * .11, 0, 0, Math.PI * 2);
    ctx.fill();
    const image = resourceArt[node.kind].image;
    if (image.complete && image.naturalWidth) {
      ctx.save();
      if (def.tool === "pickaxe" && age < 120) ctx.filter = "brightness(" + (1 + .35 * (1 - age / 120)) + ")";
      ctx.drawImage(image, x - def.w / 2, node.y - def.h / 2, def.w, def.h);
      ctx.restore();
    }
    if (def.tool === "pickaxe") return;
    if (node.hp === null || node.hp >= def.max) return;
    drawHealthBar(x, node.y - def.h / 2 - 9, node.hp / def.max);
  }

  function drawMiningFeedback(now) {
    while (miningRewards.length && now - miningRewards[0].at >= 850) miningRewards.shift();
    while (nearbyFindRewards.length && now - nearbyFindRewards[0].at >= 2200) nearbyFindRewards.shift();
    if (world.map !== "rural") return;
    ctx.save();
    ctx.font = "600 12px system-ui";
    ctx.textAlign = "center";
    ctx.lineWidth = 3;
    ctx.strokeStyle = "#302219";
    ctx.fillStyle = "#ffe0a0";
    const label = (text, x, y) => { ctx.strokeText(text, x, y); ctx.fillText(text, x, y); };
    const tool = selectedKind();
    for (const node of resources()) {
      if (!active(node) || kinds[node.kind].tool !== "pickaxe") continue;
      if (Math.hypot(node.x - player.x, node.y - player.y) > 110) continue;
      if (node.x < camera.x - 100 || node.x > camera.x + canvas.width + 100 ||
          node.y < camera.y - 50 || node.y > camera.y + canvas.height + 50) continue;
      const level = harvest.miningKinds.indexOf(node.kind) + 1;
      const unlocked = harvest.canUsePickaxe(tool);
      const duration = unlocked ? harvest.effectiveMiningDuration(node.kind, tool) : null;
      const locked = harvest.items[tool]?.tool === "pickaxe" && duration === null;
      const timeLabel = duration === null ? "" : " " + (duration / 1000).toLocaleString("tr-TR", { maximumFractionDigits: 2 }) + " sn";
      ctx.fillStyle = locked ? "#ff7770" : "#ffe0a0";
      label(level + " " + harvest.items[node.kind].name + " " + node.hp + "/" +
        kinds[node.kind].max + " (" + harvest.miningXp[node.kind] + " XP)" + timeLabel, node.x, node.y - kinds[node.kind].h / 2 - 26);
    }
    ctx.fillStyle = "#ffe0a0";
    const target = actionClips[tool]?.mining ? aimedResource() : null;
    if (target && kinds[target.kind].tool === "pickaxe") {
      const top = target.y - kinds[target.kind].h / 2 - 10;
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
      label("+1 " + harvest.items[node.kind].name, node.x, node.y - kinds[node.kind].h / 2 - 52 - 19 * progress);
      ctx.fillStyle = "#a8ddff";
      label("+" + xp + " XP", node.x, node.y - kinds[node.kind].h / 2 - 68 - 19 * progress);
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

  function drawHealthBar(x, top, ratio) {
    ctx.fillStyle = "#302219";
    ctx.fillRect(x - 18, top, 36, 5);
    ctx.fillStyle = ratio > .6 ? "#7cbb53" : ratio > .3 ? "#efcb63" : "#d95a4e";
    ctx.fillRect(x - 17, top + 1, 34 * ratio, 3);
  }

  function banditWidth(image) {
    return image.naturalHeight ? banditHeight * image.naturalWidth / image.naturalHeight : banditHeight * .4;
  }

  function banditArmPose(facing, side, rotation, bob) {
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

  function banditBlade(arc, pose = banditArmPose(bandit.facing, 0, arc * .36, 0), heading = bandit.attackAngle) {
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
      drawCaravanDonkey({ ...member, mount: travelerCamel }, index, !travelerNearby() && !travelerDialog.open);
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

  function drawBandit(now) {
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
      const right = banditArmPose(facing, 0, swinging ? arc * .36 : stride * .24, bob);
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
        if (swinging) drawBanditBlade(banditBlade(arc, right));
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
      drawArm(1, banditArmPose(facing, 1, -stride * .24, bob));
      if (!rightBehind) drawRight();
      ctx.restore();
    }
    if (bandit.hp < banditStats.hp) drawHealthBar(x, y - banditHeight - 3, bandit.hp / banditStats.hp);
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
    if (enemy.hp > 0 && enemy.hp < enemyStats.hp) drawHealthBar(enemy.x, y - 21, enemy.hp / enemyStats.hp);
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

  function draw(now) {
    if (!floors.has(world.map)) floors.set(world.map, terrain());
    ctx.save();
    ctx.translate(-camera.x, -camera.y);
    ctx.drawImage(floors.get(world.map), 0, 0);
    ctx.fillStyle = "#6c4732";
    ctx.font = "600 16px system-ui";
    ctx.textAlign = "center";
    if (world.map === "taif") {
      ctx.fillRect(gate.x - gate.width / 2, gate.y, gate.width, 8);
      ctx.fillText("Taif Kapısı", gate.x, gate.y + 56);
      gateTowers.forEach(drawWall);
      westTowers.forEach(drawWall);
      ctx.fillStyle = "#473123";
      ctx.fillText(city.eastExit.name, city.eastExit.x - 12, city.eastExit.y - 26);
    } else {
      drawWall({ x: city.exit.x - 16, y: city.exit.y - 65, w: 32, h: 28 });
      drawWall({ x: city.exit.x - 16, y: city.exit.y + 37, w: 32, h: 28 });
    }
    ctx.fillStyle = "#473123";
    ctx.fillText(city.exit.name, city.exit.x + 22, city.exit.y - 26);
    city.walls.forEach(drawWall);
    city.places.forEach(drawPlace);
    rain.drawGround();
    if (world.map === "rural") dirhemDrops.forEach(drop => drawDirhemDrop(drop, now));
    arrowDrops.entries.forEach(drop => {
      ctx.save();
      ctx.globalAlpha = Math.min(1, Math.max(0, (drop.expires - now) / 2500));
      drawArrow(drop.x, drop.y, drop.angle);
      ctx.restore();
    });
    const nodes = resources().filter(node => active(node) ||
      kinds[node.kind].tool === "pickaxe" && now - (hitTimes.get(node) ?? -Infinity) < 120).sort((a, b) => a.y - b.y);
    const showEnemy = enemyVisible() || (world.map === "rural" && enemyDeath);
    const actors = nodes.map(node => ({ y: node.y, draw: time => drawResource(node, time) }));
    const followers = caravanFollowers();
    const leader = riding() && drinkStartedAt === null ? {
      x: player.x, y: player.y, mount: mounts.list[mounts.riding], stride: donkeyStride
    } : null;
    if (leader) leader.turn = mountTurnPose(leader.mount, (player.facing + 2) % 8, now);
    for (const follower of followers) follower.turn = mountTurnPose(follower.mount, follower.index, now);
    // Mount sprites cover the rope wherever their silhouettes overlap it.
    drawCaravanRopes(leader, followers);
    for (const follower of followers) {
      actors.push({ y: follower.y, draw: () => drawTurningMount(follower, index => drawCaravanDonkey(follower, index)) });
    }
    if (showEnemy) actors.push({ y: enemy.y, draw: drawEnemy });
    if (enemyVisible(bandit)) actors.push({ y: bandit.y, draw: drawBandit });
    if (world.map === "rural") {
      for (const member of traveler.members()) actors.push({ y: member.y, draw: () => drawTraveler(member) });
    }
    actors.sort((a, b) => a.y - b.y);
    for (const actor of actors) if (actor.y <= player.y) actor.draw(now);
    drawPlayer(now, leader);
    for (const arrow of arrows) drawArrow(arrow.x, arrow.y, arrow.angle);
    for (const actor of actors) if (actor.y > player.y) actor.draw(now);
    drawMiningFeedback(now);
    healing.draw(ctx, player);
    defense.draw(ctx, player, Boolean(leader));
    rain.drawAir();
    ctx.restore();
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
    const rect = canvas.getBoundingClientRect();
    pointer = { x: (event.clientX - rect.left) * canvas.width / rect.width,
      y: (event.clientY - rect.top) * canvas.height / rect.height };
  }
  canvas.addEventListener("pointermove", event => {
    aim(event);
    if (mining && mining.node !== aimedResource()) mining = null;
  });
  canvas.addEventListener("pointerleave", () => {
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
    const now = performance.now();
    aim(event);
    if (!harvest.canUsePickaxe(kind)) {
      notice.textContent = "Bu kazma için " + harvest.items[harvest.pickaxeRequirement(kind)].name + " ustalığı 6/6 olmalı.";
      notice.hidden = false;
      noticeUntil = now + 1600;
      return;
    }
    const target = world.map === "rural" && aimedResource();
    if (target && kinds[target.kind].tool === "pickaxe" && harvest.miningDuration(target.kind, kind) === null) {
      showRequiredPickaxe(target, now);
      return;
    }
    if (!canUseClip(clip)) return;
    if (kind === "bow" && harvest.count("arrow") === 0) {
      showNoArrows(now);
      return;
    }
    held = true;
    if (nextSwing !== null && queuedKind === kind) return;
    queuedKind = kind;
    const lastClip = actionClips[swingKind];
    const readyAt = swungAt + (lastClip?.harvest && !lastClip.mining ? harvest.axeInterval() : lastClip?.cooldown ?? 0);
    const delay = clip.harvest && !clip.mining ? harvest.axeInterval() : clip.startDelay ?? 0;
    nextSwing = Math.max(now + delay, readyAt);
  });
  window.addEventListener("pointerup", event => {
    if (event.button !== 0) return;
    held = false;
    mining = null;
    if (actionClips[queuedKind]?.mining) {
      nextSwing = null;
      swingEffectPending = false;
    }
  });
  window.addEventListener("pointercancel", () => {
    held = false;
    mining = null;
    nextSwing = null;
    if (actionClips[queuedKind]?.mining) swingEffectPending = false;
  });

  const skillsUi = window.KervanciSkills.mount({ dialog: skillsDialog, harvest, state });
  const skillsButton = document.getElementById("open-skills");
  const skillReadyNotice = document.getElementById("skill-ready-notice");
  let skillNoticeTimer;
  let pendingSkillNotice;
  let displayedSkillNotice;
  function showSkillReady({ tool, level }) {
    displayedSkillNotice = { tool, level };
    skillReadyNotice.textContent = "Ustalık eşiğine ulaştın! · " + harvest.items[tool].name + " " + level + "/6";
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
    const skill = harvest.miningSkills.find(entry => entry.id === tool);
    return harvest.skillLevel(tool) < level && harvest.miningProgress.xp[tool] >= harvest.skillXpTarget(skill, level);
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
  const xpNumber = new Intl.NumberFormat("tr-TR");
  const signedXpNumber = new Intl.NumberFormat("tr-TR", { signDisplay: "exceptZero" });

  document.getElementById("command-form").addEventListener("submit", event => {
    event.preventDefault();
    const [command, amount, ...extra] = commandInput.value.trim().split(/\s+/);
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
    if (!event.ctrlKey || event.altKey || event.metaKey ||
        (!["Backquote", "IntlBackslash"].includes(event.code) && event.key?.toLowerCase() !== "é")) return false;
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
      const parent = harvest.pickaxeRequirement(kind);
      if (parent) {
        const requirement = document.createElement("p");
        requirement.className = "recipe-location";
        requirement.textContent = harvest.items[parent].name + " ustalığı 6/6 (" + harvest.skillLevel(parent) + "/6)";
        card.insertBefore(requirement, fee);
      }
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
    renderCaravanLoad();
    if (dialog.open && !workshopPanel.hidden) workshopUi.render();
  });

  function openWorkshop(place, kind) {
    document.getElementById("place-name").textContent = place.name;
    document.getElementById("place-description").textContent = place.description;
    waterskinMarket.hidden = true;
    animalMarket.hidden = true;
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

  buyDonkeyButton.addEventListener("click", () => buyMount("donkey"));
  travelWithCaravan();
  buyHorseButton.addEventListener("click", () => buyMount("horse"));
  buyCamelButton.addEventListener("click", () => buyMount("camel"));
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

  document.getElementById("open-character-editor").addEventListener("click", () => {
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
    if (handleCommandShortcut(event) || commandDialog.open || characterEditor.open) return;
    if (event.code === "KeyZ" && !event.repeat && !event.ctrlKey && !event.altKey && !event.metaKey &&
        !event.target.closest?.("input, textarea, select, [contenteditable]")) {
      if (playerBusy() || document.hidden) return;
      event.preventDefault();
      const isChili = world.zSlotKind === "chili";
      const result = harvest.useZItem();
      if (result === "ok") window.KervanciSpecialAudio.play("bite");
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
    if (/^Digit[1-8]$/.test(event.code) && !playerBusy()) harvest.select(Number(event.code.at(-1)) - 1);
    if ((movementKeys.includes(event.code) || sprintKeys.includes(event.code)) && !playerBusy()) {
      event.preventDefault();
      keys.add(event.code);
    }
    if (event.code === "KeyE" && nearby && !playerBusy() && !special.active && !event.repeat) {
      keys.clear();
      if (nearby.to) {
        changeMap(nearby);
        return;
      }
      if (nearby.id === "mosque") {
        mosque.open();
        return;
      }
      if (nearby.id === "inn") {
        inn.open();
        return;
      }
      if (nearby.id === "well") {
        startDrinking(performance.now());
        return;
      }
      if (["blacksmith", "jeweler", "carpenter"].includes(nearby.id)) {
        openWorkshop(nearby);
        return;
      }
      document.getElementById("place-name").textContent = nearby.name;
      waterskinMarket.hidden = nearby.id !== "market";
      if (!waterskinMarket.hidden) {
        waterskinFeedback.textContent = "";
        updateWaterskinBalance();
      }
      document.getElementById("place-description").textContent = nearby.description;
      workshopPanel.hidden = !["blacksmith", "jeweler", "carpenter"].includes(nearby.id);
      if (!workshopPanel.hidden) workshopUi.open(nearby.id);
      animalMarket.hidden = nearby.id !== "animals";
      if (!animalMarket.hidden) renderAnimalMarket();
      homeActions.hidden = !nearby.id.startsWith("TE-");
      if (!homeActions.hidden) renderHome(nearby);
      dialog.showModal();
    }
  });
  window.addEventListener("keyup", event => keys.delete(event.code));
  window.addEventListener("blur", () => {
    keys.clear();
    held = false;
    mining = null;
    nextSwing = null;
    stopFootsteps();
  });
  window.addEventListener("pagehide", () => {
    stopFootsteps();
    storePosition();
  });
  document.addEventListener("visibilitychange", () => {
    special.update(performance.now(), true);
    healing.update(performance.now(), true);
    defense.update(performance.now(), true);
    rain.update(performance.now(), true);
    if (document.hidden) {
      if (rain.pending) {
        rain.clear();
        swingEffectPending = false;
      }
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

  updateRegion();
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
    updateHoneyHud();
    const dt = Math.min(0.05, (now - previous) / 1000);
    if (!modalOpen() && !changing && !document.hidden && !travelerNearby()) {
      traveler.update(dt);
    }
    if (enemyDeath && now - enemyDeath.at >= deathFx.duration) enemyDeath = null;
    finishDrinking(now);
    healing.update(now, modalOpen() || changing || document.hidden);
    updateHealingHud();
    defense.update(now, modalOpen() || changing || document.hidden);
    updateDefenseHud();
    special.update(now, modalOpen() || changing || document.hidden);
    update(dt);
    collectDirhems(now);
    updateFootsteps();
    updateHooves();
    previous = now;
    refillEnemy(now, enemy, enemyHome, enemyStats);
    refillEnemy(now, bandit, banditHome, banditStats);
    attack(now);
    updateEnemy(dt, now, enemy, enemyHome, enemyStats);
    updateEnemy(dt, now, bandit, banditHome, banditStats);
    updateArrows(dt, now);
    arrowDrops.update(now, !playerBusy() && !document.hidden ? player : null, () => {
      const added = harvest.addItem("arrow");
      if (added) combatNotice(now, "+1 ok");
      return added;
    });
    rain.update(now, modalOpen() || changing || document.hidden);
    const kind = selectedKind();
    special.updateHud(kind, !riding() && (kind !== "bow" || hasArrows), rain.pending && kind === "bow");
    if (!notice.hidden && now >= noticeUntil) notice.hidden = true;
    if (!changing && now - previousMapSave >= 1000) {
      previousMapSave = now;
      if (loot.prune(dirhemDrops, Date.now())) save();
      harvest.refill(Date.now(), canRefill);
      storePosition();
    }
    draw(now);
    const swinging = isSwinging(selectedKind(), now);
    gaitFrame = walking && !swinging
      ? (gaitFrame + dt * (running ? runFps : walkFps)) % walkFrames
      : 0;
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
})();
