"use strict";

window.KervanciRecipeTracker = {
  mount({ harvest, state, save, getCargo, onGoToRecipe }) {
    const panel = document.createElement("aside");
    panel.id = "recipe-tracker";
    panel.setAttribute("aria-label", "Tarif takip paneli");
    panel.innerHTML = '<div class="recipe-tracker-top"><span>Tarif Takibi <small class="recipe-tracker-count"></small></span><div><button type="button" class="recipe-tracker-minimize" aria-label="Paneli küçült">−</button><button type="button" class="recipe-tracker-close" aria-label="Tüm takipleri bitir">×</button></div></div><p class="recipe-tracker-notice" role="status"></p><div class="recipe-tracker-content"></div>';
    document.body.append(panel);
    const content = panel.querySelector(".recipe-tracker-content");
    const minimize = panel.querySelector(".recipe-tracker-minimize");
    const close = panel.querySelector(".recipe-tracker-close");
    const notice = panel.querySelector(".recipe-tracker-notice");
    const counter = panel.querySelector(".recipe-tracker-count");
    const format = new Intl.NumberFormat("tr-TR");
    let minimized = false;
    const legacyId = state.trackedRecipeId;
    if (!Array.isArray(state.trackedRecipeIds)) {
      state.trackedRecipeIds = typeof legacyId === "string" ? [legacyId] : [];
    }
    delete state.trackedRecipeId;
    if (legacyId) save();

    function entry(id) {
      const equipment = harvest.toolRecipes[id];
      if (equipment) return { id, shop: equipment.shop ?? "blacksmith", needs: equipment.needs, price: equipment.price };
      if (harvest.processing[id]) return { id, shop: harvest.processing[id].station, needs: harvest.processing[id].needs };
      if (harvest.recipes[id]) return { id, shop: "carpenter", needs: { wood: harvest.recipes[id].wood } };
      return null;
    }
    function trackedIds() {
      const valid = [...new Set(state.trackedRecipeIds)].filter(id => typeof id === "string" && entry(id)).slice(0, 3);
      if (valid.length !== state.trackedRecipeIds.length || valid.some((id, index) => id !== state.trackedRecipeIds[index])) {
        state.trackedRecipeIds = valid;
        save();
      }
      return valid;
    }
    function recipeCard(recipe, cargo) {
      const card = document.createElement("article");
      card.className = "recipe-tracker-entry";
      card.dataset.recipeId = recipe.id;
      card.tabIndex = -1;
      const item = harvest.items[recipe.id];
      const heading = document.createElement("div");
      heading.className = "recipe-tracker-title";
      const image = document.createElement("img");
      image.src = harvest.assetRoot + item.icon;
      image.alt = "";
      const name = document.createElement("strong");
      name.textContent = item.name;
      const remove = document.createElement("button");
      remove.type = "button";
      remove.className = "recipe-tracker-remove";
      remove.textContent = "×";
      remove.setAttribute("aria-label", item.name + " takibini kaldır");
      remove.addEventListener("click", () => untrack(recipe.id));
      heading.append(image, name, remove);
      const materials = document.createElement("ul");
      const delivered = harvest.toolOrders[recipe.id] || {};
      let ready = true;
      for (const [kind, required] of Object.entries(recipe.needs)) {
        const owned = harvest.count(kind, cargo);
        const handed = delivered[kind] || 0;
        const remaining = Math.max(0, required - owned - handed);
        const progress = Math.min(100, (owned + handed) / required * 100);
        if (remaining) ready = false;
        const row = document.createElement("li");
        row.className = remaining ? "recipe-tracker-missing" : "recipe-tracker-done";
        const label = document.createElement("div");
        label.className = "recipe-tracker-material";
        const materialIcon = document.createElement("img");
        materialIcon.src = harvest.assetRoot + harvest.items[kind].icon;
        materialIcon.alt = "";
        const materialName = document.createElement("span");
        materialName.textContent = harvest.items[kind].name;
        const amount = document.createElement("strong");
        amount.textContent = format.format(owned) + " / " + format.format(required);
        const detail = document.createElement("small");
        detail.textContent = (remaining ? format.format(remaining) + " kaldı" : "✓ Tamam") +
          (handed ? " · " + format.format(handed) + " teslim" : "");
        label.append(materialIcon, materialName, detail, amount);
        const bar = document.createElement("progress");
        bar.max = 100;
        bar.value = progress;
        bar.setAttribute("aria-label", harvest.items[kind].name + " ilerlemesi");
        row.append(label, bar);
        materials.append(row);
      }
      const fee = document.createElement("p");
      fee.className = "recipe-tracker-fee";
      const price = recipe.price || 0;
      fee.textContent = "Üretim bedeli · " + format.format(price) + " d.";
      if (state.dirhem < price) {
        ready = false;
        fee.classList.add("is-missing");
        fee.textContent += " · " + format.format(price - state.dirhem) + " d. eksik";
      }
      const parent = harvest.pickaxeRequirement(recipe.id);
      const unlocked = harvest.canUsePickaxe(recipe.id);
      ready &&= unlocked;
      const status = document.createElement(ready ? "button" : "div");
      status.className = ready ? "recipe-tracker-ready" : "recipe-tracker-pending";
      status.textContent = ready ? "✓ Üretime Hazır" : !unlocked ?
        harvest.items[parent].name + " ustalığı 6/6 gerekli" : "Üretim için eksik var";
      const go = document.createElement("button");
      go.type = "button";
      go.className = "recipe-tracker-go";
      go.textContent = "Tarife git";
      const visit = () => {
        if (!onGoToRecipe(recipe)) {
          go.textContent = recipe.shop === "carpenter" ? "Marangoz'a yaklaş" :
            recipe.shop === "miner" ? "Madenciye yaklaş" :
            recipe.shop === "jeweler" ? "Kuyumcu'ya yaklaş" :
            recipe.shop === "shieldmaster" ? "Kalkan Ustası’na yaklaş" :
            recipe.shop === "swordmaster" ? "Kılıç Ustası’na yaklaş" :
            recipe.shop === "spearmaster" ? "Mızrak Ustası’na yaklaş" :
            recipe.shop === "knifemaster" ? "Bıçak Ustası’na yaklaş" :
            recipe.shop === "fletcher" ? "Okçu Dükkânı’na yaklaş" :
            recipe.shop === "hunter" ? "Avcı Dükkânı’na yaklaş" :
            recipe.shop === "fieldworkshop" ? "T1 Üretim Çadırı’na yaklaş" : "Demirci'ye yaklaş";
        }
      };
      go.addEventListener("click", visit);
      if (ready) {
        status.type = "button";
        status.title = "Tarif kartına git";
        status.addEventListener("click", visit);
      }
      card.append(heading, materials, fee, status, go);
      return card;
    }
    function render() {
      const ids = trackedIds();
      panel.hidden = ids.length === 0;
      if (!ids.length) return;
      counter.textContent = ids.length + "/3";
      panel.classList.toggle("is-minimized", minimized);
      minimize.textContent = minimized ? "+" : "−";
      minimize.setAttribute("aria-label", minimized ? "Paneli büyüt" : "Paneli küçült");
      const cargo = getCargo();
      content.replaceChildren(...ids.map(id => recipeCard(entry(id), cargo)));
    }
    function untrack(id) {
      state.trackedRecipeIds = state.trackedRecipeIds.filter(kind => kind !== id);
      save();
      notice.textContent = "";
      render();
      window.dispatchEvent(new Event("kervanci-recipe-tracking"));
    }
    function track(id, focus = true) {
      if (!entry(id)) return;
      minimized = false;
      const ids = trackedIds();
      if (!ids.includes(id)) {
        if (ids.length >= 3) {
          notice.textContent = "En fazla 3 tarif takip edebilirsin. Önce birini kaldır.";
          render();
          return;
        }
        state.trackedRecipeIds.push(id);
        save();
        window.dispatchEvent(new Event("kervanci-recipe-tracking"));
      }
      notice.textContent = "";
      render();
      if (!focus) return;
      const card = [...content.querySelectorAll("[data-recipe-id]")].find(node => node.dataset.recipeId === id);
      card?.scrollIntoView({ block: "nearest" });
      card?.focus({ preventScroll: true });
    }
    function moveTo(dialog) {
      (dialog || document.body).append(panel);
    }
    minimize.addEventListener("click", () => {
      minimized = !minimized;
      render();
    });
    close.addEventListener("click", () => {
      state.trackedRecipeIds = [];
      save();
      notice.textContent = "";
      render();
      window.dispatchEvent(new Event("kervanci-recipe-tracking"));
    });
    window.addEventListener("kervanci-inventory", render);
    window.addEventListener("kervanci-state-saved", render);
    render();
    return { render, track, untrack, moveTo, isTracked: id => state.trackedRecipeIds.includes(id) };
  }
};
