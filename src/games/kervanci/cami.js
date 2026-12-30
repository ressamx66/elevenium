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
  const title = document.getElementById("mosque-title");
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
    const label = key === "strength" ? name + " · Üst sınır " + settings.strengthLimit : name;
    meter.setAttribute("aria-label", label);
    if (key === "strength") row.title = label;
    statRows[key] = { row, value, meter };
  }
  document.getElementById("dirhem").textContent = state.dirhem + " dirhem";

  function renderStats(increased) {
    for (const [key, stat] of Object.entries(state.stats)) {
      const { row, value, meter } = statRows[key];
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

  function renderClock() {
    const hh = String(Math.floor(state.minute / 60)).padStart(2, "0");
    const mm = String(Math.floor(state.minute % 60)).padStart(2, "0");
    document.getElementById("game-clock").textContent = "Gün " + state.day + " · " + hh + ":" + mm;
    const current = book.current();
    const notice = document.getElementById("prayer-notice");
    const warnings = {
      sunrise: "Kerahat vaktinde namaz kılınmaz, 07.45’ten itibaren sabah namazının kazasını kılabilirsiniz.",
      noon: "Kerahat vaktindesiniz. 12.00’den itibaren öğle namazını kılabilirsiniz.",
      afternoon: "Sadece ikindinin farzını kılabilirsiniz, lütfen geciktirmeyiniz."
    };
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

  function showReward(index) {
    if (!dialog.open) return;
    const bonus = index === "bonus";
    const morningMakeup = index === 0 && state.daily.morningMakeup;
    if (bonus ? !book.bonusReady() : !book.pending(index)) return;
    title.textContent = bonus ? "Günün beş vaktini tamamladın." : prayers[index].name + " duası";
    content.replaceChildren();
    const instructions = bonus
      ? "Ödülünü almak için bir dua seç. Seçtiğin özelliğin maksimum kapasitesi 1 artar."
      : morningMakeup ? "Sabah kazası duanı tamamlamak için dua düğmesine bas."
      : prayers[index].stat === "strength"
      ? "Ödül olarak gücün ve güç kapasiten " + settings.strengthDailyGain + " puan artar. Üst sınır " + settings.strengthLimit + "."
        : "Ödülünü almak için aşağıdaki dua düğmesine bas. " + attributes[prayers[index].stat][0] +
          " değerin ve kapasiten 1 artar.";
    element("p", instructions, content, "prayer-instructions");
    const choices = element("div", "", content, "prayer-list");
    const day = state.day;
    const options = bonus ? ["energy", "thirst", "health", "strength", "hunger"] : [prayers[index].stat];
    for (const stat of options) {
      button(bonus ? attributes[stat][3] : morningMakeup ?
        "Ya Rabbi, vaktinde kılamadığım sabah namazım için beni bağışla." : prayers[index].dua, choices, () => {
        if (state.day !== day) return;
        const before = state.stats[stat].max;
        const currentBefore = state.stats[stat].current;
        if (!book.claim(index, stat)) return;
        const capacityGain = state.stats[stat].max - before;
        const currentGain = state.stats[stat].current - currentBefore;
        renderStats(capacityGain || currentGain ? stat : undefined);
        const announcement = morningMakeup ? "Günlük seri bozulmadı." : currentGain > 0
          ? attributes[stat][0] + " +" + formatStat(currentGain)
          : capacityGain > 0 ? attributes[stat][0] + " kapasitesi +" + formatStat(capacityGain)
          : attributes[stat][0] + " kapasitesi üst sınırda.";
        if (!bonus && book.bonusReady()) {
          showReward("bonus");
        } else {
          renderMosque();
        }
        element("p", announcement, content, "reward-message").setAttribute("role", "status");
      });
    }
    button("Namazlara dön", content, renderMosque);
  }

  function runPart(part, node) {
    if (timer !== null || !started || book.current() !== selected) return;
    const day = state.day;
    const index = selected;
    node.disabled = true;
    node.classList.add("filling");
    node.style.setProperty("--fill-duration", settings.sectionMs + "ms");
    timer = setTimeout(() => {
      timer = null;
      if (!dialog.open || !book.finishPart(day, index, part)) {
        cancelRun();
        if (dialog.open) renderMosque();
        return;
      }
      if (!book.complete(index)) {
        renderMosque();
        return;
      }
      started = false;
      if (state.daily.rewards[index]) {
        renderMosque();
        element("p", "Günlük seri bozulmadı.", content, "reward-message");
        return;
      }
      rewardTimer = setTimeout(() => {
        rewardTimer = null;
        if (dialog.open && state.day === day && selected === index) showReward(index);
      }, 2000);
      renderMosque();
      const message = element("p", "Namazını tamamladın. Allah kabul etsin. Ödülünü almak için açılacak pencerede dua düğmesine bas.", content, "reward-message");
      message.setAttribute("role", "status");
    }, settings.sectionMs);
  }

  function renderMosque() {
    title.textContent = "Cami";
    content.replaceChildren();
    const tabs = element("div", "", content, "prayer-tabs");
    const current = book.current();
    const mode = book.prayerMode();
    const warnings = {
      sunrise: "Kerahat vaktinde namaz kılınmaz, 07.45’ten itibaren sabah namazının kazasını kılabilirsiniz.",
      noon: "Kerahat vaktindesiniz. 12.00’den itibaren öğle namazını kılabilirsiniz.",
      afternoon: "Sadece ikindinin farzını kılabilirsiniz, lütfen geciktirmeyiniz.",
    };
    if (warnings[mode]) element("p", warnings[mode], content, "prayer-instructions");
    prayers.forEach((prayer, index) => {
      let status = "Vakti gelmedi";
      if (book.complete(index)) status = "Tamamlandı";
      else if (index === current) status = "Vakti girdi";
      else if (index < current) status = "Vakti geçti";
      const tab = button(prayer.name + " · " + status, tabs, () => {
        cancelRun();
        selected = index;
        renderMosque();
      });
      tab.style.setProperty("--prayer-color", prayer.color);
      tab.setAttribute("aria-pressed", String(index === selected));
      tab.disabled = timer !== null || rewardTimer !== null;
    });

    const prayer = prayers[selected];
    element("h3", prayer.name, content);
    const list = element("div", "", content, "prayer-list");
    const special = selected === current && (mode === "makeup" || mode === "afternoon");
    const parts = special ? [mode === "makeup" ? "Sabah namazının kazası" : "4 rekât ikindi farzı"] : prayer.parts;
    parts.forEach((label, index) => {
      if (special) index = state.daily.progress[selected];
      const done = index < state.daily.progress[selected];
      const part = button((done ? "✓ " : "") + label, list, () => runPart(index, part));
      part.disabled = done || !started || selected !== current || index !== state.daily.progress[selected] || timer !== null;
      part.classList.toggle("done", done);
    });
    if (!started && current === selected && !book.complete(selected)) {
      button(state.daily.progress[selected] ? "Namaza devam et" : "Namazı başlat", content, () => {
        started = true;
        renderMosque();
      });
    }
    if (book.pending(selected) && rewardTimer === null) {
      element("p", "Dua ödülün hazır. Ödülü almak için duayı açıp dua düğmesine bas.", content, "prayer-instructions");
      button("Duayı aç", content, () => showReward(selected));
    }
    const completed = prayers.filter((_, index) => book.complete(index)).length;
    element("h3", "Günlük ibadet · " + completed + "/5", content);
    const tracker = element("ul", "", content, "prayer-tracker");
    prayers.forEach(({ name }, i) => element("li", (book.complete(i) ? "✓ " : "○ ") + name, tracker, book.complete(i) ? "done" : ""));
    if (book.bonusReady()) button("Beş vakit bonusu kullanılabilir", content, () => showReward("bonus"));
    else element("p", state.daily.bonus ? "Beş vakit bonusu alındı." : "Beş vakit bonusu kilitli.", content);
  }

  window.KervanciCami = {
    isOpen: () => dialog.open,
    open() {
      selected = Math.max(0, book.current());
      renderMosque();
      dialog.showModal();
    }
  };
  dialog.addEventListener("close", cancelRun);

  function advance(minutes) {
    const oldDay = state.day;
    const oldPrayer = book.current();
    const oldMode = book.prayerMode();
    book.advance(minutes);
    renderClock();
    if (dialog.open && (oldDay !== state.day || (started && oldPrayer !== book.current()))) {
      cancelRun();
      renderMosque();
    } else if (dialog.open && title.textContent === "Cami" &&
        (oldPrayer !== book.current() || oldMode !== book.prayerMode()) && rewardTimer === null) {
      if (oldMode !== book.prayerMode()) cancelRun();
      renderMosque();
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
