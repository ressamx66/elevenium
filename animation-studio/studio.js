"use strict";

const element = id => document.getElementById(id);
const canvas = element("preview");
const ctx = canvas.getContext("2d");
const templates = [...window.StudioLibrary];
const images = new Map();
let frame = 0, playing = true, last = 0, elapsed = 0;

function template() { return templates[Number(element("template").value) || 0]; }
function direction() { return template().directions[Number(element("direction").value) || 0]; }
function imageFor(src) {
  if (!images.has(src)) {
    const image = new Image();
    image.src = src;
    images.set(src, image);
  }
  return images.get(src);
}
function options(select, labels) {
  select.replaceChildren(...labels.map((label, i) => new Option(label, i)));
}
function refresh() {
  const item = template();
  options(element("direction"), item.directions.map(d => d.name));
  element("fps").value = String(item.fps);
  element("frame").max = item.frameCount - 1;
  frame = elapsed = 0;
}
function draw() {
  const item = template(), view = direction(), image = imageFor(view.src);
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  if (!image.complete || !image.naturalWidth) return;
  const w = view.frameWidth || image.naturalWidth;
  const h = view.frameHeight || image.naturalHeight;
  const scale = 260 / h;
  const [cx, cy] = item.center;
  ctx.save();
  ctx.translate(canvas.width / 2, 330);
  ctx.fillStyle = "#67462666";
  ctx.beginPath();
  ctx.ellipse(0, 0, 54, 13, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.scale(view.flip ? -scale : scale, scale);
  ctx.drawImage(image, frame * w, 0, w, h, -w * cx, -h * cy, w, h);
  ctx.restore();
}
function tick(now) {
  const dt = last ? Math.min(100, now - last) : 0;
  last = now;
  const item = template();
  if (playing) {
    elapsed += dt;
    const duration = 1000 / Number(element("fps").value);
    while (elapsed >= duration) {
      elapsed -= duration;
      frame = item.loop ? (frame + 1) % item.frameCount : Math.min(frame + 1, item.frameCount - 1);
    }
  }
  element("frame").value = frame;
  element("status").textContent = item.name + " · Kare " + (frame + 1) + "/" + item.frameCount;
  draw();
  requestAnimationFrame(tick);
}
function saveFile(data, name) {
  const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = name + ".json";
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
const database = new Promise((resolve, reject) => {
  const request = indexedDB.open("game-animation-studio", 1);
  request.onupgradeneeded = () => request.result.createObjectStore("templates", { keyPath: "template.id" });
  request.onsuccess = () => resolve(request.result);
  request.onerror = () => reject(request.error);
});
async function storedTemplates() {
  const db = await database;
  return new Promise((resolve, reject) => {
    const request = db.transaction("templates").objectStore("templates").getAll();
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}
function installBundle(bundle) {
  const item = structuredClone(bundle.template);
  item.directions = item.directions.map(view => ({ ...view, src: bundle.files[view.src] || view.src }));
  item.bundle = bundle;
  const index = templates.findIndex(t => t.id === item.id);
  if (index < 0) templates.push(item);
  else templates[index] = item;
  return templates.indexOf(item);
}
function validateBundle(bundle) {
  const item = bundle?.template;
  if (bundle?.version !== 1 || !item?.id || !item.name ||
      !Number.isInteger(item.frameCount) || item.frameCount < 1 ||
      ![6, 12, 18, 24].includes(item.fps) || !Array.isArray(item.center) ||
      item.center.length !== 2 || !item.center.every(Number.isFinite) ||
      !Array.isArray(item.directions) || !item.directions.length ||
      !item.directions.every(view => view.name && bundle.files?.[view.src]?.startsWith("data:image/"))) {
    throw new Error("Geçersiz veya eksik şablon dosyası.");
  }
}
element("import").onchange = async event => {
  const file = event.target.files[0];
  if (!file) return;
  try {
    const bundle = JSON.parse(await file.text());
    validateBundle(bundle);
    const db = await database;
    await new Promise((resolve, reject) => {
      const transaction = db.transaction("templates", "readwrite");
      transaction.objectStore("templates").put(bundle);
      transaction.oncomplete = resolve;
      transaction.onerror = () => reject(transaction.error);
    });
    const index = installBundle(bundle);
    options(element("template"), templates.map(t => t.name));
    element("template").value = index;
    refresh();
  } catch (error) { alert("İçe aktarılamadı: " + error.message); }
  event.target.value = "";
};
options(element("template"), templates.map(t => t.name));
element("template").onchange = refresh;
element("play").onclick = () => {
  playing = !playing;
  element("play").textContent = playing ? "Duraklat" : "Oynat";
};
element("frame").oninput = event => {
  playing = false;
  element("play").textContent = "Oynat";
  frame = Number(event.target.value);
  elapsed = 0;
};
element("export").onclick = async () => {
  try {
    const item = template();
    if (item.bundle) {
      saveFile(item.bundle, item.id);
      return;
    }
    const files = {};
    for (const path of new Set([...item.directions.map(d => d.src), ...(item.code || [])])) {
      const response = await fetch(path);
      if (!response.ok) throw new Error(path);
      const blob = await response.blob();
      files[path] = await new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result);
        reader.onerror = reject;
        reader.readAsDataURL(blob);
      });
    }
    saveFile({ version: 1, template: item, files }, item.id);
  } catch (error) { element("status").textContent = "Dışa aktarma başarısız: " + error.message; }
};
refresh();
requestAnimationFrame(tick);
storedTemplates().then(bundles => {
  bundles.forEach(installBundle);
  options(element("template"), templates.map(t => t.name));
  refresh();
}).catch(error => console.warn("Yerel arşiv açılamadı", error));
