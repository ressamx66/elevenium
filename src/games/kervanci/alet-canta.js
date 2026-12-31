"use strict";

(() => {
  const h = window.KervanciKaynak;
  const panel = document.getElementById("tool-self-crafting");
  const rows = panel.querySelector(".tool-self-recipes");
  const feedback = panel.querySelector(".tool-self-feedback");
  function render() {
    if (!panel.open) return;
    rows.replaceChildren();
    for (const [kind, recipe] of Object.entries(h.selfToolRecipes)) {
      const row = document.createElement("div");
      row.className = "endam-row";
      const image = document.createElement("img");
      image.src = h.assetRoot + h.items[kind].icon;
      image.alt = "";
      const name = document.createElement("span");
      name.textContent = h.items[kind].name;
      const cost = document.createElement("small");
      const saved = h.toolOrders["self:" + kind] || {};
      cost.textContent = Object.entries(recipe.needs).map(([id, amount]) =>
        h.items[id].name + " " + (h.count(id) + (saved[id] || 0)) + "/" + amount
      ).join(" · ") + " · Sarf gideri " + recipe.price + " dirhem";
      function action(label, run, disabled) {
        const button = document.createElement("button");
        button.type = "button";
        button.textContent = label;
        button.disabled = disabled;
        button.addEventListener("click", () => {
          const result = run();
          feedback.textContent = {
            ok: label === "Geri al" ? "Malzemeler geri alındı." : h.items[kind].name + " üretildi.",
            partial: label === "Geri al" ? "Çantaya sığan malzemeler geri alındı." : "Malzemeler ayrıldı.",
            full: "Çantada yeterli yer yok.", missing: "Malzeme yetersiz.", money: "Dirhem yetersiz."
          }[result] || "İşlem tamamlanamadı.";
          render();
        });
        return button;
      }
      const status = h.previewSelfTool(kind);
      const craft = action("Üret", () => h.craftSelfTool(kind), status !== "ok");
      const canSave = Object.entries(recipe.needs).some(([id, n]) => h.count(id) > 0 && (saved[id] || 0) < n);
      const save = action("Ayır", () => h.saveSelfToolMaterials(kind), !canSave);
      const refund = action("Geri al", () => h.refundSelfTool(kind), !Object.values(saved).some(Boolean));
      row.append(image, name, craft, cost, save, refund);
      rows.append(row);
    }
  }
  panel.addEventListener("toggle", render);
  window.addEventListener("kervanci-inventory", render);
})();
