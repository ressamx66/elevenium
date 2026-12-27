"use strict";

window.KervanciGrafik = (() => {
  const key = "kervanci.grafik.v1";
  const levels = {
    off: { name: "Yok", particles: 0, rings: 0, wind: 0, lights: 0, off: true },
    veryLow: { name: "Çok düşük", particles: 20, rings: 0, wind: 12, lights: 0 },
    low: { name: "Düşük", particles: 65, rings: 12, wind: 30, lights: 0 },
    medium: { name: "Orta", particles: 180, rings: 32, wind: 100, lights: 4 },
    high: { name: "Yüksek", particles: 400, rings: 70, wind: 330, lights: Infinity }
  };
  let selected = "high";
  try {
    const saved = localStorage.getItem(key);
    if (Object.hasOwn(levels, saved)) selected = saved;
  } catch {}
  document.addEventListener("DOMContentLoaded", () => {
    const menu = document.querySelector(".menu-panel");
    if (!menu) return;
    const label = document.createElement("label");
    label.textContent = "Grafik kalitesi ";
    label.style.cssText = "display:block;padding:9px 7px;color:inherit";
    const select = document.createElement("select");
    select.style.cssText = "float:right;background:#39291e;color:#ffe6b9;border:1px solid #98744d;border-radius:4px";
    for (const [value, level] of Object.entries(levels)) select.add(new Option(level.name, value));
    select.value = selected;
    select.onchange = () => {
      if (!Object.hasOwn(levels, select.value)) return;
      selected = select.value;
      try { localStorage.setItem(key, selected); } catch {}
    };
    label.append(select);
    menu.prepend(label);
  });
  return { get current() { return levels[selected]; } };
})();
