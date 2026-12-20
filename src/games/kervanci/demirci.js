"use strict";

window.KervanciDemirci = {
  mount({ panel, harvest, state, getCargo, onChange }) {
    const stations = [
      { id: "forge", name: "Üretim", image: "bina_demirci.jpg" },
      { id: "furnace", name: "Eritme Fırını", image: "bina_eritme_firini.jpg" },
      { id: "foundry", name: "İzabe Ocağı", image: "bina_izabe_ocagi.jpg" }
    ];
    const categories = ["Aletler", "Yakın Dövüş Silahları", "Yay ve Oklar", "Zırhlar", "Kalkanlar", "Diğer"];
    const stationNav = panel.querySelector(".smith-stations");
    const balance = panel.querySelector(".smith-balance");
    const heading = panel.querySelector("h3");
    const categoryNav = panel.querySelector(".smith-categories");
    const hint = panel.querySelector(".smith-hint");
    const grid = panel.querySelector(".smith-grid");
    const feedback = panel.querySelector(".smith-feedback");
    const format = new Intl.NumberFormat("tr-TR");
    let station = stations[0];
    let selectedCategory = categories[0];

    const create = (tag, className, text) => {
      const node = document.createElement(tag);
      if (className) node.className = className;
      if (text !== undefined) node.textContent = text;
      return node;
    };
    function button(text, action) {
      const node = create("button", "", text);
      node.type = "button";
      node.addEventListener("click", action);
      return node;
    }
    function icon(path) {
      const image = create("img");
      image.src = harvest.assetRoot + path;
      image.alt = "";
      return image;
    }
    const stationButtons = stations.map(entry => {
      const control = button(undefined, () => {
        station = entry;
        feedback.textContent = "";
        render();
      });
      control.append(icon("bina/" + entry.image), create("span", "", entry.name));
      stationNav.append(control);
      return control;
    });

    function finish(result, messages, focusKey) {
      onChange(result);
      render();
      feedback.textContent = messages[result] || "İşlem tamamlanamadı.";
      const next = [...grid.querySelectorAll("[data-action]")].find(control => control.dataset.action === focusKey && !control.disabled);
      (next || stationButtons[stations.indexOf(station)]).focus({ preventScroll: true });
    }

    function recipeCard(kind, recipe, cargo, crafting) {
      const item = harvest.items[kind];
      const stored = crafting ? harvest.toolOrders[kind] || {} : {};
      const card = create("article", "smith-card");
      const title = create("h4", "smith-item");
      title.append(icon(item.icon), create("span", "", (crafting ? "" : "1 × ") + item.name));
      const materials = create("ul", "smith-materials");
      let hasMaterials = true;
      let canDeliver = false;
      for (const [input, required] of Object.entries(recipe.needs)) {
        const material = harvest.items[input];
        const available = harvest.count(input, cargo);
        const delivered = stored[input] || 0;
        const enough = available + delivered >= required;
        hasMaterials &&= enough;
        canDeliver ||= delivered < required && available > 0;
        const line = create("li", enough ? "smith-enough" : "smith-missing");
        const name = create("span", "", material.name);
        const quantity = create("strong", "", format.format(available) + "/" + format.format(required));
        line.append(icon(material.icon), name, quantity);
        if (delivered) {
          line.append(create("small", "smith-delivered",
            (delivered >= required ? "✓ " : "") + format.format(delivered) + " teslim edildi"));
        }
        materials.append(line);
      }
      card.append(title, materials);
      const actions = create("div", "smith-actions");
      const run = (text, action, disabled, blockedReason) => {
        const control = button(text, action);
        control.disabled = disabled;
        if (disabled) control.title = blockedReason;
        control.dataset.action = kind + " " + text;
        actions.append(control);
      };
      if (crafting) {
        const canPay = state.dirhem >= recipe.price;
        const canCraft = hasMaterials && canPay;
        card.append(create("p", "smith-fee", "Üretim bedeli · " + format.format(recipe.price) + " dirhem"));
        const craft = text => () => finish(harvest.craftTool(kind, getCargo()), {
          ok: item.name + " üretildi.",
          partial: canPay ? "Malzemeler teslim edildi." : "Malzemeler teslim edildi. Üretim için dirhem yetersiz.",
          money: "Üretim ücreti için yeterli dirhemin yok.",
          missing: "Teslim edilecek malzeme yok.",
          full: "Ürün için çantanda yeterli yer veya taşıma kapasitesi yok."
        }, kind + " " + text);
        const blockedReason = canPay ? "Malzeme yetersiz." : "Dirhem yetersiz.";
        run("Üret", craft("Üret"), !canCraft, blockedReason);
        if (!canPay) card.append(create("p", "smith-warning", blockedReason));
        if (!canCraft && canDeliver) run("Malzeme teslim et", craft("Malzeme teslim et"), false);
        if (Object.values(stored).some(Boolean)) {
          run("Malzemeyi geri al", () => finish(harvest.refundTool(kind), {
            ok: "Teslim edilen malzemeler geri alındı.",
            partial: "Çantaya sığan malzemeler geri alındı.",
            full: "Malzemeleri geri almak için çantanda yeterli yer yok."
          }, kind + " Malzemeyi geri al"), false);
        }
      } else {
        run("İşle", () => finish(harvest.processAtStation(kind, "blacksmith", getCargo()), {
          ok: item.name + " envantere eklendi.",
          missing: "Yeterli malzeme yok.",
          full: "Envanterde yeterli yer yok."
        }, kind + " İşle"), !hasMaterials, "Malzeme yetersiz.");
      }
      card.append(actions);
      return card;
    }

    function render() {
      balance.textContent = "🪙 " + format.format(state.dirhem) + " dirhem";
      heading.textContent = station.name;
      stationButtons.forEach((control, index) => control.setAttribute("aria-pressed", String(stations[index] === station)));
      const crafting = station.id === "forge";
      hint.hidden = !crafting;
      categoryNav.hidden = !crafting;
      categoryNav.replaceChildren();
      let recipes;
      if (crafting) {
        const entries = Object.entries(harvest.toolRecipes);
        const present = new Set(entries.map(([, recipe]) => recipe.category || "Diğer"));
        const ordered = [...new Set([...categories, ...present])].filter(category => present.has(category));
        if (!present.has(selectedCategory)) selectedCategory = ordered[0];
        for (const category of ordered) {
          const control = button(category, () => {
            selectedCategory = category;
            feedback.textContent = "";
            render();
            categoryNav.querySelector('[aria-pressed="true"]')?.focus({ preventScroll: true });
          });
          control.setAttribute("aria-pressed", String(category === selectedCategory));
          categoryNav.append(control);
        }
        recipes = entries.filter(([, recipe]) => (recipe.category || "Diğer") === selectedCategory);
      } else {
        recipes = Object.entries(harvest.processing).filter(([, recipe]) =>
          recipe.station === "blacksmith" && (recipe.workshop || "furnace") === station.id);
      }
      const cargo = getCargo();
      grid.replaceChildren(...recipes.map(([kind, recipe]) => recipeCard(kind, recipe, cargo, crafting)));
      if (!recipes.length) grid.append(create("p", "", "Bu bölümde henüz tarif yok."));
    }

    return { render, open() {
      station = stations[0];
      feedback.textContent = "";
      render();
    } };
  }
};
