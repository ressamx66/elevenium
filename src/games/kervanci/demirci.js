"use strict";

window.KervanciWorkshop = {
  mount({ panel, harvest, state, getCargo, onChange, tracker }) {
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
    const toolTypes = [["pickaxe", "Kazma başı"], ["axe", "Balta başı"]];
    const hint = panel.querySelector(".smith-hint");
    const grid = panel.querySelector(".smith-grid");
    const search = panel.querySelector(".smith-search");
    const feedback = panel.querySelector(".smith-feedback");
    const format = new Intl.NumberFormat("tr-TR");
    let station = stations[0];
    let shop = "blacksmith";
    let shields;
    let selectedCategory = categories[0];
    let selectedTool = "pickaxe";
    const normalize = value => value.toLocaleLowerCase("tr-TR").normalize("NFD")
      .replace(/\p{M}/gu, "").replace(/ı/g, "i");

    const create = (tag, className, text) => {
      const node = document.createElement(tag);
      if (className) node.className = className;
      if (text !== undefined) node.textContent = text;
      return node;
    };
    const toolNav = create("nav", "smith-tool-types");
    toolNav.setAttribute("aria-label", "Alet türleri");
    categoryNav.after(toolNav);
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
        search.value = "";
        feedback.textContent = "";
        render();
      });
      control.append(icon("bina/" + entry.image), create("span", "", entry.name));
      stationNav.append(control);
      return control;
    });

    function finish(result, messages, focusKey) {
      onChange(result, shop);
      render();
      feedback.textContent = messages[result] || "İşlem tamamlanamadı.";
      const next = [...grid.querySelectorAll("[data-action]")].find(control => control.dataset.action === focusKey && !control.disabled);
      const fallback = shop === "blacksmith" && !search.value.trim() ? stationButtons[stations.indexOf(station)] : search;
      (next || fallback).focus({ preventScroll: true });
    }

    function recipeCard(kind, recipe, cargo, crafting) {
      const item = harvest.items[kind];
      const field = shop === "fieldworkshop" && Boolean(harvest.fieldToolRecipes[kind]);
      const stored = crafting ? harvest.toolOrders[field ? harvest.fieldOrderKey(kind) : kind] || {} : {};
      const card = create("article", "smith-card");
      card.dataset.recipeId = kind;
      card.tabIndex = -1;
      const title = create("h4", "smith-item");
      const tier = item.tool === "pickaxe" || item.tool === "axe" ? Number(kind.match(/\d+$/)?.[0] || 1) : null;
      const owned = tier !== null && harvest.count(kind, cargo) > 0;
      title.append(icon(item.icon), create("span", owned ? "smith-owned" : "",
        tier !== null ? tier + "-" + item.name :
          (!crafting || recipe.amount > 1 ? (recipe.amount || 1) + " × " : "") + item.name));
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
        const source = harvest.toolRecipes[input]?.shop ?? harvest.processing[input]?.station;
        const sourceShop = {
          blacksmith: "demirci", jeweler: "kuyumcu", carpenter: "marangoz", miner: "madenci", fletcher: "okçu"
        }[source];
        const name = create("span", "", material.name + (sourceShop ? " (" + sourceShop + ")" : ""));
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
        if (text === "Üret" && !disabled) control.classList.add("smith-ready-to-craft");
        if (disabled) control.title = blockedReason;
        control.dataset.action = kind + " " + text;
        actions.append(control);
      };
      if (crafting) {
        const canPay = state.dirhem >= recipe.price;
        const unlocked = harvest.canUsePickaxe(kind);
        const parent = harvest.pickaxeRequirement(kind);
        const canCraft = hasMaterials && canPay && unlocked;
        if (parent) card.append(create("p", unlocked ? "smith-enough" : "smith-warning",
          harvest.items[parent].name + " ustalığı 6/6 (" + harvest.skillLevel(parent) + "/6)"));
        card.append(create("p", "smith-fee", "Üretim bedeli · " + format.format(recipe.price) + " dirhem"));
        const craft = text => () => finish(field
          ? harvest.fieldTransaction(kind, getCargo(), text === "Malzeme teslim et" ? "deliver" : "craft")
          : harvest.craftTool(kind, getCargo()), {
          ok: item.name + " üretildi.",
          partial: canPay ? "Malzemeler teslim edildi." : "Malzemeler teslim edildi. Üretim için dirhem yetersiz.",
          money: "Üretim ücreti için yeterli dirhemin yok.",
          locked: "Önceki kazma ustalığı 6/6 olmalı.",
          missing: "Teslim edilecek malzeme yok.",
          full: "Ürün için çantanda yeterli yer veya taşıma kapasitesi yok."
        }, kind + " " + text);
        const blockedReason = !unlocked ? "Önceki kazma ustalığı 6/6 olmalı." : canPay ? "Malzeme yetersiz." : "Dirhem yetersiz.";
        run("Üret", craft("Üret"), !canCraft, blockedReason);
        if (!canPay) card.append(create("p", "smith-warning", "Dirhem yetersiz."));
        if (unlocked && !canCraft && canDeliver) run("Malzeme teslim et", craft("Malzeme teslim et"), false);
        if (Object.values(stored).some(Boolean)) {
          run("Malzemeyi geri al", () => finish(harvest.refundTool(field ? harvest.fieldOrderKey(kind) : kind), {
            ok: "Teslim edilen malzemeler geri alındı.",
            partial: "Çantaya sığan malzemeler geri alındı.",
            full: "Malzemeleri geri almak için çantanda yeterli yer yok."
          }, kind + " Malzemeyi geri al"), false);
        }
      } else {
        run("İşle", () => finish(harvest.processAtStation(kind, recipe.station, getCargo()), {
          ok: item.name + " envantere eklendi.",
          missing: "Yeterli malzeme yok.",
          full: "Envanterde yeterli yer yok."
        }, kind + " İşle"), !hasMaterials, "Malzeme yetersiz.");
      }
      if (!field) {
        const track = button(tracker.isTracked(kind) ? "Eksikleri Göster" : "Takip Et", () => tracker.track(kind));
        track.className = "smith-track";
        actions.append(track);
      }
      card.append(actions);
      return card;
    }

    function carpenterCard(kind, recipe, cargo) {
      const item = harvest.items[kind];
      const wood = harvest.items.wood;
      const available = harvest.count("wood", cargo);
      const card = create("article", "smith-card");
      card.dataset.recipeId = kind;
      card.tabIndex = -1;
      const title = create("h4", "smith-item");
      title.append(icon(item.icon), create("span", "", recipe.amount + " × " + item.name));
      const materials = create("ul", "smith-materials");
      const line = create("li", available >= recipe.wood ? "smith-enough" : "smith-missing");
      line.append(icon(wood.icon), create("span", "", wood.name),
        create("strong", "", format.format(available) + "/" + format.format(recipe.wood)));
      materials.append(line);
      const actions = create("div", "smith-actions");
      const craft = button("Üret", () => {
        const result = harvest.craftAtCarpenter(kind, getCargo());
        onChange(result, shop, kind);
        render();
        feedback.textContent = {
          ok: recipe.amount + " " + item.name.toLocaleLowerCase("tr-TR") + " envantere eklendi.",
          wood: "Üretmek için yeterli odun yok.",
          full: "Envanterde yeterli yer veya taşıma kapasitesi yok."
        }[result] || "İşlem tamamlanamadı.";
        (grid.querySelector('[data-action="' + kind + '"]') || search).focus({ preventScroll: true });
      });
      craft.dataset.action = kind;
      craft.disabled = available < recipe.wood;
      if (!craft.disabled) craft.classList.add("smith-ready-to-craft");
      if (craft.disabled) craft.title = "Odun yetersiz.";
      actions.append(craft);
      const track = button(tracker.isTracked(kind) ? "Eksikleri Göster" : "Takip Et", () => tracker.track(kind));
      track.className = "smith-track";
      actions.append(track);
      card.append(title, materials, actions);
      return card;
    }

    function render() {
      if (shop === "shieldmaster") return shields.render();
      const isSmith = shop === "blacksmith";
      const isCarpenter = shop === "carpenter";
      const isJeweler = shop === "jeweler";
      const specialistTitle = {
        miner: "Kazma montajı",
        swordmaster: "Kılıç üretimi",
        spearmaster: "Mızrak üretimi",
        knifemaster: "Bıçak üretimi",
        fletcher: "Yay ve endam üretimi",
        hunter: "Avcı üretimi",
        fieldworkshop: "T1 Üretim Çadırı · T2"
      }[shop];
      const workshopGuides = {
        blacksmith: "T3–T6 alet başları ve külçeler burada üretilir. Yay kabzası için gereken külçeyi Okçuya götür.",
        jeweler: "T7–T8 alet başları burada üretilir. Yay kabzası için akiki veya elması burada işlettirip Okçuya götür.",
        carpenter: "Balta ve kazma sapları ile T1–T8 yay kolu çiftleri burada üretilir. Yay kollarını Okçuya, kazma parçalarını Madenciye götür. Balta montajı burada yapılır.",
        miner: "T3–T8 kazma montajı için aynı tier kazma başı ve sapı getir.",
        fletcher: "Kabza için tarifteki malzemeyi getir. Külçeleri Demircide, akik ve elması Kuyumcuda işlettir. T1–T4 kiriş için bitki lifi, T5–T8 için hayvan bağırsağı getir. Bağırsak için ilgili hayvanı mızrakla avla, ardından bıçakla topla. Yay montajı için aynı tier kol çifti, kabza ve kiriş gerekir.",
        hunter: "Kement için 20 yabani hurma lifi getir.",
        fieldworkshop: "T2 alet ve silah tarifleri burada ek malzeme ve sarf gideriyle üretilir. Malzemeleri parça parça teslim edebilirsin."
      };
      const shopRecipes = shop === "fieldworkshop"
        ? [...Object.entries(harvest.toolRecipes).filter(([, recipe]) => recipe.shop === shop), ...Object.entries(harvest.fieldToolRecipes)]
        : Object.entries(harvest.toolRecipes).filter(([, recipe]) => (recipe.shop ?? "blacksmith") === shop);
      const query = normalize(search.value.trim());
      balance.textContent = "🪙 " + format.format(state.dirhem) + " dirhem";
      balance.hidden = false;
      heading.textContent = query ? "Arama sonuçları" : isSmith ? station.name :
        isCarpenter ? "Ahşap üretimi ve balta montajı" : specialistTitle ?? "Değerli taş işleme";
      stationNav.hidden = !isSmith;
      stationButtons.forEach((control, index) => control.setAttribute("aria-pressed", String(stations[index] === station)));
      const crafting = isSmith && station.id === "forge" && !query;
      hint.hidden = !crafting && !specialistTitle && !isCarpenter && !isJeweler;
      hint.textContent = workshopGuides[shop] || "Malzemeleri parça parça teslim edebilirsin. Ücret, üretim tamamlandığında alınır.";
      const endamGuide = {
        blacksmith: " T3–T6 temrenleri burada üretip Okçuya götür.",
        jeweler: " T7–T8 temrenleri burada üretip Okçuya götür.",
        carpenter: " T3–T8 şaftları burada üretip Okçuya götür.",
        fletcher: " Telekten tüy üret. Aynı tier temren, şaft ve tüy ile 5 endam üret. T1–T2 üretimi çantadan yapılır."
      }[shop];
      if (endamGuide) hint.textContent += endamGuide;
      categoryNav.hidden = !crafting;
      categoryNav.replaceChildren();
      toolNav.hidden = !crafting || selectedCategory !== "Aletler";
      toolNav.replaceChildren();
      const processing = Object.entries(harvest.processing).filter(([, recipe]) => recipe.station === shop);
      let recipes;
      if (isCarpenter) {
        recipes = [...shopRecipes, ...Object.entries(harvest.recipes)].filter(([kind, recipe]) => {
          const inputs = recipe.needs ? Object.keys(recipe.needs) : ["wood"];
          const searchable = normalize([kind, ...inputs].map(id => harvest.items[id].name).join(" "));
          return query.split(/\s+/).every(word => searchable.includes(word));
        });
      } else if (query) {
        const candidates = [...shopRecipes, ...processing];
        const words = query.split(/\s+/);
        recipes = candidates.filter(([kind, recipe]) => {
          const names = [kind, ...Object.keys(recipe.needs)].map(id => harvest.items[id].name);
          const searchable = normalize(names.join(" "));
          return words.every(word => searchable.includes(word));
        });
      } else if (crafting) {
        const entries = shopRecipes;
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
        if (selectedCategory === "Aletler") {
          for (const [id, name] of toolTypes) {
            const control = button(name, () => {
              selectedTool = id;
              feedback.textContent = "";
              render();
              toolNav.querySelector('[aria-pressed="true"]')?.focus({ preventScroll: true });
            });
            control.setAttribute("aria-pressed", String(id === selectedTool));
            toolNav.append(control);
          }
        }
        recipes = entries.filter(([, recipe]) => (recipe.category || "Diğer") === selectedCategory);
        if (selectedCategory === "Aletler") recipes = recipes.filter(([, recipe]) => recipe.family === selectedTool);
      } else {
        recipes = isSmith ? processing.filter(([, recipe]) => (recipe.workshop || "furnace") === station.id) :
          isJeweler ? [...processing, ...shopRecipes] : shopRecipes;
      }
      const cargo = getCargo();
      grid.replaceChildren(...recipes.map(([kind, recipe]) => isCarpenter && !recipe.needs
        ? carpenterCard(kind, recipe, cargo)
        : recipeCard(kind, recipe, cargo, !recipe.station)));
      if (!recipes.length) grid.append(create("p", "", query ? "Aramana uygun tarif bulunamadı." : "Bu bölümde henüz tarif yok."));
    }

    search.addEventListener("input", () => {
      feedback.textContent = "";
      render();
    });

    window.addEventListener("kervanci-recipe-tracking", () => {
      if (!panel.hidden) render();
    });

    function focus(kind) {
      if (shop === "shieldmaster") return shields.focus(kind);
      const recipe = harvest.toolRecipes[kind] || harvest.processing[kind];
      if (shop === "blacksmith") {
        if (harvest.toolRecipes[kind]) {
          station = stations[0];
          selectedCategory = recipe.category || "Diğer";
          if (selectedCategory === "Aletler") selectedTool = recipe.family;
        } else if (recipe) {
          station = stations.find(entry => entry.id === (recipe.workshop || "furnace")) || stations[0];
        }
      }
      search.value = "";
      render();
      const card = [...grid.querySelectorAll("[data-recipe-id]")].find(entry => entry.dataset.recipeId === kind);
      card?.scrollIntoView({ block: "nearest" });
      card?.focus({ preventScroll: true });
      return Boolean(card);
    }

    return { render, focus, open(shopId) {
      shop = shopId;
      panel.dataset.shop = shop;
      if (shop === "shieldmaster") {
        shields ??= window.KervanciShieldWorkshop.mount({ panel, harvest, state, getCargo, onChange, tracker, normalize });
        return shields.open();
      }
      station = stations[0];
      search.value = "";
      feedback.textContent = "";
      render();
    } };
  }
};
