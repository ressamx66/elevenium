"use strict";

window.KervanciRecipeTracker = {
  mount({ harvest, state, save, getCargo, onGoToRecipe }) {
    const panel = document.createElement("aside");
    panel.id = "recipe-tracker";
    panel.setAttribute("aria-label", "Tarif takip paneli");
    panel.innerHTML = '<div class="recipe-tracker-top"><span>Tarif Takibi</span><div><button type="button" class="recipe-tracker-minimize" aria-label="Paneli küçült">−</button><button type="button" class="recipe-tracker-close" aria-label="Takibi bitir">×</button></div></div><div class="recipe-tracker-content"></div>';
    document.body.append(panel);
    const content = panel.querySelector(".recipe-tracker-content");
    const minimize = panel.querySelector(".recipe-tracker-minimize");
    const close = panel.querySelector(".recipe-tracker-close");
    const format = new Intl.NumberFormat("tr-TR");
    let minimized = false;

    function entry(id) {
      if (harvest.toolRecipes[id]) return { id, shop: "blacksmith", needs: harvest.toolRecipes[id].needs };
      if (harvest.processing[id]) return { id, shop: harvest.processing[id].station, needs: harvest.processing[id].needs };
      if (harvest.recipes[id]) return { id, shop: "carpenter", needs: { wood: harvest.recipes[id].wood } };
      return null;
    }
    function render() {
      const recipe = entry(state.trackedRecipeId);
      if (!recipe) {
        panel.hidden = true;
        if (state.trackedRecipeId) {
          delete state.trackedRecipeId;
          save();
        }
        return;
      }
      panel.hidden = false;
      panel.classList.toggle("is-minimized", minimized);
      minimize.textContent = minimized ? "+" : "−";
      minimize.setAttribute("aria-label", minimized ? "Paneli büyüt" : "Paneli küçült");
      const item = harvest.items[recipe.id];
      const heading = document.createElement("div");
      heading.className = "recipe-tracker-title";
      const image = document.createElement("img");
      image.src = harvest.assetRoot + item.icon;
      image.alt = "";
      const name = document.createElement("strong");
      name.textContent = item.name;
      heading.append(image, name);
      const materials = document.createElement("ul");
      const cargo = getCargo();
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
        label.append(materialIcon, materialName, amount);
        const detail = document.createElement("small");
        detail.textContent = (remaining ? format.format(remaining) + " kaldı" : "✓ Tamam") +
          (handed ? " · " + format.format(handed) + " teslim" : "");
        const bar = document.createElement("progress");
        bar.max = 100;
        bar.value = progress;
        bar.setAttribute("aria-label", harvest.items[kind].name + " ilerlemesi");
        row.append(label, detail, bar);
        materials.append(row);
      }
      const status = document.createElement(ready ? "button" : "div");
      status.className = ready ? "recipe-tracker-ready" : "recipe-tracker-pending";
      status.textContent = ready ? "✓ Üretime Hazır" : "Malzeme toplanıyor";
      const go = document.createElement("button");
      go.type = "button";
      go.className = "recipe-tracker-go";
      go.textContent = "Tarife git";
      const visit = () => {
        if (!onGoToRecipe(recipe)) {
          go.textContent = recipe.shop === "carpenter" ? "Marangoz'a yaklaş" :
            recipe.shop === "jeweler" ? "Kuyumcu'ya yaklaş" : "Demirci'ye yaklaş";
        }
      };
      go.addEventListener("click", visit);
      if (ready) {
        status.type = "button";
        status.title = "Tarif kartına git";
        status.addEventListener("click", visit);
      }
      content.replaceChildren(heading, materials, status, go);
    }
    function track(id) {
      if (!entry(id)) return;
      state.trackedRecipeId = id;
      minimized = false;
      save();
      render();
      window.dispatchEvent(new Event("kervanci-recipe-tracking"));
      minimize.focus({ preventScroll: true });
    }
    function moveTo(dialog) {
      (dialog || document.body).append(panel);
    }
    minimize.addEventListener("click", () => {
      minimized = !minimized;
      render();
    });
    close.addEventListener("click", () => {
      delete state.trackedRecipeId;
      save();
      render();
      window.dispatchEvent(new Event("kervanci-recipe-tracking"));
    });
    window.addEventListener("kervanci-inventory", render);
    render();
    return { render, track, moveTo, isTracked: id => state.trackedRecipeId === id };
  }
};
