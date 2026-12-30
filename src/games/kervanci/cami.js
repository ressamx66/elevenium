"use strict";

(() => {
  const { settings, attributes, prayers, create, formatStat } = window.KervanciIbadet;
  // Only the journey writes to its own slot.
  const book = create(window.KervanciTaifWorld ? window.KervanciTaifWorld.storage : window.KervanciKirsal?.active ? window.KervanciKirsal.storage : window.KervanciMapTest ? {
    getItem: window.KervanciMapTest.readHero, setItem() {}
  } : {
    getItem: key => localStorage.getItem(key),
    setItem: (key, value) => localStorage.setItem(key, value)
  });
  const { state } = book;
  window.KervanciSave = { state, save: book.save, heal: book.heal };
  const dialog = document.getElementById("mosque-dialog");
  const content = document.getElementById("mosque-content");
  const stats = document.getElementById("stats");
  const statRows = {};
  let selected = 0;
  let started = false;
  let timer = null;
  let rewardTimer = null;

  function element(tag, label, parent, className) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (label) node.textContent = label;
    parent.append(node);
    return node;
  }

  function button(label, parent, action) {
    const node = element("button", label, parent);
    node.type = "button";
    node.addEventListener("click", action);
    return node;
  }

  for (const [key, [name, icon, color]] of Object.entries(attributes)) {
    const row = element("div", "", stats, "stat");
    row.style.setProperty("--stat-color", color);
    element("span", icon + " " + name, row);
    const value = element("strong", "", row);
    const meter = element("progress", "", row);
    statRows[key] = { row, value, meter };
  }
  document.getElementById("dirhem").textContent = state.dirhem + " dirhem";

  function renderStats(increased) {
    for (const [key, stat] of Object.entries(state.stats)) {
      const { row, value, meter } = statRows[key];
      const label = attributes[key][0] + " · Üst sınır " + window.KervanciIbadet.statLimit(state, key);
      if (row.title !== label) {
        row.title = label;
        meter.setAttribute("aria-label", label);
      }
      const text = formatStat(stat.current) + "/" + formatStat(stat.max);
      if (value.textContent !== text) value.textContent = text;
      if (meter.max !== stat.max) meter.max = stat.max;
      if (meter.value !== stat.current) meter.value = stat.current;
      if (key === increased) row.animate(
        [{ transform: "translateY(-4px)", filter: "brightness(1.65)" }, { transform: "none" }],
        { duration: 650 }
      );
    }
  }
  window.addEventListener("kervanci-stat-change", event => renderStats(event.detail));

  const warnings = {
    sunrise: "Kerahat vaktinde namaz kılınmaz, 07.45’ten itibaren sabah namazının kazasını kılabilirsiniz.",
    noon: "Kerahat vaktindesiniz. 12.00’den itibaren öğle namazını kılabilirsiniz.",
    afternoon: "Sadece ikindinin farzını kılabilirsiniz, lütfen geciktirmeyiniz."
  };

  function renderClock() {
    const hh = String(Math.floor(state.minute / 60)).padStart(2, "0");
    const mm = String(Math.floor(state.minute % 60)).padStart(2, "0");
    document.getElementById("game-clock").textContent = "Gün " + state.day + " · " + hh + ":" + mm;
    const current = book.current();
    const notice = document.getElementById("prayer-notice");

    const message = warnings[book.prayerMode()] || (current < 0 ? "Namaz vakti bekleniyor" : prayers[current].name + " vakti girdi");
    if (notice.textContent !== message) notice.textContent = message;
    window.dispatchEvent(new Event("kervanci-clock"));
  }

  function cancelRun() {
    clearTimeout(timer);
    clearTimeout(rewardTimer);
    timer = rewardTimer = null;
    started = false;
  }

  const clock = document.getElementById("mosque-clock");
  const timetable = document.getElementById("mosque-times");
  const historyPanel = document.getElementById("mosque-history");
  const previous = document.getElementById("mosque-prev");
  const next = document.getElementById("mosque-next");
  const logRows = document.getElementById("mosque-log-rows");
  let logDay;
  function renderHistory(day) {
    logDay = day;
    document.getElementById("mosque-day").textContent = "Gün " + day;
    previous.disabled = day <= state.prayerHistory.first;
    next.disabled = day >= state.daily.day;
    logRows.replaceChildren();
    const labels = { done: "Kılındı", late: "Kerahat vaktinde farz · Seri korundu",
      makeup: "Sabah kazası · Seri korundu", pending: day === state.daily.day ?
        "Kaza kılındı · Dua bekleniyor" : "Kaza kılındı · Dua edilmedi", missed: "Kaçırıldı" };
    for (const { name, kind, time } of book.historyRows(day).filter(Boolean)) {
      const row = element("div", "", logRows, kind);
      element("strong", name, row);
      element("span", labels[kind], row);
      if (Number.isFinite(time)) element("time", String(Math.floor(time / 60)).padStart(2, "0") +
        ":" + String(time % 60).padStart(2, "0"), row);
    }
    if (!logRows.childElementCount) element("p", "Bugün henüz sonuçlanan vakit yok.", logRows);
  }
  historyPanel.addEventListener("beforetoggle", event => {
    if (event.newState === "open") renderHistory(state.daily.day);
  });
  previous.onclick = () => renderHistory(logDay - 1);
  next.onclick = () => renderHistory(logDay + 1);
  const hourLabel = hour => String(hour).padStart(2, "0") + ":00";
  const hours = prayers.map(({ name, hour }, i) => {
    const row = element("div", name, document.getElementById("mosque-hours"));
    const end = i === 0 ? 7 : prayers[(i + 1) % prayers.length].hour;
    element("span", hourLabel(hour) + " – " + hourLabel(end), row);
    return row;
  });
  const bonusTip = "Beş vakit namazını kaçırmadan tamamla ve fazladan bir dua hakkı kazan.";
  let screen = "prayers";

  function updateLight() {
    const time = document.getElementById("game-clock").textContent;
    if (clock.textContent !== time) clock.textContent = time;
    const current = book.current();
    hours.forEach((row, i) => row.classList.toggle("current", current === i && book.prayerMode() !== "makeup"));
    const light = String(Math.max(0, current));
    if (dialog.dataset.light !== light) dialog.dataset.light = light;
  }

  function mark(parent, kind) {
    const icon = element("i", "", parent, "mosque-mark " + kind);
    icon.setAttribute("aria-hidden", "true");
  }

  function action(label, parent, fn, className = "mosque-gold") {
    const node = button(label, parent, () => {
      if (dialog.open && node.isConnected && !node.disabled) fn();
    });
    node.className = className;
    return node;
  }

  function status(index) {
    if (book.complete(index)) return "done";
    if (index === book.current()) return "active";
    // Yatsı continues until imsak. Keep the morning makeup window available.
    if (index === 0 && book.prayerMode() === "sunrise") return "waiting";
    return state.minute < 300 || state.minute >= prayers[index].hour * 60 ? "missed" : "future";
  }

  function cards() {
    const row = element("div", "", content, "mosque-cards");
    const labels = { future: "Vakti gelmedi", active: "Vakti girdi", done: "Kılındı",
      missed: "Vakti geçti", waiting: "Kaza bekleniyor" };
    prayers.forEach(({ name }, i) => {
      const kind = status(i);
      const pending = book.pending(i);
      const card = action("", row, () => {
        cancelRun();
        if (pending) return showReward(i);
        selected = i;
        renderMosque();
      }, "mosque-card " + kind);
      card.disabled = timer !== null || rewardTimer !== null || (!pending && kind !== "active");
      card.setAttribute("aria-pressed", String(selected === i));
      const art = element("span", "", card, "mosque-landscape");
      // Each panorama spans one fifth of the sheet. Keep the sun and moon in the crop.
      art.style.backgroundPosition = [50, 50, 97, 27, 85][i] + "% " + i * 25 + "%";
      element("strong", name, card);
      const makeup = i === 0 && book.prayerMode() === "makeup" && kind === "active";
      element("span", pending ? "Kılındı · Duayı aç" : makeup ? "Kaza vakti" : labels[kind], card);
      if (kind === "future" || kind === "done") mark(card, kind === "done" ? "check" : "lock");
    });
  }

  function tracker() {
    const daily = element("section", "", content, "mosque-daily");
    const count = prayers.filter((_, i) => book.complete(i)).length;
    const heading = element("h3", "Günlük İbadet", daily);
    element("span", count + " / " + prayers.length, heading);
    const ready = book.bonusReady();
    const missed = prayers.some((_, i) => status(i) === "missed");
    const lamps = element("div", "", daily, "mosque-lamps" + (ready ? " blessed" : ""));
    function lamp(label, kind, extra) {
      const item = element("div", "", lamps, "mosque-lamp " + kind + (extra ? " extra" : ""));
      const vessel = element("span", "", item, "mosque-vessel");
      if (kind === "done") element("i", "", vessel, "mosque-flame");
      else if (extra || kind === "missed") mark(vessel, extra ? "lock" : "cross");
      element("span", label, item);
      item.setAttribute("role", "img");
      item.setAttribute("aria-label", label + (kind === "done" ? " · Yandı" : kind === "missed" ? " · Kaçırıldı" : " · Sönük"));
      if (extra) {
        item.tabIndex = 0;
        item.setAttribute("aria-description", bonusTip);
        element("span", bonusTip, item, "mosque-tooltip");
      }
    }
    prayers.forEach(({ name }, i) => lamp(name, status(i), false));
    lamp("Ekstra dua", ready || state.daily.bonus ? "done" : "locked", true);
    if (ready) {
      const blessing = element("div", "", daily, "mosque-blessing");
      element("strong", "Beş Vakit Bereketi", blessing);
      element("p", "Bugün beş vakit namazını tamamladın. Dilediğin bir duayı daha edebilirsin.", blessing);
      action("DUA SEÇ", blessing, () => showReward("bonus"));
    } else if (state.daily.bonus || missed || count === prayers.length) {
      element("p", state.daily.bonus ? "Bugünkü ekstra duanı ettin." : missed ?
        "Bugünkü beş vakit serisi tamamlanamadı." : "Ekstra dua için bekleyen dualarını tamamla.", daily);
    }
  }

  function runPart(part, node) {
    if (timer !== null || !started || book.current() !== selected) return;
    const daily = state.daily, index = selected, mode = book.prayerMode();
    node.disabled = true;
    node.classList.add("filling");
    node.style.setProperty("--fill-duration", settings.sectionMs + "ms");
    content.querySelectorAll(".mosque-card").forEach(card => card.disabled = true);
    timer = setTimeout(() => {
      timer = null;
      if (!dialog.open || state.daily !== daily || mode !== book.prayerMode() ||
          !book.finishPart(state.day, index, part)) {
        cancelRun();
        if (dialog.open) renderMosque();
        return;
      }
      if (!book.complete(index)) return renderMosque();
      started = false;
      if (book.pending(index)) {
        rewardTimer = setTimeout(() => {
          rewardTimer = null;
          if (dialog.open && state.daily === daily) showReward(index);
        }, 2000);
      }
      renderMosque();
    }, settings.sectionMs);
  }

  function stages(panel) {
    const prayer = prayers[selected];
    const mode = book.prayerMode();
    const progress = state.daily.progress[selected];
    const complete = book.complete(selected);
    const makeup = selected === 0 && (state.daily.morningMakeup || !complete && mode === "makeup");
    const late = selected === 2 && mode === "afternoon" && (!complete || state.daily.afternoonFarzOnly);
    const parts = makeup ? ["Sabah namazının kazası"] : late ? ["4 rekât ikindi farzı"] : prayer.parts;
    const total = parts.reduce((sum, label) => sum + (parseInt(label, 10) || 0), 0);
    element("h3", prayer.name + (makeup ? " Namazı Kazası" : " Namazı"), panel, "mosque-flourish");
    element("p", makeup ? "Kaza duası özellik artışı sağlamaz." : "Toplam " + total + " rekât", panel);
    const list = element("div", "", panel, "mosque-steps");
    parts.forEach((label, n) => {
      const part = late || makeup ? progress : n;
      const done = complete || part < progress;
      const active = !done && part === progress && selected === book.current();
      const node = action("", list, () => runPart(part, node), "mosque-step" +
        (done ? " done" : active && started ? " active" : ""));
      node.disabled = !active || !started || timer !== null;
      node.setAttribute("aria-label", label + (done ? " · Tamamlandı" : ""));
      element("i", String(n + 1), node, "mosque-number");
      const [amount, type] = label.split(" rekât ");
      element("strong", makeup ? "Sabah" : amount + " rekât", node);
      element("span", makeup ? "Kaza" : type, node);
      if (done || !active) mark(node, done ? "check" : "lock");
      else mark(node, "step-star");
    });
    const controls = element("div", "", panel, "mosque-controls");
    if (rewardTimer !== null) {
      element("p", "Namazını tamamladın. Allah kabul etsin.", controls).setAttribute("role", "status");
    } else if (book.pending(selected)) {
      action("Duayı Aç", controls, () => showReward(selected));
    } else if (complete) {
      element("p", "Namaz kılındı. Allah kabul etsin.", controls);
    } else if (!started) {
      action(progress ? "Namaza Devam Et" : "Namazı Başlat", controls, () => {
        started = true;
        renderMosque();
      });
    } else {
      element("p", "Devam etmek için işaretli aşamayı seç.", controls);
      list.querySelector(".active")?.focus({ preventScroll: true });
    }
  }

  function renderMosque() {
    screen = "prayers";
    content.replaceChildren();
    updateLight();
    cards();
    const panel = element("section", "", content, "mosque-panel");
    const mode = book.prayerMode();
    if (warnings[mode] && !(mode === "afternoon" && book.complete(2))) {
      element("p", warnings[mode], panel, "mosque-warning");
    }
    if (selected >= 0) stages(panel);
    else if (!warnings[mode]) element("p", "Öğle vakti bekleniyor.", panel);
    tracker();
  }

  function statPreview(parent, stat, choice) {
    const [name, icon, color, dua] = attributes[stat];
    const before = state.stats[stat], after = book.preview(stat);
    parent.style.setProperty("--stat", color);
    element("span", icon, parent, "mosque-stat-icon").setAttribute("aria-hidden", "true");
    element("strong", name, parent);
    if (choice) element("span", dua, parent, "mosque-quote");
    const numbers = element("span", "", parent, "mosque-values");
    const format = v => formatStat(v.current) + " / " + formatStat(v.max);
    element("span", format(before), numbers, "mosque-old");
    element("span", format(after), numbers, "mosque-next");
    const gain = after.max - before.max;
    const restored = after.current - before.current;
    const gains = [];
    if (restored > 0) gains.push("Mevcut +" + formatStat(restored));
    if (gain > 0) gains.push("Kapasite +" + formatStat(gain));
    element("span", gains.join(" · ") || "Üst sınırda", parent, "mosque-gain");
  }

  function showReward(index) {
    const bonus = index === "bonus";
    if (!dialog.open || (bonus ? !book.bonusReady() : !book.pending(index))) return;
    cancelRun();
    screen = "reward";
    const daily = state.daily;
    const makeup = index === 0 && daily.morningMakeup;
    let stat = bonus ? null : prayers[index].stat;
    content.replaceChildren();
    content.scrollTop = 0;
    const panel = element("section", "", content, "mosque-reward" + (bonus ? " bonus" : ""));
    element("h3", bonus ? "Beş Vakit Bereketi" : prayers[index].name + " Duası", panel, "mosque-flourish");
    if (bonus) {
      element("p", "Dilediğin bir duayı seç.", panel);
      const choices = element("div", "", panel, "mosque-choices");
      for (const key of Object.keys(attributes)) {
        const card = action("", choices, () => {
          stat = key;
          card.focus({ preventScroll: true });
          for (const option of choices.children) option.setAttribute("aria-pressed", String(option === card));
          confirm.disabled = false;
        }, "mosque-choice");
        card.setAttribute("aria-pressed", "false");
        statPreview(card, key, true);
      }
    } else {
      const hands = element("div", "", panel, "mosque-hands");
      for (let i = 0; i < 5; i++) element("i", "", hands);
      element("p", "“" + (makeup ? "Ya Rabbi, vaktinde kılamadığım sabah namazım için beni bağışla." :
        prayers[index].dua) + "”", panel, "mosque-quote");
      if (!makeup) statPreview(element("div", "", panel, "mosque-preview"), stat, false);
    }
    const confirm = action("DUA ET", panel, () => {
      if (!stat || state.daily !== daily) return;
      confirm.disabled = true;
      const before = { ...state.stats[stat] };
      if (!book.claim(index, stat)) return renderMosque();
      const after = state.stats[stat];
      const amount = Math.max(after.max - before.max, after.current - before.current);
      renderStats(amount > 0 ? stat : undefined);
      panel.querySelectorAll(".mosque-choice").forEach(option => option.disabled = true);
      panel.classList.add("claimed");
      const chosen = panel.querySelector(".mosque-preview, [aria-pressed=true]");
      if (chosen) {
        const numbers = chosen.querySelector(".mosque-values");
        numbers.classList.add("awarded");
        numbers.querySelector(".mosque-next").textContent = formatStat(after.current) + " / " + formatStat(after.max);
      }
      if (amount > 0) element("span", "+" + formatStat(amount), chosen, "mosque-rise");
      confirm.remove();
      const message = element("p", makeup ? "Dua edildi. Günlük seri bozulmadı." : "Dua edildi", panel, "mosque-receipt");
      message.setAttribute("role", "status");
      panel.insertBefore(message, back);
      if (book.bonusReady()) {
        rewardTimer = setTimeout(() => {
          rewardTimer = null;
          if (dialog.open && state.daily === daily) returnToPrayers();
        }, 1500);
      }
    });
    confirm.disabled = bonus;
    const back = action("Namazlara Dön", panel, returnToPrayers, "mosque-back");
    panel.querySelector("button:enabled")?.focus({ preventScroll: true });
  }

  function returnToPrayers() {
    cancelRun();
    selected = book.current();
    renderMosque();
    content.scrollTop = 0;
  }

  window.KervanciCami = {
    isOpen: () => dialog.open,
    open() {
      if (dialog.open) return;
      returnToPrayers();
      dialog.showModal();
    }
  };
  dialog.addEventListener("close", () => {
    if (dialog.open) return;
    if (timetable.matches(":popover-open")) timetable.hidePopover();
    if (historyPanel.matches(":popover-open")) historyPanel.hidePopover();
    cancelRun();
    content.replaceChildren();
  });

  function advance(minutes) {
    const daily = state.daily;
    const oldPrayer = book.current();
    const oldMode = book.prayerMode();
    book.advance(minutes);
    if (historyPanel.matches(":popover-open") && (daily !== state.daily || oldMode !== book.prayerMode() || oldPrayer !== book.current())) {
      renderHistory(logDay === daily.day ? state.daily.day : logDay);
    }
    renderClock();
    if (dialog.open) {
      updateLight();
      if (daily !== state.daily || (screen === "prayers" && rewardTimer === null &&
          (oldPrayer !== book.current() || oldMode !== book.prayerMode()))) returnToPrayers();
    }
    book.save();
  }

  let lastTick = performance.now();
  const mapTest = window.KervanciMapTest;
  if (mapTest) mapTest.advanceClock = minutes => {
    if (!Number.isFinite(minutes) || minutes < 0 || minutes > 1440) return;
    advance(minutes);
    lastTick = performance.now();
  };
  setInterval(() => {
    const now = performance.now();
    if (!mapTest || !(document.hidden || mapTest.panel?.open || mapTest.atlas?.open || mapTest.weatherPanel?.open)) {
      advance((now - lastTick) * 60 * (mapTest?.climate.clockRate ?? 1) / (settings.secondsPerHour * 1000));
    }
    lastTick = now;
  }, 1000);
  window.addEventListener("pagehide", book.save);
  if (new URLSearchParams(location.search).get("dev") === "1") {
    window.kervanciDev = { advanceMinutes(minutes) {
      if (!Number.isFinite(minutes) || minutes < 0) throw new RangeError("Pozitif dakika girin.");
      advance(minutes);
    } };
  }
  renderClock();
  renderStats();
})();
