"use strict";

window.KervanciSkills = {
  mount({ dialog, harvest, state }) {
    let selected = "pickaxe";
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
    const status = skill => harvest.skillLevel(skill.id) ? "learned" :
      (!skill.parent || harvest.skillLevel(skill.parent)) ? "available" : "locked";
    const labels = { learned: "Öğrenildi", available: "Açılabilir", locked: "Kilitli" };
    const speed = level => level ? (1 / (1 - (level - 1) * .04) - 1) * 100 : 0;
    const percent = value => value.toLocaleString("tr-TR", { maximumFractionDigits: 1 }) + "%";
    function icon(id, className) {
      const img = el("img", className);
      img.src = harvest.assetRoot + harvest.items[id].icon;
      img.alt = "";
      return img;
    }
    function graph() {
      const scroll = el("div", "skill-scroll");
      const tree = el("div", "skill-tree");
      const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
      svg.setAttribute("viewBox", "0 0 760 400");
      svg.setAttribute("preserveAspectRatio", "none");
      svg.setAttribute("aria-hidden", "true");
      svg.classList.add("skill-links");
      for (const skill of harvest.miningSkills) {
        const parent = harvest.miningSkills.find(entry => entry.id === skill.parent);
        if (!parent) continue;
        const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
        const start = parent.x + 40, end = skill.x - 40, mid = (start + end) / 2;
        path.setAttribute("d", `M ${start} ${parent.y} C ${mid} ${parent.y}, ${mid} ${skill.y}, ${end} ${skill.y}`);
        path.setAttribute("class", "skill-link " + (harvest.skillLevel(skill.id) ? "lit" : status(skill) === "available" ? "ready" : ""));
        svg.append(path);
      }
      tree.append(svg);
      for (const skill of harvest.miningSkills) {
        const level = harvest.skillLevel(skill.id);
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
        node.setAttribute("aria-label", harvest.items[skill.id].name + ", " + labels[status(skill)] + ", seviye " + level + "/6");
        node.title = harvest.items[skill.id].name + " · " + labels[status(skill)] + " · " + level + "/6";
        const medallion = el("span", "skill-medallion");
        medallion.append(icon(skill.id), el("span", "skill-state-mark", { learned: "✓", available: "✦", locked: "▣" }[status(skill)]));
        node.append(medallion, el("span", "skill-name", harvest.items[skill.id].name), el("span", "skill-level", level + "/6"));
        tree.append(node);
      }
      scroll.append(tree);
      return scroll;
    }
    function details() {
      const skill = harvest.miningSkills.find(entry => entry.id === selected);
      const level = harvest.skillLevel(skill.id);
      const currentStatus = status(skill);
      const panel = el("aside", "skill-detail");
      const badge = el("div", "skill-detail-heading");
      badge.append(icon(skill.id), el("h3", "", harvest.items[skill.id].name));
      panel.append(badge, el("span", "skill-status " + currentStatus, labels[currentStatus]));
      panel.append(el("p", "skill-description", "Bu kazmayla yapılan madencilikte toplama süresini iyileştirir."));
      panel.append(el("p", "skill-stat", "Seviye · " + level + "/6"));
      const pips = el("div", "skill-pips");
      pips.setAttribute("aria-hidden", "true");
      for (let i = 0; i < 6; i++) pips.append(el("i", i < level ? "filled" : ""));
      panel.append(pips, el("p", "skill-stat", "Mevcut hız · +" + percent(speed(level))));
      if (level < 6) {
        panel.append(el("p", "skill-stat", "Sonraki hız · +" + percent(speed(level + 1))));
        panel.append(el("p", "skill-stat", "Seviye katkısı · +" + percent(speed(level + 1) - speed(level))));
        panel.append(el("p", "skill-stat", "Maliyet · " + harvest.skillCost(skill) + " dirhem"));
      } else panel.append(el("p", "skill-stat", "Ustalık tamamlandı"));
      if (currentStatus === "locked") {
        panel.append(el("p", "skill-requirement", "Ön koşul · " + harvest.items[skill.parent].name + " seviye 1"));
      }
      const upgrade = button(level ? "Geliştir" : "Öğren", () => {
        const result = harvest.upgradeMiningSkill(skill.id);
        message = { ok: "Yetenek geliştirildi.", money: "Yeterli dirhemin yok.", locked: "Ön koşulu tamamla.", max: "En yüksek seviyedesin." }[result];
        document.getElementById("dirhem").textContent = state.dirhem + " dirhem";
        render();
      }, "skill-upgrade");
      upgrade.disabled = level >= 6 || currentStatus === "locked" || state.dirhem < harvest.skillCost(skill);
      panel.append(upgrade);
      if (level < 6 && state.dirhem < harvest.skillCost(skill)) panel.append(el("p", "skill-requirement", "Dirhem yetersiz."));
      const feedback = el("p", "skill-feedback", message);
      feedback.setAttribute("role", "status");
      panel.append(feedback);
      return panel;
    }
    function supplies() {
      const section = el("details", "skill-supplies");
      section.append(el("summary", "", "Madencilik destekleri"));
      for (const kind of ["honey", "miningOutfit"]) {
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
        row.append(button(kind === "honey" ? "Bal tüket" : harvest.miningProgress.outfit ? "Kıyafeti çıkar" : "Kıyafeti giy", () => {
          message = harvest.useMiningSupply(kind) ? "Destek güncellendi." : "Gerekli ürün çantada yok.";
          render(true);
        }));
        section.append(row);
      }
      section.append(el("p", "", "Bal 10 dakika sürer. Bal ve kıyafet toplama süresini azaltır."));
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
      sub.append(el("h3", "", "Madencilik"), el("span", "", state.dirhem + " dirhem"));
      const layout = el("div", "skill-layout");
      layout.append(graph(), details());
      const support = supplies();
      support.open = keepSupplies;
      dialog.append(header, sub, layout, support);
      dialog.querySelector(".skill-scroll").scrollLeft = scrollLeft;
      dialog.scrollTop = scrollTop;
    }
    return { render };
  }
};
