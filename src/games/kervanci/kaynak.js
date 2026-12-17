"use strict";

(() => {
  const { state, save } = window.KervanciSave;
  const settings = { capacityGrams: 50000, stack: 100, interval: 500, respawnMs: 60000, reach: 42, swingMs: 180, shakeMs: 220 };
  const assetRoot = "../../../assets/image/";
  const items = {
    axe: { name: "Ağaç balta", grams: 1000, icon: "alet/balta1-agac.png" },
    wood: { name: "Odun", grams: 1000, icon: "kaynak/odun.png" },
    food: { name: "Berry", grams: 100, icon: "kaynak/berry.png" }
  };
  const kinds = {
    wood: { count: 40, max: 10, image: "kaynak/k-agac.png", w: 56, h: 57, sound: "topla_agac.mp3" },
    food: { count: 12, max: 5, image: "kaynak/k-berry.png", w: 64, h: 34, sound: "topla_berry.mp3" },
    stone: { count: 8, image: "kaynak/k-stone.png", w: 62, h: 41 }
  };
  const slots = length => Array(length).fill(null);
  const world = state.world ||= { map: "taif", position: null, quick: slots(8), bag: slots(15), selected: 0 };
  if (!world.nodes) {
    world.quick[0] = { kind: "axe", count: 1 };
    world.nodes = populate(window.KervanciMaps.rural);
    save();
  }

  function populate(map) {
    let seed = 721;
    const random = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
    const nodes = [];
    for (const [kind, def] of Object.entries(kinds)) {
      for (let i = 0; i < def.count; i++) {
        let x, y;
        do {
          x = 80 + random() * (map.width - 160);
          y = 80 + random() * (map.height - 160);
        } while (nodes.some(n => Math.hypot(x - n.x, y - n.y) < 76) ||
          Math.hypot(x - (map.exit.x - 90), y - map.exit.y) < 170);
        nodes.push({ kind, x, y, hp: def.max ?? null, respawnAt: 0 });
      }
    }
    return nodes;
  }

  const allSlots = () => [...world.quick, ...world.bag];
  const weight = () => allSlots().reduce((sum, stack) => sum + (stack ? items[stack.kind].grams * stack.count : 0), 0);

  function collect(node, now) {
    const def = kinds[node.kind];
    if (!def.max || node.hp <= 0 || now - (world.lastHit || 0) < settings.interval) return false;
    world.lastHit = now;
    if (weight() + items[node.kind].grams > settings.capacityGrams) return "full";
    const groups = [world.quick, world.bag];
    for (const empty of [false, true]) {
      for (const group of groups) {
        const index = group.findIndex(stack => empty ? !stack : stack?.kind === node.kind && stack.count < settings.stack);
        if (index < 0) continue;
        if (empty) group[index] = { kind: node.kind, count: 0 };
        group[index].count++;
        if (--node.hp === 0) node.respawnAt = now + settings.respawnMs;
        save();
        render();
        return true;
      }
    }
    return "full";
  }

  function refill(now, canRefill = () => true) {
    let changed = false;
    for (const node of world.nodes) {
      if (!node.respawnAt || node.respawnAt > now || !canRefill(node)) continue;
      node.hp = kinds[node.kind].max;
      node.respawnAt = 0;
      changed = true;
    }
    if (changed) save();
  }

  // The Elewar slot rules: merge matching stacks, cap at 100, and round splits down.
  function transfer(source, target, half) {
    if (source.group === target.group && source.index === target.index) return false;
    const from = world[source.group][source.index];
    const to = world[target.group][target.index];
    if (!from) return false;
    const sourceSlots = world[source.group];
    const targetSlots = world[target.group];
    if (to && from.kind !== to.kind) {
      if (half) return false;
      sourceSlots[source.index] = to;
      targetSlots[target.index] = from;
    } else {
      const moved = Math.min(half ? Math.floor(from.count / 2) : from.count, settings.stack - (to?.count || 0));
      if (!moved) return false;
      targetSlots[target.index] = { kind: from.kind, count: (to?.count || 0) + moved };
      from.count -= moved;
      if (!from.count) sourceSlots[source.index] = null;
    }
    save();
    render();
    return true;
  }

  const bag = document.getElementById("bag-dialog");
  const bagSlots = document.getElementById("bag-slots");
  const modalQuick = document.createElement("div");
  modalQuick.className = "slots";
  modalQuick.setAttribute("aria-label", "Alt yuvalar");
  bagSlots.before(modalQuick);
  let drag = null;

  function select(index) {
    world.selected = index;
    save();
    render();
  }

  function createSlots(parent, group) {
    return world[group].map((_, index) => {
      const entry = { group, index };
      const slot = document.createElement("button");
      const image = document.createElement("img");
      const count = document.createElement("span");
      slot.type = "button";
      slot.className = "item-slot";
      image.alt = "";
      slot.append(image, count);
      parent.append(slot);
      slot.addEventListener("click", event => {
        if (event.shiftKey && bag.open) {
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
        if (!bag.open || !world[group][index]) return event.preventDefault();
        drag = { ...entry, half: event.shiftKey };
        event.dataTransfer.setData("text/plain", "Kervancı");
        event.dataTransfer.effectAllowed = "move";
      });
      slot.addEventListener("dragend", () => { drag = null; });
      slot.addEventListener("dragover", event => { if (drag) event.preventDefault(); });
      slot.addEventListener("drop", event => {
        if (!drag) return;
        event.preventDefault();
        transfer(drag, entry, drag.half || event.shiftKey);
        drag = null;
      });
      return { slot, image, count, entry };
    });
  }
  const controls = [
    ...createSlots(document.getElementById("quick-slots"), "quick"),
    ...createSlots(modalQuick, "quick"),
    ...createSlots(bagSlots, "bag")
  ];
  function render() {
    for (const { slot, image, count, entry } of controls) {
      const stack = world[entry.group][entry.index];
      slot.draggable = Boolean(stack);
      image.hidden = !stack;
      if (stack) image.src = assetRoot + items[stack.kind].icon;
      slot.title = stack ? items[stack.kind].name + " · " + stack.count : "Boş yuva";
      slot.setAttribute("aria-label", (entry.index + 1) + ". yuva · " + slot.title);
      count.textContent = stack?.count || "";
      if (entry.group === "quick") slot.setAttribute("aria-pressed", String(world.selected === entry.index));
    }
    const grams = weight();
    const format = value => (value / 1000).toLocaleString("tr-TR");
    document.getElementById("bag-weight").textContent = format(grams) + " / " + format(settings.capacityGrams) + " kg";
    const meter = document.getElementById("bag-capacity");
    meter.max = settings.capacityGrams;
    meter.value = grams;
  }
  bag.addEventListener("close", () => { drag = null; });
  render();
  window.KervanciKaynak = { settings, items, kinds, world, assetRoot, collect, refill, weight, transfer, bag, select };
})();
