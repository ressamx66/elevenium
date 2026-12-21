"use strict";

(() => {
  const inn = window.KervanciHan;
  const inventory = window.KervanciKaynak;
  const get = id => document.getElementById(id);
  const dialog = get("inn-dialog");
  const panel = get("inn-panel");
  const depot = get("depot-panel");
  const confirm = get("rental-confirm");
  const quantityBox = get("depot-transfer");
  const chooseAmount = get("depot-choose-amount");
  const transferError = "Aktarım yapılamadı. Miktarı, hedef yuvayı, ağırlığı ve kira süresini kontrol et.";
  let tab = "jobs";
  let lastJobView = "";
  let lastTrackerView = "";
  const visible = () => dialog.open && tab === "depot";
  const statuses = { available: "Kabul edilebilir", active: "Devam ediyor", ready: "Teslime hazır",
    completed: "Tamamlandı", cooldown: "Yenileniyor" };

  function add(parent, tag, label, action) {
    const node = document.createElement(tag);
    if (label) node.textContent = label;
    if (action) {
      node.type = "button";
      node.addEventListener("click", action);
    }
    parent.append(node);
    return node;
  }

  const feedback = text => { get("inn-feedback").textContent = text; };
  const kg = grams => (grams / 1000).toLocaleString("tr-TR");
  function funds() {
    get("dirhem").textContent = inn.state.dirhem + " dirhem";
    get("inn-balance").textContent = inn.state.dirhem.toLocaleString("tr-TR") + " dirhem";
  }
  function duration(value) {
    const minutes = Math.max(0, Math.ceil(value));
    return [Math.floor(minutes / 1440) + " gün", Math.floor(minutes % 1440 / 60) + " sa",
      minutes % 60 + " dk"].join(" ");
  }
  function stamp(value) {
    const h = String(Math.floor(value % 1440 / 60)).padStart(2, "0");
    const m = String(Math.floor(value % 60)).padStart(2, "0");
    return "Gün " + (Math.floor(value / 1440) + 1) + " · " + h + ":" + m;
  }

  function requirements(job, progress) {
    return Object.entries(job.needs).map(([kind, need]) => {
      const amount = progress ? Math.min(need, inn.deliveryCount(kind)) + "/" + need : need;
      return amount + " " + inventory.items[kind].name;
    }).join(" · ");
  }

  function renderJobs() {
    const entries = inn.jobs.map(job => ({ job, status: inn.status(job), progress: requirements(job, true) }));
    const active = entries.filter(entry => entry.status === "active" || entry.status === "ready");
    const tracker = get("job-tracker");
    tracker.hidden = !active.length;
    const trackerView = active.map(({ job, progress }) => job.name + " · " + progress);
    const trackerSignature = trackerView.join("\n");
    if (trackerSignature !== lastTrackerView) {
      lastTrackerView = trackerSignature;
      const tracked = get("tracked-jobs");
      tracked.replaceChildren();
      for (const label of trackerView) add(tracked, "li", label);
    }
    if (!dialog.open || tab !== "jobs") return;
    const signature = JSON.stringify(entries);
    if (signature === lastJobView) return;
    lastJobView = signature;
    panel.replaceChildren();
    for (const { job, status } of entries) {
      const card = add(panel, "article", "", null);
      card.className = "inn-job";
      card.dataset.status = status;
      const heading = add(card, "header");
      add(heading, "h3", job.name);
      add(heading, "span", statuses[status]).className = "inn-job-status";
      const materials = add(card, "ul");
      materials.className = "inn-materials";
      for (const [kind, need] of Object.entries(job.needs)) {
        const item = inventory.items[kind];
        const row = add(materials, "li");
        const icon = add(row, "img");
        icon.src = inventory.assetRoot + item.icon;
        icon.alt = "";
        add(row, "span", item.name);
        const tracking = status === "active" || status === "ready";
        add(row, "strong", tracking ? Math.min(need, inn.deliveryCount(kind)) + "/" + need : need + " adet");
      }
      const actions = add(card, "footer");
      add(actions, "span", "Ödül · " + job.reward + " dirhem").className = "inn-reward";
      if (status === "available") add(actions, "button", "Kabul et", () => {
        if (inn.accept(job.id)) feedback(job.name + " kabul edildi.");
        renderJobs();
      });
      if (status === "active" || status === "ready") {
        const deliver = add(actions, "button", "Teslim et", () => {
          feedback(inn.deliver(job.id) ? job.reward + " dirhem kazandın." : "Teslimat için çanta ve kervandaki toplam kaynak yetersiz.");
          funds();
          renderJobs();
        });
        deliver.disabled = status !== "ready";
      }
    }
  }

  function renderDepot() {
    const { storage } = inn;
    const plan = inn.plans.find(option => option.id === storage.plan);
    const summary = get("rental-summary");
    summary.textContent = plan
      ? plan.name + " · Kira " + plan.price + " dirhem · Başlangıç " + stamp(storage.startsAt) + " · " +
        (inn.rented() ? "Kalan " + duration(storage.endsAt - inn.time()) : "Kira bitti. Depodan eşya alabilirsin.")
      : "Depoya eşya koymak için bir sandık veya oda kirala.";
    get("depot-weight").textContent = kg(inn.storedWeight()) + " / " + kg(storage.capacityGrams) + " kg";
    const meter = get("depot-capacity");
    meter.max = storage.capacityGrams || 1;
    meter.value = inn.storedWeight();
    meter.dataset.load = meter.value >= meter.max * .9 ? "high" : meter.value >= meter.max * .7 ? "medium" : "low";
    get("depot-slots").hidden = !plan;
  }

  function chooseRental(plan) {
    if (!visible()) return;
    confirm.hidden = false;
    confirm.replaceChildren();
    const current = inn.storage.plan;
    const renewal = current === plan.id && inn.rented();
    const message = plan.name + " · " + plan.price + " dirhem çekilecek. " +
      (renewal ? "Kira süresine " + plan.days + " oyun günü eklenir." : "Yeni kira " + plan.days + " oyun günü sürer.");
    add(confirm, "p", message);
    const accept = add(confirm, "button", "Kirayı onayla", () => {
      if (!visible()) return;
      if (!inn.rent(plan.id)) {
        feedback("Dirhem yetersiz veya depodaki yük seçilen kapasiteyi aşıyor.");
        return;
      }
      confirm.hidden = true;
      funds();
      renderDepot();
      feedback(plan.name + " kiralandı.");
    });
    accept.disabled = inn.state.dirhem < plan.price || inn.storedWeight() > plan.grams;
    if (accept.disabled) add(confirm, "p", "Dirhem yetersiz veya depodaki yük seçilen kapasiteyi aşıyor.");
    add(confirm, "button", "Vazgeç", () => { confirm.hidden = true; });
  }

  function moveStack(source, target, amount, kind) {
    const moved = inventory.transferDepot(source, target, amount, kind);
    if (moved) {
      quantityBox.hidden = true;
      feedback(moved + " " + inventory.items[kind].name + " aktarıldı.");
    } else {
      feedback(transferError);
    }
  }

  function dropStack(source, target, half) {
    if (!visible()) return;
    const stack = inventory.getStack(source);
    if (!stack) return;
    if (chooseAmount.checked && !half) {
      chooseQuantity(source, target);
      return;
    }
    quantityBox.hidden = true;
    const destination = inventory.getStack(target);
    const room = inventory.settings.stack - (destination?.count || 0);
    const amount = half ? Math.floor(stack.count / 2) : Math.min(stack.count, room);
    moveStack(source, target, amount, stack.kind);
  }

  function splitStack(source) {
    const stack = inventory.getStack(source);
    if (!stack) return;
    quantityBox.hidden = true;
    const amount = Math.floor(stack.count / 2);
    if (!amount) {
      feedback("Yığını bölmek için en az 2 adet gerekli.");
      return;
    }
    const group = source.group === "depot" ? "bag" : "depot";
    const slots = group === "depot" ? inn.storage.items : inventory.world.bag;
    const matching = slots.findIndex(slot => slot?.kind === stack.kind && slot.count + amount <= inventory.settings.stack);
    const index = matching >= 0 ? matching : slots.indexOf(null);
    if (index < 0) {
      feedback("Hedefte yığının yarısı için yeterli alan yok.");
      return;
    }
    moveStack(source, { group, index }, amount, stack.kind);
  }

  function chooseQuantity(source, target) {
    if (!visible()) return;
    const stack = inventory.getStack(source);
    if (!stack) return;
    const { kind, count } = stack;
    const move = amount => moveStack(source, target, amount, kind);
    quantityBox.replaceChildren();
    quantityBox.hidden = false;
    add(quantityBox, "p", inventory.items[kind].name + " · Aktarılacak miktarı seç");
    for (const amount of [1, 5, 20]) {
      add(quantityBox, "button", amount + " adet", () => move(amount)).disabled = amount > count;
    }
    add(quantityBox, "button", "Tümü", () => move(count));
    const input = add(quantityBox, "input");
    input.type = "number";
    input.min = "1";
    input.max = String(count);
    input.step = "1";
    input.placeholder = "Özel miktar";
    input.setAttribute("aria-label", "Özel miktar");
    add(quantityBox, "button", "Özel miktarı aktar", () => move(input.valueAsNumber));
    add(quantityBox, "button", "Vazgeç", () => { quantityBox.hidden = true; });
    quantityBox.scrollIntoView({ block: "nearest" });
    quantityBox.querySelector("button").focus({ preventScroll: true });
  }

  const tabs = [
    ["jobs", "İş İlanları"], ["depot", "Kiralık Depo"],
    ["room", "Kiralık Oda"], ["meals", "Yemek ve İçecek"]
  ];
  const nav = get("inn-nav");
  const tabButtons = new Map();
  function setTab(next) {
    tab = next;
    dialog.querySelector(".inn-content").scrollTop = 0;
    for (const [id, button] of tabButtons) button.setAttribute("aria-pressed", String(id === tab));
    confirm.hidden = quantityBox.hidden = true;
    depot.hidden = next !== "depot";
    panel.hidden = next === "depot";
    inventory.moveBagView(next === "depot" ? get("inn-bag-view") : null);
    feedback("");
    lastJobView = "";
    if (next === "jobs") renderJobs();
    else if (next === "depot") renderDepot();
    else {
      panel.replaceChildren();
      add(panel, "p", "Yakında");
    }
  }
  for (const [id, name] of tabs) tabButtons.set(id, add(nav, "button", name, () => setTab(id)));
  for (const plan of inn.plans) {
    const button = add(get("rental-plans"), "button", "", () => chooseRental(plan));
    add(button, "strong", plan.name);
    add(button, "span", kg(plan.grams) + " kg · " + plan.price + " dirhem");
  }
  inventory.connectDepot({
    items: inn.storage.items, visible, capacity: () => inn.storage.capacityGrams,
    rented: inn.rented, drop: dropStack, split: splitStack, changed: renderDepot
  }, get("depot-slots"));
  chooseAmount.addEventListener("change", () => { quantityBox.hidden = true; });
  dialog.addEventListener("close", () => {
    confirm.hidden = quantityBox.hidden = true;
    inventory.moveBagView(null);
  });
  window.addEventListener("kervanci-clock", () => {
    renderJobs();
    if (visible()) renderDepot();
  });
  window.addEventListener("kervanci-inventory", renderJobs);
  window.KervanciHanci = { isOpen: () => dialog.open, open() { funds(); dialog.showModal(); setTab("jobs"); } };
  funds();
  renderJobs();
})();
