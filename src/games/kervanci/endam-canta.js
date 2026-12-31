"use strict";

(() => {
  const panel = document.getElementById("endam-crafting");
  const grid = panel.querySelector(".endam-recipes");
  const feedback = panel.querySelector(".endam-feedback");
  const harvest = window.KervanciKaynak;

  function render() {
    if (!panel.open) return;
    grid.replaceChildren();
    for (const set of harvest.arrowRecipes.filter(entry => entry.selfCraft)) {
      const group = document.createElement("section");
      const heading = document.createElement("h4");
      heading.textContent = "T" + set.tier;
      group.append(heading);
      for (const kind of [set.tip, set.shaft, set.feather, set.endam]) {
        const recipe = harvest.toolRecipes[kind];
        const row = document.createElement("div");
        row.className = "endam-row";
        const image = document.createElement("img");
        image.src = harvest.assetRoot + harvest.items[kind].icon;
        image.alt = "";
        const label = document.createElement("span");
        label.textContent = (recipe.amount || 1) + " × " + harvest.items[kind].name;
        const needs = document.createElement("small");
        const entries = Object.entries(recipe.needs);
        needs.textContent = entries.map(([id, amount]) =>
          harvest.items[id].name + " " + harvest.count(id) + "/" + amount).join(" · ");
        const button = document.createElement("button");
        button.type = "button";
        button.textContent = "Üret";
        button.disabled = harvest.previewTool(kind) !== "ok";
        button.addEventListener("click", () => {
          const result = harvest.completeTool(kind);
          feedback.textContent = result === "ok" ? harvest.items[kind].name + " üretildi."
            : result === "full" ? "Çantada yeterli yer yok." : "Malzemeler yetersiz.";
          render();
        });
        row.append(image, label, button, needs);
        group.append(row);
      }
      grid.append(group);
    }
  }
  panel.addEventListener("toggle", render);
  window.addEventListener("kervanci-inventory", render);
})();
