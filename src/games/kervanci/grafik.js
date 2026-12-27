"use strict";

window.KervanciGrafik = (() => {
  const key = "kervanci.grafik.v1";
  const levels = {
    off: { name: "Yok", particles: 0, rings: 0, wind: 0, lights: 0, off: true },
    veryLow: { name: "Çok düşük", particles: 20, rings: 0, wind: 12, lights: 0, simple: true },
    low: { name: "Düşük", particles: 65, rings: 12, wind: 30, lights: 0 },
    medium: { name: "Orta", particles: 180, rings: 32, wind: 100, lights: 4 },
    high: { name: "Yüksek", particles: 400, rings: 70, wind: 330, lights: Infinity }
  };
  const choices = Object.keys(levels);
  function read(name) {
    try { return localStorage.getItem(name); } catch { return null; }
  }
  function persist(name, value) {
    try { localStorage.setItem(name, String(value)); } catch {}
  }
  const saved = read(key);
  let selected = choices.includes(saved) ? saved : "high";
  let automatic = read(key + ".auto") !== "false";
  let show = read(key + ".fps") !== "false";
  let meter, status, since, frames = 0, slow = 0, fast = 0, reduction = 0;
  // Never enable effects for "Yok" or switch the weather simulation off.
  const effectsSteps = () => Math.max(0, choices.indexOf(selected) - 1);
  const current = () => levels[choices[Math.max(selected === "off" ? 0 : 1, choices.indexOf(selected) - reduction)]];
  const pixelStep = () => Math.max(0, reduction - effectsSteps());
  let canReducePixels = false;
  function density(width, height, dpr = 1) {
    canReducePixels = width * height * dpr * dpr > 1920 * 1080;
    if (!automatic) return dpr;
    const budget = pixelStep() ? 1920 * 1080 : 2560 * 1440;
    return Math.min(dpr, Math.sqrt(budget / (width * height)));
  }
  function adjust(next, force = false) {
    const before = pixelStep();
    reduction = next;
    since = undefined;
    slow = fast = frames = 0;
    if (force || before !== pixelStep()) window.dispatchEvent(new Event("kervanci-resolution"));
    if (status) status.textContent = automatic ?
      "Etkin kalite · " + current().name + (pixelStep() ? " · Düşük çözünürlük" : "") : "Sabit kalite";
  }
  function sample(now, active) {
    if (!active || since === undefined || now - since > 2500) {
      since = active ? now : undefined;
      frames = slow = fast = 0;
      return;
    }
    frames++;
    const elapsed = now - since;
    if (elapsed < 1000) return;
    const fps = frames * 1000 / elapsed;
    if (show && meter) {
      meter.textContent = Math.round(fps) + " FPS · " + (elapsed / frames).toFixed(1).replace(".", ",") + " ms";
      meter.dataset.slow = String(fps < 40);
    }
    since = now;
    frames = 0;
    if (!automatic) return;
    slow = fps < 40 ? slow + 1 : 0;
    fast = fps > 55 ? fast + 1 : 0;
    if (slow >= 2 && reduction < effectsSteps() + Number(canReducePixels)) adjust(reduction + 1);
    else if (fast >= 12 && reduction > 0) adjust(reduction - 1);
  }
  document.addEventListener("DOMContentLoaded", () => {
    const select = document.getElementById("graphics-level");
    const auto = document.getElementById("graphics-auto");
    const toggle = document.getElementById("fps-toggle");
    status = document.getElementById("graphics-status");
    meter = document.getElementById("fps-meter");
    auto.checked = automatic;
    toggle.checked = show;
    meter.hidden = !show;
    for (const [value, level] of Object.entries(levels)) select.add(new Option(level.name, value));
    select.value = selected;
    select.onchange = () => {
      if (!Object.hasOwn(levels, select.value)) return;
      selected = select.value;
      persist(key, selected);
      adjust(0);
    };
    auto.onchange = () => {
      automatic = auto.checked;
      persist(key + ".auto", automatic);
      adjust(0, true);
    };
    toggle.onchange = () => {
      show = toggle.checked;
      meter.hidden = !show;
      persist(key + ".fps", show);
    };
    adjust(0);
  });
  return { get current() { return current(); }, sample, density };
})();
