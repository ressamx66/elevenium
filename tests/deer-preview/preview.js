"use strict";

const deer = window.KervanciDeerAnimation;
const walker = deer.createWalker({ useNewWalk: true });
const canvas = document.getElementById("stage");
const ctx = canvas.getContext("2d");
const status = document.getElementById("status");
const keys = new Set();
const keyCodes = ["ArrowUp", "ArrowRight", "ArrowDown", "ArrowLeft", "KeyW", "KeyD", "KeyS", "KeyA"];
const vectors = [[0, -1], [1, -1], [1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1], [0, 0]];
const buttons = [];
let demo = 2;
let running = false;
let paused = false;
let elapsed = 0;
const pause = document.getElementById("pause");
const frameNumber = document.getElementById("frame-number");
function setPaused(value) {
  paused = value;
  pause.textContent = paused ? "Oynat" : "Duraklat";
}
pause.addEventListener("click", () => setPaused(!paused));
document.getElementById("next").addEventListener("click", () => {
  setPaused(true);
  elapsed += 1000 / (running ? 12 : 16);
});
let x = 320;
let y = 240;
let previous = null;
const runToggle = document.getElementById("run-toggle");
runToggle.addEventListener("click", () => {
  running = !running;
  setPaused(false);
  runToggle.setAttribute("aria-pressed", String(running));
});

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
  setPaused(false);
  buttons.forEach((button, index) => button.setAttribute("aria-pressed", String(index === row)));
}

window.addEventListener("keydown", event => {
  if (!keyCodes.includes(event.code)) return;
  event.preventDefault();
  setPaused(false);
  keys.add(event.code);
  if (demo !== 8) setDemo(8);
});
window.addEventListener("keyup", event => keys.delete(event.code));
window.addEventListener("blur", () => keys.clear());

const sprites = {};
const spriteRoot = "../../assets/image/hayvan/geyik1/";
function loadSprite(file, rows, columns = deer.columns) {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => {
      const width = deer.cell * columns;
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
  loadSprite("deer_walk_v2.png", deer.rows, deer.walkColumns),
  loadSprite("deer_idle_v2.png", deer.rows, 1),
  loadSprite("deer_run_v2.png", deer.rows, deer.runColumns)
]).then(([walk, idle, run]) => {
  sprites.walk = walk;
  sprites.idle = idle;
  sprites.run = run;
  requestAnimationFrame(render);
}).catch(error => { status.textContent = error.message; });

function render(now) {
  const dt = previous === null || paused ? 0 : Math.min(0.05, (now - previous) / 1000);
  elapsed += dt * 1000;
  previous = now;
  const axis = (a, b) => Number(keys.has(a) || keys.has(b));
  const dx = axis("ArrowRight", "KeyD") - axis("ArrowLeft", "KeyA");
  const dy = axis("ArrowDown", "KeyS") - axis("ArrowUp", "KeyW");
  if (dx || dy) {
    const step = (running ? 192 : 64) * dt / Math.hypot(dx, dy);
    x = Math.max(64, Math.min(canvas.width - 64, x + dx * step));
    y = Math.max(124, Math.min(canvas.height - 8, y + dy * step));
  }
  if (!paused) walker.update(...(keys.size ? [dx, dy] : vectors[demo]), elapsed, running);
  const frame = walker.frame(elapsed);
  frameNumber.textContent = frame.pose === "idle" ? "" :
    (frame.column + 1) + " / " + (frame.running ? deer.runColumns : deer.walkColumns);
  ctx.fillStyle = "#a68b5f";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  deer.drawShadow(ctx, sprites, frame, x, y);
  deer.draw(ctx, sprites, frame, x, y);
  const message = deer.directions[frame.row] + " · " +
    (frame.running ? "Koşu · 12 FPS" : frame.pose === "walk" ? "Yürüyüş · 16 FPS" : "Duruyor");
  if (status.textContent !== message) status.textContent = message;
  requestAnimationFrame(render);
}
