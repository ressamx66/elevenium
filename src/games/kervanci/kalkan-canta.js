"use strict";

(() => {
  const h = window.KervanciKaynak;
  const panel = document.getElementById("shield-self-crafting");
  const select = panel.querySelector("select");
  const recipeView = panel.querySelector(".shield-self-recipe");
  const feedback = panel.querySelector(".shield-self-feedback");
  const buttons = Object.fromEntries([...panel.querySelectorAll("button[data-action]")]
    .map(button => [button.dataset.action, button]));
  const kinds = Object.keys(h.selfShieldRecipes);
  for (const kind of kinds) {
    const option = document.createElement("option");
    option.value = kind;
    option.textContent = h.items[kind].name;
    select.append(option);
  }
  select.value = kinds[0];

  function render() {
    if (!panel.open) return;
    const kind = select.value, recipe = h.selfShieldRecipes[kind];
    const saved = h.toolOrders["self:" + kind] || {};
    recipeView.replaceChildren();
    let canSave = false;
    for (const [id, required] of Object.entries(recipe.needs)) {
      const owned = h.count(id), reserved = saved[id] || 0;
      const line = document.createElement("span");
      line.textContent = h.items[id].name + " · Çantada " + owned + " · Ayrılan " + reserved + "/" + required;
      recipeView.append(line);
      canSave ||= owned > 0 && reserved < required;
    }
    const fee = document.createElement("span");
    fee.textContent = "Sarf gideri · " + recipe.price + " dirhem";
    recipeView.append(fee);
    const status = h.previewSelfShield(kind);
    buttons.craft.disabled = status !== "ok";
    buttons.craft.title = status === "money" ? "Dirhem yetersiz." : status === "full"
      ? "Çantada yer yok." : status === "missing" ? "Malzeme yetersiz." : "";
    buttons.save.disabled = !canSave;
    buttons.refund.disabled = !Object.values(saved).some(Boolean);
  }
  function report(result) {
    feedback.textContent = {
      ok: "Kalkan üretildi.", partial: "Malzemeler ayrıldı.", missing: "Yeterli malzeme yok.",
      money: "Sarf gideri için dirhem yetersiz.", full: "Çantada yeterli yer yok."
    }[result] || "İşlem tamamlanamadı.";
    render();
  }
  buttons.craft.addEventListener("click", () => report(h.craftSelfShield(select.value)));
  buttons.save.addEventListener("click", () => report(h.saveSelfShieldMaterials(select.value)));
  buttons.refund.addEventListener("click", () => {
    const result = h.refundSelfShield(select.value);
    feedback.textContent = result === "ok" ? "Malzemeler çantaya geri alındı."
      : result === "partial" ? "Çantaya sığan malzemeler geri alındı." : "Malzemeler için yeterli yer yok.";
    render();
  });
  select.addEventListener("change", () => { feedback.textContent = ""; render(); });
  panel.addEventListener("toggle", render);
  window.addEventListener("kervanci-inventory", render);
})();
