"use strict";

window.KervanciShieldWorkshop = (() => {
  const greetings = [
    "İyi bir kalkan, sahibine ikinci bir ömür verir.",
    "Malzemeni getir evlat, gerisini bana bırak.",
    "Kılıç zafer kazandırır, kalkan eve döndürür.",
    "Sağlam bir kalkanın sırrı, doğru malzemedir.",
    "Nice savaşçıyı kurtaran, ustasının emeğidir."
  ];
  const paths = {
    search: "M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0ZM15 15l6 6",
    close: "M5 5l14 14M5 19 19 5",
    mark: "M6 3h12v18l-6-4-6 4Z",
    hammer: "m3 19 11-11 3 3L6 22ZM7 6l4-4 9 9-4 4Z M18 12l3-3",
    slash: "m4 20 5-5M5 12l7 7M8 14 17 4l4-1-1 5-10 8",
    pierce: "M3 21 16 8m-3 3 2-6 7-3-3 7-6 2ZM5 16l3 3m-5-1 3 3",
    life: "M12 2 3 5v5q0 7 9 12 9-5 9-12V5ZM8 11l3 3 5-6",
    weight: "M5 8h14l3 13H2ZM15 5a3 3 0 1 1-6 0 3 3 0 1 1 6 0Z",
    check: "M3 12l6 6L21 5", back: "M8 4 2 10l6 6M3 10h11a6 6 0 0 1 0 12",
    box: "M2 8h20v12H2Zm0 0 4-5h12l4 5M9 8v5h6V8"
  };
  const icon = name => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${paths[name]}"/></svg>`;
  const coin = '<i class="stable-coin" aria-hidden="true"></i>';
  const stats = [
    ["slashArmor", "Kesici zırh", "slash"], ["pierceArmor", "Delici zırh", "pierce"],
    ["maxDurability", "Dayanıklılık", "life"], ["grams", "Ağırlık", "weight"]
  ];
  const fmt = n => n.toLocaleString("tr-TR");
  const title = item => item.name.replace(/^T\d+\s+/, "").replace(/ kalkan$/, " Kalkan");

  function mount({ panel, harvest, state, getCargo, onChange, tracker, normalize }) {
    const dialog = panel.closest("dialog");
    const root = document.createElement("div");
    root.id = "shield-shop";
    const ids = Object.keys(harvest.toolRecipes)
      .filter(id => harvest.toolRecipes[id].shop === "shieldmaster")
      .sort((a,b) => harvest.items[a].shieldTier - harvest.items[b].shieldTier);
    const image = id => `<img alt="" draggable="false" src="${harvest.assetRoot + harvest.items[id].icon}">`;
    root.innerHTML = `
      <div class="ks-banner">
        <div class="ks-titles">
          <span>TAİF · ZANAATKÂRLAR</span><h2>Kalkan Ustası</h2>
          <p class="ks-quote"></p>
        </div>
        <div class="ks-wallet">
          <button type="button" class="ks-book" aria-label="Tarif takibi" aria-expanded="false" aria-controls="recipe-tracker">${icon("mark")}<span></span></button>
          <strong>${coin}<span></span></strong>
          <button type="button" class="ks-exit" title="Kapat (Esc)" aria-label="Kapat">${icon("close")}</button>
        </div>
      </div>
      <div class="ks-body">
        <section class="ks-gallery" aria-label="Kalkanlar">
          <div class="ks-tools">
            <label>${icon("search")}<input type="search" placeholder="Ürün veya malzeme ara..." aria-label="Ürün veya malzeme ara"></label>
            <div class="ks-filters" role="group" aria-label="Kalkan filtreleri">
              <button type="button" data-filter="all">Tümü</button>
              <button type="button" data-filter="ready">Üretilebilir</button>
              <button type="button" data-filter="tracked">${icon("mark")}Takip edilenler</button>
            </div>
          </div>
          <div class="ks-cards"></div>
          <p class="ks-empty" hidden>Bu ölçütlere uygun kalkan yok.</p>
        </section>
        <section class="ks-detail" aria-label="Seçilen kalkan">
          <div class="ks-hero">
            <div class="ks-stage">
              <img class="ks-large" alt="">
              <img class="ks-mallet" alt="" src="../../../assets/image/kalkan-ustasi/cekic.svg">
              <div class="ks-sparks" aria-hidden="true"></div>
            </div>
            <div class="ks-info"><h3><span></span><b></b></h3><dl></dl><small></small></div>
          </div>
          <div class="ks-subhead"><h4>Gerekli Malzemeler</h4>
            <button type="button" data-do="refund" title="Teslim edilen malzemeleri geri al">${icon("back")}Geri al</button>
          </div>
          <div class="ks-delivery">
            <div class="ks-lines"></div>
            <p class="ks-tip">Malzemeleri parça parça teslim edebilirsin. Ücret yalnızca kalkan üretildiğinde alınır.</p>
          </div>
          <button type="button" data-do="all">${icon("box")}Mevcut Malzemeleri Teslim Et</button>
          <div class="ks-cost">Üretim Bedeli <strong>${coin}<span></span></strong></div>
          <div class="ks-actions">
            <button type="button" data-do="track">${icon("mark")}<span></span></button>
            <button type="button" data-do="craft">${icon("hammer")}Kalkanı Üret</button>
          </div>
          <p class="ks-message" role="status"></p>
        </section>
      </div>`;
    panel.append(root);
    const find = selector => root.querySelector(selector);
    const search = find("input");
    const detail = find(".ks-detail");
    const lines = find(".ks-lines");
    const book = find(".ks-book");
    const message = find(".ks-message");
    const craft = find('[data-do="craft"]');
    const track = find('[data-do="track"]');
    const say = words => { find(".ks-quote").textContent = "“" + words + "”"; };
    let selected, displayed, compared, filter, forging = false, processing = false, timer;
    const cards = new Map();
    for (const id of ids) {
      const { needs, price } = harvest.toolRecipes[id];
      const item = harvest.items[id];
      const card = document.createElement("button");
      card.type = "button";
      card.className = "ks-card";
      card.dataset.recipeId = id;
      card.dataset.tier = item.shieldTier;
      card.innerHTML = `
        <span class="ks-tier">T${item.shieldTier}</span>
        <span class="ks-pin" title="Takip ediliyor">${icon("mark")}</span>
        ${item.shieldTier >= 7 ? '<i class="ks-jewel" aria-hidden="true"></i>' : ""}
        <span class="ks-art">${image(id)}</span>
        <strong>${title(item)}</strong>
        <span class="ks-price">${coin}${fmt(price)}</span>
        <span class="ks-progress"><i></i></span>`;
      const keywords = normalize([item.name, ...Object.keys(needs).map(key => harvest.items[key].name)].join(" "));
      cards.set(id, { card, keywords });
      card.addEventListener("click", () => {
        if (selected !== id) stopEffect();
        selected = id;
        render();
        if (!forging) react();
        if (window.matchMedia("(max-width: 850px)").matches) detail.scrollIntoView({ block: "nearest" });
      });
      find(".ks-cards").append(card);
    }
    // All spark trajectories originate at the striking face of the hammer.
    for (let i = 0; i < 16; i++) {
      const spark = document.createElement("i");
      const angle = Math.PI * (i + .5) / 16;
      const reach = 34 + (i * 31) % 55;
      spark.style.setProperty("--dx", Math.cos(angle) * reach + "px");
      spark.style.setProperty("--dy", -Math.sin(angle) * reach + "px");
      spark.style.setProperty("--angle", -angle + "rad");
      find(".ks-sparks").append(spark);
    }
    function describe(id) {
      const equipped = harvest.items[harvest.equippedShield()?.kind];
      if (displayed === id && compared === equipped) return;
      compared = equipped;
      displayed = id;
      const item = harvest.items[id];
      detail.dataset.tier = item.shieldTier;
      find(".ks-large").src = harvest.assetRoot + item.icon;
      find(".ks-info h3 span").textContent = "T" + item.shieldTier;
      find(".ks-info b").textContent = title(item);
      find(".ks-cost span").textContent = fmt(harvest.toolRecipes[id].price) + " dirhem";
      const compare = equipped && equipped !== item;
      find(".ks-info > small").textContent = compare ? "Kuşanılan · " + equipped.name : equipped ? "Kuşanılmış" : "";
      find("dl").innerHTML = stats.map(([field, label, symbol]) => {
        const value = item[field], diff = compare ? value - equipped[field] : 0;
        const better = field === "grams" ? diff < 0 : diff > 0;
        const format = field === "grams" ? harvest.formatWeight : fmt;
        const change = diff ? `<small class="${better ? "ks-good" : "ks-bad"}">${diff > 0 ? "+" : "−"}${format(Math.abs(diff))}</small>` : "";
        return `<div><dt>${icon(symbol)}${label}</dt><dd>${format(value)}${change}</dd></div>`;
      }).join("");
      const inputs = Object.keys(harvest.toolRecipes[id].needs);
      find(".ks-tip").hidden = inputs.length !== 1;
      lines.innerHTML = inputs.map(input => `
        <div class="ks-line" data-input="${input}">
          ${image(input)}
          <div class="ks-material">
            <div><strong>${harvest.items[input].name}</strong><b title="Teslim edilen / gerekli"></b></div>
            <span class="ks-progress"><i></i></span><small></small>
          </div>
          <button type="button" data-do="deliver" aria-label="${harvest.items[input].name} teslim et">Teslim et</button>
          <span class="ks-seal" aria-label="Tamamlandı">${icon("check")}</span>
        </div>`).join("");
    }

    function render() {
      if (processing) return;
      const cargo = getCargo();
      const words = normalize(search.value.trim()).split(/\s+/);
      const visible = [];
      find(".ks-wallet strong span").textContent = fmt(state.dirhem) + " dirhem";
      book.hidden = !state.trackedRecipeIds.length;
      book.querySelector("span").textContent = state.trackedRecipeIds.length;
      if (book.hidden) showTracker(false);
      for (const btn of root.querySelectorAll("[data-filter]")) {
        btn.setAttribute("aria-pressed", String(btn.dataset.filter === filter));
      }
      for (const [id, { card, keywords }] of cards) {
        const tracked = tracker.isTracked(id);
        card.hidden = !words.every(w => keywords.includes(w)) || (filter === "tracked" && !tracked)
          || (filter === "ready" && harvest.previewTool(id, cargo) !== "ok");
        if (card.hidden) continue;
        visible.push(id);
        card.querySelector(".ks-pin").hidden = !tracked;
        const delivered = harvest.toolOrders[id] || {};
        let total = 0, done = 0;
        for (const [input, required] of Object.entries(harvest.toolRecipes[id].needs)) {
          total += required;
          done += Math.min(delivered[input] || 0, required);
        }
        const bar = card.querySelector(".ks-progress");
        bar.title = "Teslim edilen " + done + " / " + total;
        bar.firstElementChild.style.transform = "scaleX(" + done/total + ")";
        card.classList.toggle("ks-done", done === total);
      }
      find(".ks-empty").hidden = !!visible.length;
      if (!forging && !visible.includes(selected)) selected = visible[0];
      for (const [id, { card }] of cards) card.setAttribute("aria-pressed", String(id === selected));
      detail.hidden = !selected;
      if (!selected) return;
      describe(selected);
      const recipe = harvest.toolRecipes[selected];
      const stored = harvest.toolOrders[selected] || {};
      let canDeliver = false;
      for (const line of lines.children) {
        const input = line.dataset.input;
        const required = recipe.needs[input], done = stored[input] || 0;
        const left = Math.max(0, required - done);
        const bag = harvest.count(input), total = harvest.count(input, cargo);
        line.dataset.status = !left ? "done" : total ? "available" : "missing";
        line.querySelector("b").textContent = fmt(done) + " / " + fmt(required);
        line.querySelector("b").setAttribute("aria-label", fmt(required) + " adet gerekli, " + fmt(done) + " teslim edildi");
        line.querySelector("i").style.transform = "scaleX(" + Math.min(1, done / required) + ")";
        line.querySelector("small").textContent = "Çantada " + fmt(bag)
          + (total > bag ? " · Binekte " + fmt(total - bag) : "") + " · Eksik " + fmt(left);
        line.querySelector("button").disabled = forging || !left || !total;
        canDeliver ||= left > 0 && total > 0;
      }
      find('[data-do="all"]').disabled = forging || !canDeliver;
      find('[data-do="refund"]').hidden = !Object.values(stored).some(Boolean) || forging;
      const tracked = tracker.isTracked(selected);
      track.setAttribute("aria-pressed", String(tracked));
      track.querySelector("span").textContent = tracked ? "Takibi Bırak" : "Takip Et";
      const result = harvest.previewTool(selected, cargo);
      const reasons = [];
      if (result === "missing") reasons.push("Malzeme eksik");
      if (state.dirhem < recipe.price) reasons.push(fmt(recipe.price - state.dirhem) + " dirhem eksik");
      if (result === "full") reasons.push("Envanterde yer veya taşıma kapasitesi yetersiz.");
      craft.disabled = forging || result !== "ok";
      craft.title = reasons.join(" · ");
      message.classList.toggle("ks-good", result === "ok" || forging);
      message.textContent = forging ? "Kalkan işleniyor…" : craft.title || "Üretime hazır";
    }

    function react() {
      if (!selected) return;
      const result = harvest.previewTool(selected, getCargo());
      if (result === "missing") say("Biraz daha malzeme getirmen gerekecek.");
      else if (result === "money") say("Emeğimin karşılığını da hazırlamalısın.");
      else if (result === "full") say("Önce kalkan için biraz yer açmalısın.");
      else say("Güzel! Artık işe koyulabiliriz.");
    }
    function stopEffect() {
      clearTimeout(timer);
      forging = false;
      detail.classList.remove("ks-forging");
    }
    function celebrate(id) {
      forging = true;
      detail.classList.add("ks-forging");
      say("Şimdi çekici konuşturalım.");
      timer = setTimeout(() => {
        stopEffect();
        if (!dialog.open || panel.dataset.shop !== "shieldmaster") return;
        if (cards.get(id).card.hidden) filter = "all";
        render();
        const item = harvest.items[id];
        say(item.shieldTier === 8 ? "Böylesini yapmak her ustaya nasip olmaz." : "Sağlam oldu. Güle güle kullan.");
        message.classList.add("ks-good");
        message.textContent = "T" + item.shieldTier + " " + title(item) + " üretildi!";
      }, window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 300 : 2300);
    }
    function showTracker(open) {
      book.setAttribute("aria-expanded", String(open));
      root.classList.toggle("ks-tracking", open);
    }
    book.addEventListener("click", () => showTracker(!root.classList.contains("ks-tracking")));
    find(".ks-exit").addEventListener("click", () => dialog.close());
    dialog.addEventListener("close", () => {
      stopEffect();
      showTracker(false);
    });
    search.addEventListener("input", () => { stopEffect(); render(); });
    root.addEventListener("click", event => {
      const btn = event.target.closest("button");
      if (!book.contains(event.target)) showTracker(false);
      if (!btn || btn.disabled || processing) return;
      if (btn.dataset.filter) {
        stopEffect();
        filter = btn.dataset.filter;
        render();
        return;
      }
      const action = btn.dataset.do;
      if (!action || !selected) return;
      const id = selected;
      if (action === "track") {
        if (tracker.isTracked(id)) tracker.untrack(id);
        else {
          tracker.track(id, false);
          if (!tracker.isTracked(id)) showTracker(true);
        }
        return;
      }
      if (forging) return;
      // The existing craft transaction commits once. The animation never grants an item.
      processing = true;
      let result;
      try {
        if (action === "craft") result = harvest.completeTool(id, getCargo());
        else if (action === "refund") result = harvest.refundTool(id);
        else result = harvest.deliverTool(id, getCargo(), btn.closest("[data-input]")?.dataset.input);
        onChange(result, "shieldmaster");
      } finally {
        processing = false;
      }
      if (action === "craft" && result === "ok") celebrate(id);
      render();
      if (forging) return;
      react();
      if (action === "refund") {
        message.textContent = result === "full" ? "Çantanda yeterli yer yok." :
          result === "partial" ? "Çantaya sığan malzemeler geri alındı." : "Malzemeler geri alındı.";
      }
    });
    function focus(id) {
      if (!cards.has(id)) return false;
      stopEffect();
      showTracker(false);
      filter = "all";
      search.value = "";
      selected = id;
      render();
      cards.get(id).card.focus({ preventScroll: true });
      cards.get(id).card.scrollIntoView({ block: "nearest" });
      return true;
    }
    function open() {
      stopEffect();
      showTracker(false);
      filter = "all";
      search.value = "";
      displayed = null;
      selected = ids[0];
      say(greetings[Math.floor(Math.random() * greetings.length)]);
      render();
      dialog.scrollTop = 0;
    }
    return { render, open, focus };
  }
  return { mount };
})();
