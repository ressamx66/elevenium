"use strict";

const deer = window.KervanciDeerAnimation;
const walker = deer.createWalker();
const canvas = document.getElementById("stage");
const ctx = canvas.getContext("2d");
const status = document.getElementById("status");
const keys = new Set();
const keyCodes = ["ArrowUp", "ArrowRight", "ArrowDown", "ArrowLeft", "KeyW", "KeyD", "KeyS", "KeyA"];
const vectors = [[0, -1], [1, -1], [1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1], [0, 0]];
const buttons = [];
let demo = 8;
let x = 320;
let y = 240;
let previous = null;

for (const [row, label] of [...deer.directions, "Dur"].entries()) {
  const button = document.createElement("button");
  button.type = "button";
  button.textContent = label;
  button.setAttribute("aria-pressed", String(demo === row));
  button.addEventListener("click", () => setDemo(row));
  buttons.push(button);
  document.getElementById("directions").append(button);
}
function setDemo(row) {
  demo = row;
  buttons.forEach((button, index) => button.setAttribute("aria-pressed", String(index === row)));
}

window.addEventListener("keydown", event => {
  if (!keyCodes.includes(event.code)) return;
  event.preventDefault();
  keys.add(event.code);
  if (demo !== 8) setDemo(8);
});
window.addEventListener("keyup", event => keys.delete(event.code));
window.addEventListener("blur", () => keys.clear());

const sprites = {};
const spriteRoot = "../../assets/image/hayvan/geyik1/";
function loadSprite(file, rows) {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => {
      const width = deer.cell * deer.columns;
      const height = deer.cell * rows;
      if (image.naturalWidth !== width || image.naturalHeight !== height) {
        reject(new Error(file + " için " + width + " × " + height + " piksel bekleniyor."));
        return;
      }
      resolve(image);
    };
    image.onerror = () => reject(new Error(file + " yüklenemedi."));
    image.src = spriteRoot + file;
  });
}
Promise.all([
  loadSprite("deer_walk_8dir_6frames_128.png", deer.rows),
  loadSprite("deer_walk_east_row_fixed.png", 1)
]).then(([atlas, east]) => {
  sprites.atlas = atlas;
  sprites.east = east;
  requestAnimationFrame(render);
}).catch(error => { status.textContent = error.message; });

function render(now) {
  const dt = previous === null ? 0 : Math.min(0.05, (now - previous) / 1000);
  previous = now;
  const axis = (a, b) => Number(keys.has(a) || keys.has(b));
  const dx = axis("ArrowRight", "KeyD") - axis("ArrowLeft", "KeyA");
  const dy = axis("ArrowDown", "KeyS") - axis("ArrowUp", "KeyW");
  if (dx || dy) {
    const step = 90 * dt / Math.hypot(dx, dy);
    x = Math.max(64, Math.min(canvas.width - 64, x + dx * step));
    y = Math.max(124, Math.min(canvas.height - 8, y + dy * step));
  }
  walker.update(...(keys.size ? [dx, dy] : vectors[demo]), now);
  const frame = walker.frame(now);
  ctx.fillStyle = "#a68b5f";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = "#473b2a88";
  ctx.beginPath();
  ctx.ellipse(x, y, 22, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  deer.draw(ctx, sprites, frame, x, y);
  const message = deer.directions[frame.row] + " · " + (dx || dy || demo !== 8 ? "8 FPS" : "Duruyor");
  if (status.textContent !== message) status.textContent = message;
  requestAnimationFrame(render);
}
