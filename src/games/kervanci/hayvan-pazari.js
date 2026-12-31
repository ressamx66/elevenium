"use strict";

window.KervanciAnimalMarket = (() => {
  const model = window.KervanciMounts;
  const { catalog, periods, terrains, limit } = model;
  const icons = {
    shoe: '<path d="M5 20C-1 8 5 2 12 2s13 6 7 18l-4-1c5-10 0-13-3-13s-8 3-3 13z"/><path d="M3.5 12h1m15 0h1M7 5l.5 1M17 5l-.5 1M4.5 16h1m13 0h1"/>',
    market: '<path d="M3 10 5 4h14l2 6a3 3 0 0 1-6 0 3 3 0 0 1-6 0 3 3 0 0 1-6 0ZM5 13v7h14v-7m-9 7v-5h4v5M9 10l1-6m5 6-1-6"/>',
    slots: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
    close: '<path d="m6 6 12 12M6 18 18 6"/>',
    sort: '<path d="M5 4v16l-3-3m3 3 3-3M10 5h12M10 11h9m-9 6h6"/>',
    compare: '<path d="M12 3v17m-5 1h10M3 7l9-2 9 2M5 7l-4 8a5 5 0 0 0 8 0L5 7Zm14 0-4 8a5 5 0 0 0 8 0l-4-8Z"/>',
    agility: '<path d="M3 17c7 0 8-11 16-11m-5-3 5 3-3 5M3 21c9 0 10-5 17-6"/>',
    speed: '<path d="m9 3 11 9-11 9 4-9-4-9ZM3 6l5 6-5 6"/>',
    cargo: '<path d="M3 8h18l1 12H2zM8 8V6a4 4 0 0 1 8 0v2M7 12v4m10-4v4"/>',
    water: '<path d="M12 2c-2 4-7 9-7 13a7 7 0 1 0 14 0c0-4-5-9-7-13Zm-4 13a4 4 0 0 0 3 3"/>',
    hours: '<path d="M5 3h14M5 21h14M7 3v4c0 3 5 4 5 5s-5 2-5 5v4M17 3v4c0 3-5 4-5 5s5 2 5 5v4M8 7h8M8 18h8"/>',
    day: '<circle cx="12" cy="12" r="5"/><path d="M12 1v3m0 16v3M1 12h3m16 0h3M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2"/>',
    night: '<path d="M20 16A9 9 0 0 1 8 4a9 9 0 1 0 12 12ZM17 3v6m-3-3h6"/>',
    desert: '<path d="M1 17Q8 7 15 14l8 4M1 20h22M13 13q4-4 9-1"/><circle cx="8" cy="6" r="3"/>',
    meadow: '<path d="M3 21h18M11 21Q10 10 2 7q2 5 3 10M13 21q1-10 9-13l-4 10M12 13q-2-7 3-11l1 6"/>',
    road: '<path d="m2 21 8-18h4l8 18M12 5v2m0 4v3m0 4v3"/>',
    rock: '<path d="m1 20 9-16 9 16H1Zm13-9 3-4 6 13h-4M6 12l4-2 4 2"/>',
    forest: '<path d="m12 2-6 9h3l-5 7h16l-5-7h3L12 2Zm0 16v4"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6m0-10v.5"/>',
    plus: '<path d="M12 4v16M4 12h16"/>',
    check: '<path d="m4 12 5 5L20 6"/>'
  };
  const icon = key => '<svg viewBox="0 0 24 24" aria-hidden="true">' + icons[key] + '</svg>';
  const number = new Intl.NumberFormat("tr-TR", { maximumFractionDigits: 2 });
  const speedFormat = new Intl.NumberFormat("tr-TR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const speed = value => speedFormat.format(value) + "×";
  const money = value => '<span class="stable-price"><i class="stable-coin"></i>' + number.format(value) + ' dirhem</span>';
  const percent = n => (n > 0 ? "+" : n < 0 ? "−" : "") + "%" + Math.abs(n);
  const effectClass = n => n > 0 ? "gain" : n < 0 ? "loss" : "even";
  const effect = n => '<b class="' + effectClass(n) + '">' + percent(n) + '</b>';
  const benefit = (key, value) => '<span>' + icon(key) + (periods[key] ?? terrains[key]) + ' ' + effect(value) + '</span>';
  const action = (name, label, disabled = false) =>
    '<button type="button" data-action="' + name + '"' + (disabled ? ' disabled' : '') + '>' + label + '</button>';

  function art(animal, badge = "") {
    return `<div class="stable-art">
      <img src="${animal.icon}" alt="${animal.name}" draggable="false">
      ${badge ? '<span class="stable-ribbon">' + badge + '</span>' : ""}
    </div>`;
  }

  function stat(symbol, label, value, fraction) {
    return `<div class="stable-stat stat-${symbol}">${icon(symbol)}<span>${label}</span><b>${value}</b>
      <i><i style="width:${Math.min(100, fraction * 100)}%"></i></i></div>`;
  }

  const animals = Object.values(catalog);
  const max = key => Math.max(...animals.map(a => a[key]));
  const top = { agility: max("agility"), speed: max("speed"), kg: max("capacityGrams") / 1000, water: max("waterLiters"), hours: max("waterHours") };

  function stats(animal) {
    const kg = animal.capacityGrams / 1000;
    return '<div class="stable-stats">' +
      stat("speed", "Hız", speed(animal.speed), animal.speed / top.speed) +
      stat("agility", "Çeviklik", animal.agility, animal.agility / top.agility) +
      stat("cargo", "Yük", kg + " kg", kg / top.kg) +
      stat("water", "Su", animal.waterLiters + " L", animal.waterLiters / top.water) +
      stat("hours", "Dayanım", animal.waterHours + " sa", animal.waterHours / top.hours) + '</div>';
  }

  function create({ state, stackWeight, ride, traded }) {
    const get = id => document.getElementById(id);
    const dialog = get("animal-market"), panel = get("stable-panel"), content = get("stable-content");
    const mounts = state.mounts, feedback = get("animal-market-feedback"), alert = get("stable-alert");
    const shop = get("stable-shop"), owned = get("stable-owned");
    const shopTab = get("stable-shop-tab"), ownedTab = get("stable-owned-tab");
    const grid = shop.querySelector(".market-animal-grid"), saleList = get("mount-sale-list");
    const sort = get("stable-sort"), display = get("ride-performance");
    let group = "all", feedbackTimeout, lastPurchase = {};
    let comparison = ["horse", "camel"];
    for (const node of document.querySelectorAll(".stable [data-icon]")) node.innerHTML = icon(node.dataset.icon);

    function notify(message) {
      clearTimeout(feedbackTimeout);
      feedback.textContent = message;
      feedback.hidden = false;
      feedbackTimeout = setTimeout(() => { feedback.hidden = true; }, 2600);
    }

    function refreshSummary() {
      const count = mounts.list.filter(Boolean).length + (mounts.parked?.animals.length ?? 0);
      const full = count >= limit;
      get("stable-money").textContent = number.format(state.dirhem) + " dirhem";
      get("stable-count").textContent = count + "/" + limit + " yuva";
      get("stable-badge").textContent = "(" + count + "/" + limit + ")";
      alert.hidden = !mounts.parked && (!full || shop.hidden);
      alert.querySelector("span").textContent = mounts.parked
        ? "Alışveriş için önce kervanını birleştir."
        : "Binek yuvaların dolu. Yeni bir binek almak için mevcut bineklerinden birini satabilirsin.";
      alert.querySelector("button").hidden = Boolean(mounts.parked);
    }

    function clock() {
      const period = model.periodAt(state.minute);
      const hh = String(Math.floor(state.minute / 60)).padStart(2, "0");
      const mm = String(Math.floor(state.minute % 60)).padStart(2, "0");
      get("stable-clock").innerHTML = icon(period) + hh + ":" + mm + " · " + periods[period];
    }
    let lastMinute;
    window.addEventListener("kervanci-state-saved", () => {
      if (dialog.open && lastMinute !== Math.floor(state.minute)) {
        lastMinute = Math.floor(state.minute);
        clock();
      }
    });

    function renderShop() {
      const list = Object.entries(catalog).filter(([, a]) => group === "all" || group === a.group);
      const key = sort.value;
      if (key) list.sort(([, a], [, b]) => key === "price" ? a[key] - b[key] : b[key] - a[key]);
      const unavailable = Boolean(mounts.parked) || mounts.list.filter(Boolean).length >= limit;
      grid.innerHTML = list.map(([type, a]) => {
        const disabled = unavailable || state.dirhem < a.price;
        return `<article class="stable-card market-animal" data-type="${type}">
          ${art(a, a.title)}
          <div class="stable-body">
            <h3>${a.name}</h3>
            ${stats(a)}
            <div class="stable-perks">${benefit("day", a.day)}${benefit("night", a.night)}</div>
            <div class="stable-best">${benefit(a.best, a.terrain[a.best])}${money(a.price)}</div>
            <div class="stable-actions">
              ${action("inspect", icon("info") + "Özellikler")}
              ${action("buy", "Satın Al", disabled)}
            </div>
          </div>
        </article>`;
      }).join("");
      for (const card of grid.children) {
        const a = catalog[card.dataset.type];
        card.querySelector('[data-action="inspect"]').setAttribute("aria-label", a.name + " · Özellikleri İncele");
        if (state.dirhem < a.price) card.querySelector('[data-action="buy"]').title = "Yeterli dirhemin yok.";
      }
    }

    function renderOwned() {
      const parked = new Map(mounts.parked?.animals.map(entry => [entry.slot, entry.mount]));
      saleList.replaceChildren();
      mounts.list.forEach((active, index) => {
        const mount = active ?? parked.get(index);
        const slot = "Binek " + (index + 1);
        if (!mount) {
          const empty = document.createElement("button");
          empty.className = "stable-empty";
          empty.innerHTML = icon("plus") + "<strong>Boş yuva</strong>" + slot;
          empty.addEventListener("click", () => showTab(false));
          saleList.append(empty);
          return;
        }
        const animal = model.forMount(mount);
        const occupied = mounts.riding === index;
        const status = occupied ? "Şu an biniyorsun" : active ? "Kervanda" : "Kervanda bekliyor";
        const water = model.waterPercent(mount);
        const load = stackWeight(mount.inventory);
        const weight = number.format(load / 1000) + " / " + animal.capacityGrams / 1000 + " kg";
        const blocked = model.saleBlock(mounts, index);
        const card = document.createElement("article");
        card.className = "stable-card" + (occupied ? " riding" : "");
        card.innerHTML = `${art(animal, (occupied ? icon("check") : "") + status)}
          <div class="stable-body">
            <h3>${animal.name}</h3>
            <div class="stable-identity"><span></span>${speed(animal.speed)}</div>
            <div class="stable-load">
              ${stat("water", "Su durumu", "%" + water, water / 100)}
              ${stat("cargo", "Yük", weight, load / animal.capacityGrams)}
            </div>
            <div class="stable-best"><span>Geri satış</span>${money(model.resale(animal))}</div>
            <div class="stable-actions">
              ${action("ride", occupied ? "İn" : "Bin", !active)}
              ${action("sell", "Sat", Boolean(blocked))}
            </div>
            <small>${mounts.parked ? "" : blocked}</small>
          </div>`;
        card.querySelector(".stable-identity span").textContent = mount.name || slot;
        card.querySelector('[data-action="ride"]').onclick = () => {
          if (mounts.list[index]?.id !== mount.id) return;
          ride(index);
          renderOwned();
        };
        card.querySelector('[data-action="sell"]').onclick = () => confirmSale(mount, index);
        saleList.append(card);
      });
    }

    function showTab(isOwned) {
      shop.hidden = isOwned;
      owned.hidden = !isOwned;
      for (const tab of [shopTab, ownedTab]) {
        const selected = (tab === ownedTab) === isOwned;
        tab.setAttribute("aria-selected", String(selected));
        tab.tabIndex = selected ? 0 : -1;
      }
      feedback.hidden = true;
      refreshSummary();
      if (isOwned) renderOwned();
      else renderShop();
    }

    function showPanel(title, mode, html) {
      get("stable-panel-title").textContent = title;
      panel.dataset.mode = mode;
      content.innerHTML = html;
      content.scrollTop = 0;
      if (!panel.open) panel.showModal();
    }

    function confirmSale(mount, index) {
      if (model.saleBlock(mounts, index)) return;
      const a = model.forMount(mount), price = model.resale(a);
      showPanel("Binek satışı", "sale", `
        ${art(a, "Binek " + (index + 1))}
        <p><strong>${a.name}</strong> isimli bineğini <b>${price} dirhem</b> karşılığında satmak istiyor musun?</p>
        <div class="stable-best">Satış sonrası bakiye ${money(state.dirhem + price)}</div>
        <div class="stable-actions">${action("cancel", "Vazgeç")}${action("confirm", "Satışı Onayla")}</div>`);
      content.querySelector('[data-action="cancel"]').onclick = () => panel.close();
      content.querySelector('[data-action="confirm"]').onclick = event => {
        if (!panel.open || event.currentTarget.disabled) return;
        event.currentTarget.disabled = true;
        const sold = model.sell(state, mount.id);
        panel.close();
        if (sold !== null) traded(sold);
        showTab(true);
        notify(sold === null ? "Satış gerçekleştirilemedi." : a.name + " satıldı. +" + price + " dirhem");
      };
    }

    function inspect(type) {
      const a = catalog[type];
      const choices = (labels, values, field) => Object.entries(labels).map(([key, label]) =>
        `<button data-${field}="${key}">${icon(key)}${label}${effect(values[key])}</button>`).join("");
      showPanel("Binek özellikleri", "detail", `
        <div class="stable-profile">
          ${art(a, a.title)}
          <div><h3>${a.name}</h3><p>${a.description}</p>${stats(a)}</div>
        </div>
        <div class="stable-costs">
          <span>Alış ${money(a.price)}</span><span>Geri satış ${money(model.resale(a))}</span>
        </div>
        <h3>Yolculuk simülasyonu</h3>
        <div class="stable-choice" aria-label="Zaman" role="group">${choices(periods, a, "period")}</div>
        <div class="stable-choice" aria-label="Arazi" role="group">${choices(terrains, a.terrain, "terrain")}</div>
        <div class="stable-estimate" aria-live="polite"></div>
        <button data-action="compare">${icon("compare")}Karşılaştır</button>`);
      let period = model.periodAt(state.minute), terrain = a.best;
      function simulate() {
        for (const btn of content.querySelectorAll(".stable-choice button")) {
          btn.setAttribute("aria-pressed", String(btn.dataset.period === period || btn.dataset.terrain === terrain));
        }
        content.querySelector(".stable-estimate").innerHTML =
          `<span>Temel hız <b>${speed(a.speed)}</b></span>${benefit(period, a[period])}
          ${benefit(terrain, a.terrain[terrain])}<strong>Tahmini hız ${speed(model.speed(a, period, terrain))}</strong>`;
      }
      for (const btn of content.querySelectorAll(".stable-choice button")) {
        btn.onclick = () => {
          period = btn.dataset.period ?? period;
          terrain = btn.dataset.terrain ?? terrain;
          simulate();
        };
      }
      content.querySelector('[data-action="compare"]').onclick = () => {
        comparison = [type, comparison.find(key => key !== type)];
        compare();
      };
      simulate();
    }

    function compare() {
      const pair = comparison.map(key => catalog[key]);
      const pickers = pair.map((a, index) => {
        const options = Object.entries(catalog).map(([key, animal]) =>
          `<option value="${key}" ${animal === a ? "selected" : ""} ${animal === pair[1 - index] ? "disabled" : ""}>${animal.name}</option>`);
        return `<div>${art(a)}<select aria-label="${index + 1}. binek">${options.join("")}</select></div>`;
      });
      function row(label, value, format, lowerWins = false) {
        const values = pair.map(value);
        const cells = values.map((n, i) => {
          const wins = lowerWins ? n < values[1 - i] : n > values[1 - i];
          return '<td class="' + (wins ? "gain" : "") + '">' + format(n) + '</td>';
        });
        return '<tr>' + cells[0] + '<th scope="row">' + label + '</th>' + cells[1] + '</tr>';
      }
      const rows = [
        row("Alış fiyatı", a => a.price, n => number.format(n) + " dirhem", true),
        row("Temel hız", a => a.speed, speed),
        row("Çeviklik", a => a.agility, n => String(n)),
        row("Yük", a => a.capacityGrams, n => n / 1000 + " kg"),
        row("Su tüketimi", a => a.waterLiters, n => n + " L", true),
        row("Dayanıklılık", a => a.waterHours, n => n + " saat"),
        ...Object.entries(periods).map(([key, label]) => row(label, a => a[key], percent)),
        ...Object.entries(terrains).map(([key, label]) => row(label, a => a.terrain[key], percent))
      ];
      showPanel("Binekleri karşılaştır", "comparison",
        '<div class="stable-pair">' + pickers.join("") + '</div><table><tbody>' + rows.join("") + '</tbody></table>');
      content.querySelectorAll("select").forEach((select, i) => {
        select.onchange = () => {
          comparison[i] = select.value;
          compare();
          content.querySelectorAll("select")[i].focus();
        };
      });
    }

    grid.onclick = event => {
      const card = event.target.closest("[data-type]");
      if (!card) return;
      const type = card.dataset.type;
      if (!event.target.closest('[data-action="buy"]')) return inspect(type);
      const now = performance.now();
      if (event.detail > 1 || (lastPurchase.type === type && now - lastPurchase.time < 450)) return;
      const index = model.buy(state, type);
      if (index === null) return;
      lastPurchase = { type, time: now };
      traded();
      showTab(false);
      notify(catalog[type].name + " kervanına katıldı. Binek " + (index + 1));
    };
    for (const btn of dialog.querySelectorAll("[data-group]")) {
      btn.onclick = () => {
        group = btn.dataset.group;
        for (const item of dialog.querySelectorAll("[data-group]")) item.setAttribute("aria-pressed", String(item === btn));
        renderShop();
        shop.querySelector(".stable-scroll").scrollTop = 0;
      };
    }
    sort.onchange = () => {
      renderShop();
      shop.querySelector(".stable-scroll").scrollTop = 0;
    };
    shopTab.onclick = () => showTab(false);
    ownedTab.onclick = () => showTab(true);
    alert.querySelector("button").onclick = () => { showTab(true); ownedTab.focus(); };
    dialog.querySelector('[role="tablist"]').onkeydown = event => {
      if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return;
      event.preventDefault();
      showTab(event.key === "End" || (event.key !== "Home" && owned.hidden));
      (owned.hidden ? shopTab : ownedTab).focus();
    };
    get("stable-compare").onclick = compare;
    dialog.addEventListener("close", () => {
      clearTimeout(feedbackTimeout);
      if (panel.open) panel.close();
    });

    function open() {
      showTab(false);
      clock();
      dialog.showModal();
      get("stable-title").focus();
    }

    let lastDisplay;
    function updateRide(mount, terrain, value) {
      if (!mount) {
        if (!display.hidden) display.hidden = true;
        lastDisplay = null;
        return;
      }
      const a = model.forMount(mount), period = model.periodAt(state.minute);
      const key = mount.type + period + terrain + value.toFixed(2);
      if (key === lastDisplay) return;
      lastDisplay = key;
      display.hidden = false;
      display.innerHTML = `<strong>${a.name} · ${speed(value)}</strong>
        <div>${benefit(period, a[period])}${terrain ? benefit(terrain, a.terrain[terrain]) : ""}</div>`;
    }
    return { open, updateRide };
  }

  return { create };
})();
