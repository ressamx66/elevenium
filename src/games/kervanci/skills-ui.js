"use strict";

window.KervanciSkills = {
  mount({ dialog, harvest, state, swordCooldown, spearChargeMs }) {
    let selected = "pickaxe";
    let branch = "pickaxe";
    let selectedOre = "sandstone";
    let combatTier = 1;
    let message = "";
    const el = (tag, className, text) => {
      const node = document.createElement(tag);
      if (className) node.className = className;
      if (text !== undefined) node.textContent = text;
      return node;
    };
    const button = (label, action, className) => {
      const node = el("button", className, label);
      node.type = "button";
      node.addEventListener("click", action);
      return node;
    };
    const isCombat = () => branch === "combat";
    const activeSkills = () => {
      if (isCombat()) return harvest.combatSkills;
      return branch === "axe" ? harvest.axeSkills : harvest.miningSkills;
    };
    const levelOf = id => isCombat() ? harvest.combatLevel(id, combatTier) : harvest.skillLevel(id);
    const iconId = id => id === "knife" ? "knife1" : id;
    const skillName = skill => skill.name ?? harvest.items[skill.id].name;
    const status = skill => isCombat() && !harvest.combatUnlocked(skill.id, combatTier) ? "locked" : !isCombat() && !harvest.canUpgradeToolSkill(skill.id) ? "locked" :
      levelOf(skill.id) ? "learned" : "available";
    const labels = { learned: "Öğrenildi", available: "Açılabilir", locked: "Kilitli" };
    const speedMultiplier = (id, level) => branch === "axe" ?
      harvest.axeMultiplier(id, level) :
      harvest.miningMultiplier(id, level, undefined, false);
    const reduction = (id, level) => (1 - speedMultiplier(id, level)) * 100;
    const number = new Intl.NumberFormat("tr-TR", { maximumFractionDigits: 2 });
    const compact = new Intl.NumberFormat("tr-TR", { notation: "compact", maximumFractionDigits: 1 });
    const percent = value => number.format(value) + "%";
    const mined = id => harvest.miningProgress.uses[id] || 0;
    function icon(id, className) {
      const img = el("img", className);
      img.src = harvest.assetRoot + harvest.items[iconId(id)].icon;
      img.alt = "";
      return img;
    }
    function combatGraph() {
      const scroll = el("div", "skill-scroll combat-skill-scroll");
      const grid = el("div", "combat-skill-grid");
      for (const skill of harvest.combatSkills) {
        const row = el("div", "combat-skill-row");
        row.append(el("span", "combat-skill-label", skillName(skill)));
        for (let tier = 1; tier <= 8; tier++) {
          const level = harvest.combatLevel(skill.id, tier);
          const unlocked = harvest.combatUnlocked(skill.id, tier);
          const stateClass = !unlocked ? "locked" : level ? "learned" : "available";
          const node = button("", () => {
            selected = skill.id;
            combatTier = tier;
            message = "";
            render();
          }, "skill-node combat-skill-node " + stateClass);
          node.dataset.skill = skill.id;
          node.setAttribute("aria-pressed", String(selected === skill.id && combatTier === tier));
          node.setAttribute("aria-label", skillName(skill) + " T" + tier + ", " + level + "/6");
          const medal = el("span", "skill-medallion");
          medal.append(icon(skill.id));
          node.append(medal, el("span", "skill-name", "T" + tier),
            el("span", "skill-level", level + "/6"));
          row.append(node);
        }
        grid.append(row);
      }
      scroll.append(grid);
      return scroll;
    }
    function graph() {
      if (isCombat()) return combatGraph();
      const scroll = el("div", "skill-scroll");
      const tree = el("div", "skill-tree");
      const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
      svg.setAttribute("viewBox", "0 0 760 400");
      svg.setAttribute("preserveAspectRatio", "none");
      svg.setAttribute("aria-hidden", "true");
      svg.classList.add("skill-links");
      for (const skill of activeSkills()) {
        const parent = activeSkills().find(entry => entry.id === skill.parent);
        if (!parent) continue;
        const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
        const start = parent.x + 30, end = skill.x - 30, mid = (start + end) / 2;
        path.setAttribute("d", `M ${start} ${parent.y} C ${mid} ${parent.y}, ${mid} ${skill.y}, ${end} ${skill.y}`);
        path.setAttribute("class", "skill-link " + ({ learned: "lit", available: "ready", locked: "" }[status(skill)]));
        svg.append(path);
      }
      tree.append(svg);
      for (const skill of activeSkills()) {
        const level = levelOf(skill.id);
        const node = button("", () => {
          selected = skill.id;
          message = "";
          render();
          dialog.querySelector('[data-skill="' + selected + '"]')?.focus({ preventScroll: true });
        }, "skill-node " + status(skill));
        node.dataset.skill = skill.id;
        node.style.left = skill.x / 760 * 100 + "%";
        node.style.top = skill.y / 400 * 100 + "%";
        node.setAttribute("aria-pressed", String(selected === skill.id));
        node.setAttribute("aria-label", skillName(skill) + ", " + labels[status(skill)] + ", seviye " + level + "/6");
        node.title = skillName(skill) + " · " + labels[status(skill)] + " · " + level + "/6";
        const medallion = el("span", "skill-medallion");
        medallion.append(icon(skill.id), el("span", "skill-state-mark", { learned: "✓", available: "✦", locked: "▣" }[status(skill)]));
        node.append(medallion, el("span", "skill-name", skillName(skill)),
          el("span", "skill-level", level + "/6 · " +
            (isCombat() ? compact.format(harvest.combatXp(skill.id, combatTier)) + " XP" : compact.format(mined(skill.id)))));
        tree.append(node);
      }
      scroll.append(tree);
      return scroll;
    }
    function details() {
      const skill = activeSkills().find(entry => entry.id === selected);
      if (isCombat()) return combatDetails(skill);
      const isAxe = branch === "axe";
      const level = harvest.skillLevel(skill.id);
      const currentStatus = status(skill);
      const panel = el("aside", "skill-detail");
      const badge = el("div", "skill-detail-heading");
      badge.append(icon(skill.id), el("h3", "", skillName(skill)));
      panel.append(badge, el("span", "skill-status " + currentStatus, labels[currentStatus]));
      panel.append(el("p", "skill-description", isAxe ? "Bu baltayla ağaç kesme süresini kısaltır." :
        "Bu kazmayla yapılan madencilikte toplama süresini iyileştirir."));
      panel.append(el("p", "skill-stat", "Seviye · " + level + "/6"));
      const pips = el("div", "skill-pips");
      pips.setAttribute("aria-hidden", "true");
      for (let i = 0; i < 6; i++) pips.append(el("i", i < level ? "filled" : ""));
      panel.append(pips, el("p", "skill-stat", "Mevcut süre indirimi · " + percent(reduction(skill.id, level))));
      if (level < 6) {
        panel.append(el("p", "skill-stat", "Sonraki süre indirimi · " + percent(reduction(skill.id, level + 1))));
        panel.append(el("p", "skill-stat", "Seviye katkısı · +" + percent(reduction(skill.id, level + 1) - reduction(skill.id, level))));
        panel.append(el("p", "skill-stat", "Maliyet · " + harvest.skillCost(skill) + " dirhem"));
      } else panel.append(el("p", "skill-stat", "Ustalık tamamlandı"));
      const xp = harvest.miningProgress.xp[skill.id] || 0;
      const nextXp = harvest.skillXpTarget(skill, level + 1);
      const stats = el("section", "skill-extra");
      stats.append(el("h4", "", "Toplama ve XP"),
        el("p", "", number.format(mined(skill.id)) + (isAxe ? " ağaç kesildi" : " adet toplandı · " +
          (xp ? "1 adet / döngü" : "Henüz verim verisi yok"))),
        el("p", "", (isAxe ? "Ustalık hız çarpanı · " : "Aktif hız çarpanı · ") +
          number.format(1 / (isAxe ? harvest.axeMultiplier(skill.id) : harvest.miningMultiplier(skill.id))) + "×"),
        el("p", "", "XP · " + number.format(xp) + (level < 6 ? " / " + number.format(nextXp) : "")));
      if (level < 6) {
        const progress = el("progress", "skill-xp");
        progress.max = nextXp;
        progress.value = Math.min(xp, nextXp);
        progress.setAttribute("aria-label", "Sonraki seviyenin XP hedefi");
        stats.append(progress, el("p", "", "Sonraki seviye için kalan · " + Math.max(0, nextXp - xp) + " XP"));
      }
      stats.append(el("p", "", "Son toplama · " + (harvest.lastMiningXp[skill.id] ? "+" + harvest.lastMiningXp[skill.id] + " XP" : "Bu oturumda XP yok")),
        el("p", "skill-requirement", (isAxe ? "Bu baltayla kestiğin ağaçlar XP kazandırır." :
          "Bu kazmayla topladığın XP birikir.") + " Yükseltmek için XP hedefine ulaş ve dirhem öde."));
      panel.append(stats);

      if (!isAxe) panel.append(miningSummary(skill, level));
      else {
        const summary = el("section", "skill-extra");
        summary.append(el("h4", "", "Ağaç XP değerleri"));
        harvest.treeWoodKinds.forEach((kind, index) => {
          summary.append(el("p", "", harvest.items[kind].name + " · " +
            number.format(harvest.treeXp[index]) + " XP"));
        });
        panel.append(summary);
      }
      if (currentStatus === "locked") {
        panel.append(el("p", "skill-requirement", "Ön koşul · " + harvest.items[skill.parent].name + " 6/6"));
      }
      const upgradeLabel = level >= 6 ? "Ustalık tamamlandı" :
        (level ? "Geliştir" : "Öğren") + " (" + number.format(harvest.skillCost(skill)) + " dirhem)";
      const upgrade = button(upgradeLabel, () => {
        const result = harvest.upgradeMiningSkill(skill.id);
        message = { ok: "Yetenek geliştirildi.", xp: "Yeterli XP yok.", money: "Yeterli dirhemin yok.", locked: "Ön koşulu tamamla.", max: "En yüksek seviyedesin." }[result];
        document.getElementById("dirhem").textContent = state.dirhem + " dirhem";
        render();
      }, "skill-upgrade");
      upgrade.disabled = level >= 6 || currentStatus === "locked" || xp < nextXp || state.dirhem < harvest.skillCost(skill);
      panel.append(upgrade);
      if (level < 6 && state.dirhem < harvest.skillCost(skill)) panel.append(el("p", "skill-requirement", "Dirhem yetersiz."));
      const feedback = el("p", "skill-feedback", message);
      feedback.setAttribute("role", "status");
      panel.append(feedback);
      return panel;
    }
    function combatDetails(skill) {
      const id = skill.id;
      const level = levelOf(id);
      const nextLevel = level + 1;
      const xp = harvest.combatXp(id, combatTier);
      const goal = harvest.combatGoal(nextLevel, combatTier);
      const cost = harvest.combatCost(nextLevel);
      const panel = el("aside", "skill-detail");
      const heading = el("div", "skill-detail-heading");
      heading.append(icon(id), el("h3", "", skill.name + " · T" + combatTier));

      const bonus = (atLevel) => {
        if (id === "sword") return harvest.combatTime(id, swordCooldown, atLevel) + " ms sald\u0131r\u0131 aral\u0131\u011f\u0131";
        if (id === "spear") return number.format(harvest.combatTime(id, spearChargeMs, atLevel) / 1000) + " sn \u015farj";
        return harvest.maxDurability(harvest.combatTierItem(id, combatTier), atLevel) + " kullan\u0131m dayan\u0131kl\u0131l\u0131\u011f\u0131";
      };
      panel.append(heading, el("p", "skill-stat", "Seviye · " + level + "/6"));
      const pips = el("div", "skill-pips");
      pips.setAttribute("aria-hidden", "true");
      for (let i = 0; i < 6; i++) pips.append(el("i", i < level ? "filled" : ""));
      panel.append(pips, el("p", "skill-stat", "\u015eu an · " + bonus(level)));
      const stats = el("section", "skill-extra");
      stats.append(el("h4", "", "Sava\u015f XP'si"),
        el("p", "", number.format(xp) + (goal ? " / " + goal : "") + " XP"),
        el("p", "skill-requirement", "Bu silahla hedeften eksiltti\u011fin her can 1 XP kazand\u0131r\u0131r. Her tier ayri XP biriktirir."));
      if (goal) {
        panel.append(el("p", "skill-stat", "Sonraki seviye · " + bonus(nextLevel)));
        const progress = el("progress", "skill-xp");
        progress.max = goal;
        progress.value = Math.min(xp, goal);
        progress.setAttribute("aria-label", "Sonraki seviyenin XP hedefi");
        stats.append(progress, el("p", "", "Kalan · " + number.format(Math.max(0, goal - xp)) + " XP"));
      }
      panel.append(stats);
      const upgrade = button(goal ? (level ? "Geli\u015ftir" : "\u00d6\u011fren") + " (" + cost + " dirhem)" : "Ustal\u0131k tamamland\u0131", () => {
        const result = harvest.upgradeCombatSkill(id, combatTier);
        message = { ok: "Ustal\u0131k geli\u015ftirildi.", xp: "Yeterli XP yok.", money: "Dirhem yetersiz.", max: "Ustal\u0131k tamamland\u0131." }[result];
        document.getElementById("dirhem").textContent = state.dirhem + " dirhem";
        render();
      }, "skill-upgrade");
      upgrade.disabled = !harvest.combatUnlocked(id, combatTier) || !goal || xp < goal || state.dirhem < cost;
      if (!harvest.combatUnlocked(id, combatTier)) panel.append(el("p", "skill-requirement", "T" + (combatTier - 1) + " 6/6"));
      const feedback = el("p", "skill-feedback", message);
      feedback.setAttribute("role", "status");
      panel.append(upgrade, feedback);
      return panel;
    }
    function miningSummary(skill, level) {
      const summary = el("section", "skill-extra");
      const highest = harvest.miningKinds.filter(kind => harvest.miningDuration(kind, skill.id) !== null).at(-1);
      const ore = el("select", "skill-ore");
      ore.setAttribute("aria-label", "Süresi hesaplanacak maden");
      for (const kind of harvest.miningKinds) {
        const option = el("option", "", harvest.items[kind].name);
        option.value = kind;
        ore.append(option);
      }
      ore.value = selectedOre;
      const estimate = el("p", "skill-stat");
      const updateEstimate = () => {
        selectedOre = ore.value;
        const current = harvest.effectiveMiningDuration(selectedOre, skill.id, level);
        if (current === null) {
          const required = harvest.requiredPickaxe(selectedOre);
          estimate.textContent = "X · " + (required ? "Gerekli kazma " + harvest.items[required].name : "Toplanamaz");
          return;
        }
        const format = ms => number.format(ms / 1000) + " sn";
        const next = harvest.effectiveMiningDuration(selectedOre, skill.id, level + 1);
        estimate.textContent = "Şu an " + format(current) + (level < 6 ? " · Sonraki seviye " + format(next) : "");
      };
      ore.addEventListener("change", updateEstimate);
      updateEstimate();
      summary.append(el("h4", "", "Kazma ve maden süreleri"),
        el("p", "", "En yüksek maden · " + (highest ? harvest.items[highest].name : "—")), ore, estimate);
      return summary;
    }
    function supplies() {
      const section = el("details", "skill-supplies");
      section.append(el("summary", "", "Madencilik destekleri"));
      for (const kind of ["miningOutfit"]) {
        const item = harvest.items[kind];
        const row = el("div", "skill-supply-row");
        row.append(el("span", "", item.name));
        row.append(button(item.price + " dirheme al", () => {
          const groups = [harvest.world.quick, harvest.world.bag];
          let group = groups.find(g => g.some(s => s?.kind === kind && s.count < harvest.settings.stack));
          let index = group?.findIndex(s => s?.kind === kind && s.count < harvest.settings.stack);
          if (!group) { group = groups.find(g => g.includes(null)); index = group?.indexOf(null); }
          if (state.dirhem < item.price || !group || harvest.weight() + item.grams > harvest.settings.capacityGrams) {
            message = "Dirhem veya çanta kapasitesi yetersiz.";
          } else {
            if (group[index]) group[index].count++;
            else group[index] = { kind, count: 1 };
            state.dirhem -= item.price;
            window.KervanciSave.save();
            harvest.render();
            document.getElementById("dirhem").textContent = state.dirhem + " dirhem";
            message = item.name + " alındı.";
          }
          render(true);
        }));
        row.append(button(harvest.miningProgress.outfit ? "Kıyafeti çıkar" : "Kıyafeti giy", () => {
          message = harvest.useMiningSupply(kind) ? "Destek güncellendi." : "Gerekli ürün çantada yok.";
          render(true);
        }));
        section.append(row);
      }
      section.append(el("p", "", "Petek balı ticaret kervanından alabilirsin. Çantadaki Z yuvasına koyup Z ile yediğinde toplama süresi 10 dakika boyunca %20 kısalır."));
      return section;
    }
    function render(keepSupplies = false) {
      const scrollLeft = dialog.querySelector(".skill-scroll")?.scrollLeft || 0;
      const scrollTop = dialog.scrollTop;
      dialog.replaceChildren();
      const header = el("header", "skill-header");
      const heading = el("div");
      heading.append(el("span", "skill-eyebrow", "Kervancı · Ustalık"), el("h2", "", "Yetenek Ağacı"));
      const close = button("✕", () => dialog.close(), "skill-close");
      close.setAttribute("aria-label", "Yetenek ağacını kapat");
      header.append(heading, close);
      const sub = el("div", "skill-section-title");
      const branches = el("div", "skill-branches");
      for (const [id, label] of [["pickaxe", "Madencilik"], ["axe", "Odunculuk"], ["combat", "Sava\u015f"]]) {
        const control = button(label, () => {
          if (branch === id) return;
          branch = id;
          selected = isCombat() ? "sword" : id;
          combatTier = 1;
          message = "";
          render();
          dialog.querySelector(".skill-branches [aria-pressed='true']")?.focus();
        });
        control.setAttribute("aria-pressed", String(branch === id));
        branches.append(control);
      }
      sub.append(branches, el("span", "", state.dirhem + " dirhem"));

      const layout = el("div", "skill-layout");
      layout.append(graph(), details());
      const support = supplies();
      support.open = keepSupplies;
      dialog.append(header, sub, layout);
      if (branch === "pickaxe") dialog.append(support);
      dialog.querySelector(".skill-scroll").scrollLeft = scrollLeft;
      dialog.scrollTop = scrollTop;
    }
    return { render };
  }
};
